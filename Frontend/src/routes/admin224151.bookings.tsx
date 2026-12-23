import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { History, Search, Trash2 } from "lucide-react";
import { authFetch } from "@/lib/auth-client";
import { useAdminAuth } from "@/features/admin/lib/admin-auth";
import { AdminShell, ExportButtons, StatCard } from "@/features/admin/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ManualBookingDialog } from "@/features/admin/components/ManualBookingDialog";
import { EditRegistrationDialog } from "@/features/admin/components/EditRegistrationDialog";
import { exportCsv, exportExcel } from "@/features/admin/lib/export-records";
import { BASE_URL } from "@/lib/api";

export const Route = createFileRoute("/admin224151/bookings")({
  // ?q=RGS233 pre-fills the search box (used by the registration ID link on Payment Logs)
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" ? { q: search["q"] } : {},
  head: () => ({
    meta: [
      { title: "Bookings & Payments — Krishna Conscious Yatra Admin" },
      { name: "description", content: "Track, filter, update and export every yatra booking and payment." },
      { property: "og:title", content: "Bookings & Payments — Krishna Conscious Yatra Admin" },
      { property: "og:description", content: "Track, filter, update and export every yatra booking and payment." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminBookings,
});

export type Registration = {
  id: number;
  passengerId: number;
  userId: number;
  yatraId: number;
  hotelPackage: string | null;
  travelPackage: string | null;
  paymentStatus: string;
  amountPaid: number;
  paymentMethod: string | null;
  transactionId: string | null;
  createdAt: string;
  updatedAt: string;
  passengerName: string;
  passengerGender: string;
  passengerYob: number;
  passengerPhone: string | null;
  passengerCity: string | null;
  passengerDistrict: string | null;
  passengerState: string | null;
  passengerSpecialAssistance: string | null;
  yatraTitle: string;
  userPhone: string | null;
};

function fromApi(r: Record<string, unknown>): Registration {
  return {
    id: r.id as number,
    passengerId: r.passenger_id as number,
    userId: r.user_id as number,
    yatraId: r.yatra_id as number,
    hotelPackage: (r.hotel_package as string | null) ?? null,
    travelPackage: (r.travel_package as string | null) ?? null,
    paymentStatus: r.payment_status as string,
    amountPaid: Number(r.amount_paid),
    paymentMethod: (r.payment_method as string | null) ?? null,
    transactionId: (r.transaction_id as string | null) ?? null,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
    passengerName: r.passenger_name as string,
    passengerGender: r.passenger_gender as string,
    passengerYob: r.passenger_yob as number,
    passengerPhone: (r.passenger_phone as string | null) ?? null,
    passengerCity: (r.passenger_city as string | null) ?? null,
    passengerDistrict: (r.passenger_district as string | null) ?? null,
    passengerState: (r.passenger_state as string | null) ?? null,
    passengerSpecialAssistance: (r.passenger_special_assistance as string | null) ?? null,
    yatraTitle: r.yatra_title as string,
    userPhone: (r.user_phone as string | null) ?? null,
  };
}

function toExportRow(r: Registration, i: number) {
  return {
    "S. No.": i + 1,
    "Parent Phone No": r.userPhone ? `+91 ${r.userPhone}` : "—",
    "Name": r.passengerName,
    "Gender": r.passengerGender,
    "Year of Birth": r.passengerYob,
    "Phone No.": r.passengerPhone ? `+91 ${r.passengerPhone}` : "—",
    "City": r.passengerCity ?? "—",
    "District": r.passengerDistrict ?? "—",
    "State": r.passengerState ?? "—",
    "Hotel Package": r.hotelPackage ?? "—",
    "Travel Package": r.travelPackage ?? "—",
    "Payment Method": r.paymentMethod ?? "—",
    "Payment Status": r.paymentStatus,
    "Amount Paid": r.amountPaid,
    "Razorpay ID": r.transactionId ?? "—",
    "Special Assistance": r.passengerSpecialAssistance ?? "—",
  };
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

// The status filter combines payment status and method ("cash" is a method, not a status).
const STATUS_FILTERS: { value: string; label: string; match: (r: Registration) => boolean }[] = [
  {
    value: "fully_paid",
    label: "Fully Paid",
    match: (r) => r.paymentStatus === "paid" && r.paymentMethod === "online",
  },
  {
    value: "partial_paid",
    label: "Partial Paid",
    match: (r) => r.paymentStatus === "partial_paid",
  },
  {
    value: "both",
    label: "Both (Fully Paid + Partial Paid)",
    match: (r) =>
      (r.paymentStatus === "paid" && r.paymentMethod === "online") || r.paymentStatus === "partial_paid",
  },
  { value: "interested", label: "Interested", match: (r) => r.paymentStatus === "interested" },
];

type YatraOption = { id: number; title: string };

// The admin's chosen yatra is remembered in this browser, so it survives navigation and reloads.
const YATRA_FILTER_KEY = "kcy_admin_bookings_yatra";

function AdminBookings() {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [allYatras, setAllYatras] = useState<YatraOption[]>([]);
  const [loading, setLoading] = useState(true);
  const { q: initialQuery } = Route.useSearch();
  const [q, setQ] = useState(initialQuery ?? "");
  const [statusFilter, setStatusFilter] = useState("all");
  const [yatraFilter, setYatraFilterState] = useState("all");
  const setYatraFilter = (v: string) => {
    setYatraFilterState(v);
    try { localStorage.setItem(YATRA_FILTER_KEY, v); } catch { /* storage unavailable */ }
  };

  // Restore after mount (not in the initial state) so server and client renders match.
  useEffect(() => {
    // Arriving from a link to one booking: search all yatras, keeping the remembered choice untouched.
    if (initialQuery) return;
    try {
      const saved = localStorage.getItem(YATRA_FILTER_KEY);
      if (saved) setYatraFilterState(saved);
    } catch { /* storage unavailable */ }
  }, []);
  const [deleting, setDeleting] = useState<Registration | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = async () => {
    try {
      const [regRes, yatraRes] = await Promise.all([
        authFetch(`${BASE_URL}/registrations/`),
        authFetch(`${BASE_URL}/yatras/`),
      ]);
      if (!regRes.ok) throw new Error(await regRes.text());
      const data = (await regRes.json()) as Record<string, unknown>[];
      setRegistrations(data.map(fromApi));
      if (yatraRes.ok) {
        const yList = (await yatraRes.json()) as { id: number; title: string }[];
        setAllYatras(yList.map((y) => ({ id: y.id, title: y.title })).sort((a, b) => a.id - b.id));
        // A remembered yatra that no longer exists falls back to "All yatras".
        setYatraFilterState((cur) => (cur === "all" || yList.some((y) => String(y.id) === cur) ? cur : "all"));
      }
    } catch (err) {
      toast.error("Failed to load registrations");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch only once the admin session is confirmed (an expired session redirects to login without a stray error).
  const { hydrated, admin } = useAdminAuth();
  const ready = hydrated && Boolean(admin);
  useEffect(() => { if (ready) load(); }, [ready]);

  const rows = useMemo(
    () =>
      registrations.filter((r) => {
        const text = `${r.passengerName} ${r.transactionId ?? ""} ${r.yatraTitle}`.toLowerCase();
        const statusRule = STATUS_FILTERS.find((f) => f.value === statusFilter);
        // A registration ID such as "RGS233" matches exactly that booking.
        const rgsId = /^rgs-?(\d+)$/i.exec(q.trim())?.[1];
        return (
          (rgsId ? r.id === Number(rgsId) : text.includes(q.toLowerCase())) &&
          (!statusRule || statusRule.match(r)) &&
          (yatraFilter === "all" || String(r.yatraId) === yatraFilter)
        );
      }),
    [registrations, q, statusFilter, yatraFilter],
  );

  const collected = rows.reduce((s, r) => s + r.amountPaid, 0);
  const fullyPaidCount = rows.filter((r) => r.paymentStatus === "paid" && r.paymentMethod === "online").length;
  const partialPaidCount = rows.filter((r) => r.paymentStatus === "partial_paid").length;
  const interestedCount = rows.filter((r) => r.paymentStatus === "interested").length;

  const confirmDelete = async () => {
    if (!deleting) return;
    const { id, passengerName: name } = deleting;
    setIsDeleting(true);
    try {
      const res = await authFetch(`${BASE_URL}/registrations/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) throw new Error(await res.text());
      setRegistrations((prev) => prev.filter((r) => r.id !== id));
      toast.success(`Registration for ${name} deleted`);
      setDeleting(null);
    } catch (err) {
      toast.error("Failed to delete registration");
      console.error(err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <AdminShell
      title="Bookings & Payments"
      description="Filter, update payment status and export booking records."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <ManualBookingDialog onCreated={load} />
          <Button asChild variant="outline" size="sm" className="font-semibold">
            <Link to="/admin224151/logs">
              <History className="size-4" /> View Logs
            </Link>
          </Button>
          <ExportButtons
            defaultName="Yatra_Bookings"
            onCsv={(name) => (exportCsv(rows.map(toExportRow), name) ? toast.success("CSV downloaded") : toast.error("No records"))}
            onExcel={(name) => (exportExcel(rows.map(toExportRow), name) ? toast.success("Excel downloaded") : toast.error("No records"))}
          />
        </div>
      }
    >
      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Records shown" value={String(rows.length)} />
        <StatCard label="Collected" value={inr(collected)} />
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-card p-4 shadow-soft">
          {[
            { label: "Fully Paid", value: fullyPaidCount },
            { label: "Partial Paid", value: partialPaidCount },
            { label: "Interested", value: interestedCount },
          ].map((s) => (
            <div key={s.label} className="min-w-0">
              <p className="truncate text-xs font-semibold uppercase tracking-wide text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-extrabold">{s.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-2 rounded-2xl border border-border bg-card p-3 shadow-soft sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, transaction ID or yatra" className="pl-9" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger><SelectValue placeholder="Payment status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_FILTERS.map((f) => (
              <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={yatraFilter} onValueChange={setYatraFilter}>
          <SelectTrigger><SelectValue placeholder="Yatra" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All yatras</SelectItem>
            {allYatras.map((y) => (
              <SelectItem key={y.id} value={String(y.id)}>#{y.id} · {y.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </section>

      <section className="space-y-3">
        {loading ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            Loading registrations…
          </p>
        ) : rows.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No registrations match these filters.
          </p>
        ) : (
          rows.map((r) => (
            <article key={r.id} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold">
                    {r.passengerName} · {new Date().getFullYear() - r.passengerYob}, {r.passengerGender}
                  </p>
                  <p className="text-xs font-semibold text-muted-foreground">
                    <Link
                      to="/admin224151/users"
                      search={{ q: `PSG${r.passengerId}` }}
                      title="View passenger details"
                      className="cursor-pointer hover:underline"
                    >
                      PSG{r.passengerId}
                    </Link>
                    {" | "}RGS{r.id}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <EditRegistrationDialog registration={r} onUpdated={load} />
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label="Delete registration"
                    className="text-destructive"
                    onClick={() => setDeleting(r)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                <Cell label="Yatra" value={r.yatraTitle} />
                <Cell label="Hotel Package" value={r.hotelPackage ?? "—"} />
                <Cell label="Travel Package" value={r.travelPackage ?? "—"} />
                <Cell label="Payment Status" value={r.paymentStatus} />
                <Cell label="Amount Paid" value={inr(r.amountPaid)} />
                <Cell label="Payment Method" value={r.paymentMethod ?? "—"} />
                <Cell label="Transaction ID" value={r.transactionId ?? "—"} />
                <Cell label="Registered On" value={new Date(r.createdAt).toLocaleDateString("en-IN")} />
              </dl>
            </article>
          ))
        )}
      </section>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && !isDeleting && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this registration?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the registration{" "}
              <strong className="text-foreground">RGS{deleting?.id}</strong> of{" "}
              <strong className="text-foreground">{deleting?.passengerName}</strong>
              {deleting?.yatraTitle ? <> for <strong className="text-foreground">{deleting.yatraTitle}</strong></> : null}?
              This permanently removes the booking and payment record and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete Registration"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}

function Cell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="truncate text-sm font-semibold">{value}</dd>
    </div>
  );
}
