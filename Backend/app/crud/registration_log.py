"""Payment-status history of registrations.

Changes are recorded by a session hook, so every path (customer payment, webhook, free
booking, manual booking, admin edit) is covered without touching the payment code.
The log row is written in the same transaction as the change itself.
"""
from sqlalchemy import delete, event, insert, inspect, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session

from app.models.passenger import Passenger
from app.models.registration import Registration
from app.models.registration_log import RegistrationLog

KEEP_LOGS = 500   # rows kept in the database
SHOW_LOGS = 100   # rows returned to the admin panel


# Makes SQLAlchemy remember the old value even if the attribute wasn't loaded before being changed.
def _keep_old_value(target, value, oldvalue, initiator) -> None:
    return None


for _attr in (Registration.payment_status, Registration.payment_method):
    event.listen(_attr, "set", _keep_old_value, active_history=True)


def _old_value(reg: Registration, name: str):
    history = inspect(reg).attrs[name].history
    return history.deleted[0] if history.deleted else getattr(reg, name)


def _shown(status: str | None, method: str | None) -> tuple[str | None, str | None]:
    # "Interested" looks the same whatever the method, so a method-only change there isn't logged.
    return (status, None if status == "interested" else method)


@event.listens_for(Session, "after_flush")
def _record_status_changes(session: Session, flush_context) -> None:
    rows: list[dict] = []

    for obj in session.new:
        # A new booking is logged only if money or a cash promise is already attached to it.
        if isinstance(obj, Registration) and obj.payment_status != "interested":
            rows.append(_row(obj, None, None))

    for obj in session.dirty:
        if not isinstance(obj, Registration):
            continue
        old_status = _old_value(obj, "payment_status")
        old_method = _old_value(obj, "payment_method")
        if _shown(old_status, old_method) != _shown(obj.payment_status, obj.payment_method):
            rows.append(_row(obj, old_status, old_method))

    if not rows:
        return

    connection = session.connection()
    connection.execute(insert(RegistrationLog), rows)
    # Drop everything older than the newest KEEP_LOGS rows.
    cutoff = select(RegistrationLog.id).order_by(RegistrationLog.id.desc()).offset(KEEP_LOGS).limit(1)
    connection.execute(delete(RegistrationLog).where(RegistrationLog.id <= cutoff.scalar_subquery()))


def _row(reg: Registration, old_status: str | None, old_method: str | None) -> dict:
    return {
        "registration_id": reg.id,
        "passenger_id": reg.passenger_id,
        "previous_status": old_status,
        "previous_method": old_method,
        "new_status": reg.payment_status,
        "new_method": reg.payment_method,
    }


async def get_recent_logs(db: AsyncSession) -> list[dict]:
    stmt = (
        select(
            RegistrationLog.id,
            RegistrationLog.registration_id,
            RegistrationLog.passenger_id,
            RegistrationLog.previous_status,
            RegistrationLog.previous_method,
            RegistrationLog.new_status,
            RegistrationLog.new_method,
            RegistrationLog.changed_at,
            Passenger.full_name.label("passenger_name"),
        )
        .outerjoin(Passenger, RegistrationLog.passenger_id == Passenger.id)
        .order_by(RegistrationLog.id.desc())
        .limit(SHOW_LOGS)
    )
    result = await db.execute(stmt)
    return [dict(row._mapping) for row in result.all()]
