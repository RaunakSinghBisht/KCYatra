import { useEffect, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { authFetch } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BASE_URL } from "@/lib/api";

// Read-only pop-ups for a passenger or a booking, opened from Bookings and Payment Logs.

type Row = Record<string, unknown> & { id: number };

/** Loads the list at `path` when an id is given and picks that record. */
function useRecord(path: string, id: number | null) {
  const [state, setState] = useState<{ id: number; record: Row | null; error: boolean } | null>(null);

  useEffect(() => {
    if (id === null) return;
    let cancelled = false;
    setState(null);
    (async () => {
      try {
        const res = await authFetch(`${BASE_URL}${path}`);
        if (!res.ok) throw new Error(await res.text());
        const list = (await res.json()) as Row[];
        if (!cancelled) setState({ id, record: list.find((r) => r.id === id) ?? null, error: false });
      } catch (err) {
        console.error(err);
        if (!cancelled) setState({ id, record: null, error: true });
      }
    })();
    return () => { cancelled = true; };
  }, [path, id]);

  const current = state && state.id === id ? state : null;
  return { loading: current === null, record: current?.record ?? null, error: current?.error ?? false };
}

const text = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : String(v));
const phone = (v: unknown) => (v ? `+91 ${String(v)}` : "—");
const capital = (v: unknown) => (v ? String(v).charAt(0).toUpperCase() + String(v).slice(1) : "—");

function Shell({
  open,
  onClose,
  title,
  subtitle,
  status,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  status: string | null;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] w-[94vw] max-w-lg gap-0 overflow-y-auto rounded-2xl p-0 [&>button]:hidden">
        <DialogHeader className="sticky top-0 z-10 border-b border-border bg-card px-4 py-3 text-left">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="truncate text-base font-extrabold tracking-normal">{title}</DialogTitle>
              <DialogDescription className="text-xs font-semibold">{subtitle}</DialogDescription>
            </div>
            <DialogClose asChild>
              <Button type="button" size="icon" aria-label="Close" className="size-9 shrink-0 rounded-full border-2 border-card shadow-glow">
                <X className="size-4" />
              </Button>
            </DialogClose>
          </div>
        </DialogHeader>
        {status ? (
          <p className="p-8 text-center text-sm text-muted-foreground">{status}</p>
        ) : (
          <dl className="grid grid-cols-2 gap-3 p-4">{children}</dl>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="break-words text-sm font-semibold">{value}</dd>
    </div>
  );
}

export function PassengerDetailsDialog({ passengerId, onClose }: { passengerId: number | null; onClose: () => void }) {
  const { loading, record: p, error } = useRecord("/passengers/?include_deleted=true", passengerId);
  const status = loading ? "Loading…" : error ? "Failed to load details." : p ? null : "Passenger not found.";

  return (
    <Shell
      open={passengerId !== null}
      onClose={onClose}
      title={p ? text(p["full_name"]) : "Personal Details"}
      subtitle={`PSG${passengerId ?? ""}`}
      status={status}
    >
      {p ? (
        <>
          <Item label="Login Phone No" value={phone(p["login_phone"])} />
          <Item label="Alternate Phone No" value={phone(p["phone_no"])} />
          <Item label="Gender" value={capital(p["gender"])} />
          <Item label="Year of Birth" value={text(p["year_of_birth"])} />
          <Item label="State" value={text(p["state"])} />
          <Item label="District" value={text(p["district"])} />
          <Item label="City" value={text(p["city"])} />
          <Item label="Special Assistance" value={text(p["special_assistance"] || "Not Required")} />
          <Item label="Is Deleted" value={p["is_deleted"] ? "True" : "False"} />
        </>
      ) : null}
    </Shell>
  );
}

export function RegistrationDetailsDialog({ registrationId, onClose }: { registrationId: number | null; onClose: () => void }) {
  const { loading, record: r, error } = useRecord("/registrations/", registrationId);
  const status = loading ? "Loading…" : error ? "Failed to load details." : r ? null : "Booking not found. It may have been deleted.";

  return (
    <Shell
      open={registrationId !== null}
      onClose={onClose}
      title={r ? text(r["passenger_name"]) : "Booking Details"}
      subtitle={`RGS${registrationId ?? ""}`}
      status={status}
    >
      {r ? (
        <>
          <Item label="Yatra" value={text(r["yatra_title"])} />
          <Item label="Hotel Package" value={text(r["hotel_package"])} />
          <Item label="Travel Package" value={text(r["travel_package"])} />
          <Item label="Payment Status" value={text(r["payment_status"])} />
          <Item label="Amount Paid" value={`₹${Number(r["amount_paid"]).toLocaleString("en-IN")}`} />
          <Item label="Payment Method" value={text(r["payment_method"])} />
          <Item label="Transaction ID" value={text(r["transaction_id"])} />
          <Item label="Registered On" value={new Date(String(r["created_at"])).toLocaleDateString("en-IN")} />
        </>
      ) : null}
    </Shell>
  );
}
