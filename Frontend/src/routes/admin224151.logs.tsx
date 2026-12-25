import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import { authFetch } from "@/lib/auth-client";
import { useAdminAuth } from "@/features/admin/lib/admin-auth";
import { AdminShell } from "@/features/admin/components/AdminShell";
import { Button } from "@/components/ui/button";
import { optionByValue, optionValueFor } from "@/features/admin/lib/payment-options";
import { PassengerDetailsDialog, RegistrationDetailsDialog } from "@/features/admin/components/DetailDialogs";
import { BASE_URL } from "@/lib/api";

export const Route = createFileRoute("/admin224151/logs")({
  head: () => ({
    meta: [
      { title: "Payment Logs — Krishna Conscious Yatra Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminLogs,
});

type Log = {
  id: number;
  registration_id: number;
  passenger_id: number;
  passenger_name: string | null;
  previous_status: string | null;
  previous_method: string | null;
  new_status: string;
  new_method: string | null;
  changed_at: string;
};

const statusLabel = (status: string | null, method: string | null) =>
  status === null ? "New" : optionByValue(optionValueFor(status, method)).label;

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

const idLink = "cursor-pointer hover:underline";

function Message({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}

function AdminLogs() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingPassenger, setViewingPassenger] = useState<number | null>(null);
  const [viewingRegistration, setViewingRegistration] = useState<number | null>(null);

  const { hydrated, admin } = useAdminAuth();
  const ready = hydrated && Boolean(admin);

  useEffect(() => {
    if (!ready) return;
    (async () => {
      try {
        const res = await authFetch(`${BASE_URL}/registrations/logs`);
        if (!res.ok) throw new Error(await res.text());
        setLogs((await res.json()) as Log[]);
      } catch (err) {
        toast.error("Failed to load logs");
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [ready]);

  return (
    <AdminShell
      title="Payment Logs"
      description="Latest 100 payment status changes, newest first."
      back={
        <Button asChild variant="outline" size="sm" className="mb-3 font-semibold">
          <Link to="/admin224151/bookings">
            <ArrowLeft className="size-4" /> Back
          </Link>
        </Button>
      }
    >
      {loading ? (
        <Message>Loading logs…</Message>
      ) : logs.length === 0 ? (
        <Message>No status changes recorded yet.</Message>
      ) : (
        <div className="rounded-2xl border border-border bg-card shadow-soft md:overflow-x-auto">
          <table className="w-full text-left text-sm max-md:block md:min-w-[46rem]">
            <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground max-md:hidden">
              <tr>
                {["Passenger Name", "PSG ID", "RGS ID", "Previous Status", "Current Status", "Date & Time"].map((h) => (
                  <th key={h} className="px-4 py-3 font-semibold">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border max-md:block">
              {logs.map((l) => (
                <tr key={l.id} className="max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-2 max-md:p-4">
                  <td className="px-4 py-3 font-semibold max-md:col-span-2 max-md:p-0">{l.passenger_name ?? "—"}</td>
                  <td data-label="PSG ID" className="whitespace-nowrap px-4 py-3 max-md:p-0 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]">
                    <button type="button" title="View passenger details" className={idLink} onClick={() => setViewingPassenger(l.passenger_id)}>
                      PSG{l.passenger_id}
                    </button>
                  </td>
                  <td data-label="RGS ID" className="whitespace-nowrap px-4 py-3 max-md:p-0 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)]">
                    <button type="button" title="View booking" className={idLink} onClick={() => setViewingRegistration(l.registration_id)}>
                      RGS{l.registration_id}
                    </button>
                  </td>
                  <td data-label="Previous Status" className="whitespace-nowrap px-4 py-3 max-md:p-0 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)] text-muted-foreground">
                    {statusLabel(l.previous_status, l.previous_method)}
                  </td>
                  <td data-label="Current Status" className="whitespace-nowrap px-4 py-3 max-md:p-0 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)] font-semibold">
                    {statusLabel(l.new_status, l.new_method)}
                  </td>
                  <td data-label="Date & Time" className="whitespace-nowrap px-4 py-3 max-md:p-0 max-md:before:block max-md:before:text-xs max-md:before:font-normal max-md:before:text-muted-foreground max-md:before:content-[attr(data-label)] max-md:col-span-2 text-muted-foreground">{formatDateTime(l.changed_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <PassengerDetailsDialog passengerId={viewingPassenger} onClose={() => setViewingPassenger(null)} />
      <RegistrationDetailsDialog registrationId={viewingRegistration} onClose={() => setViewingRegistration(null)} />
    </AdminShell>
  );
}
