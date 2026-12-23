from datetime import datetime

from sqlalchemy import DateTime, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class RegistrationLog(Base):
    """One row per payment-status change of a registration."""

    __tablename__ = "registration_logs"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    # No foreign keys on purpose: history must survive a deleted registration.
    registration_id: Mapped[int] = mapped_column(Integer, nullable=False)
    passenger_id: Mapped[int] = mapped_column(Integer, nullable=False)
    previous_status: Mapped[str | None] = mapped_column(String(20), nullable=True)  # None = new registration
    previous_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    new_status: Mapped[str] = mapped_column(String(20), nullable=False)
    new_method: Mapped[str | None] = mapped_column(String(20), nullable=True)
    changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
