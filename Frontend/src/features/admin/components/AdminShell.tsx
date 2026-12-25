import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Construction,
  Images,
  LogOut,
  Menu,
  MountainSnow,
  Receipt,
  ShieldCheck,
  Users,
  Youtube,
} from "lucide-react";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAdminAuth } from "@/features/admin/lib/admin-auth";

const nav = [
  { to: "/admin224151/bookings", label: "Bookings & Payments", icon: Receipt },
  { to: "/admin224151/users", label: "Users", icon: Users },
  { to: "/admin224151/yatras", label: "Yatra Packages", icon: MountainSnow },
  { to: "/admin224151/notices", label: "Notices", icon: Bell },
  { to: "/admin224151/carousel", label: "Carousel Manager", icon: Images },
  { to: "/admin224151/youtube", label: "YouTube Links", icon: Youtube },
  { to: "/admin224151/maintenance", label: "Dam Page", icon: Construction },
  { to: "/admin224151/sessions", label: "Sessions", icon: ShieldCheck },
] as const;

const activeNav = "bg-gradient-primary text-primary-foreground shadow-glow";

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  // Payment Logs is a sub-page of Bookings, so Bookings stays highlighted there.
  const onLogs = useRouterState({ select: (s) => s.location.pathname === "/admin224151/logs" });
  return (
    <nav className="flex flex-col gap-1">
      {nav.map((n) => (
        <Link
          key={n.to}
          to={n.to}
          onClick={onNavigate}
          activeProps={{ className: activeNav }}
          inactiveProps={{
            className:
              onLogs && n.to === "/admin224151/bookings"
                ? activeNav
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
          }}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors"
        >
          <n.icon className="size-4 shrink-0" />
          <span className="truncate">{n.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function AdminShell({
  title,
  description,
  actions,
  back,
  children,
}: {
  title: string;
  description?: string | undefined;
  actions?: ReactNode | undefined;
  back?: ReactNode | undefined;
  children: ReactNode;
}) {
  const { admin, hydrated, signOut } = useAdminAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !admin) navigate({ to: "/admin224151/login" });
  }, [hydrated, admin, navigate]);

  if (!hydrated || !admin) {
    return <main className="p-10 text-center text-sm text-muted-foreground">Loading admin…</main>;
  }

  return (
    <AdminShellInner
      title={title}
      description={description}
      actions={actions}
      back={back}
      admin={admin}
      signOut={signOut}
      open={open}
      setOpen={setOpen}
      navigate={navigate}
    >
      {children}
    </AdminShellInner>
  );
}

function AdminShellInner({
  title,
  description,
  actions,
  back,
  children,
  admin,
  signOut,
  open,
  setOpen,
  navigate,
}: {
  title: string;
  description?: string | undefined;
  actions?: ReactNode | undefined;
  back?: ReactNode | undefined;
  children: ReactNode;
  admin: { name: string; role: string };
  signOut: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
  navigate: ReturnType<typeof useNavigate>;
}) {

  return (
    <div className="min-h-[calc(100vh-61px)] bg-muted/30">
      <div className="flex gap-6 px-3 py-4 sm:px-6 sm:py-6">
        <aside className="sticky top-[calc(61px+1rem)] hidden h-[calc(100vh-61px-2rem)] w-64 shrink-0 flex-col rounded-2xl border border-border bg-card p-4 shadow-soft lg:flex">
          <div className="flex items-center gap-2 px-1 pb-4">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
              <MountainSnow className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold">Admin Panel</p>
              <p className="truncate text-xs text-muted-foreground">{admin.role}</p>
            </div>
          </div>
          <NavLinks />
          <div className="mt-auto space-y-2 pt-4">
            <Button asChild variant="outline" size="sm" className="w-full font-semibold">
              <Link to="/">View website</Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full font-semibold text-destructive"
              onClick={() => {
                signOut();
                navigate({ to: "/admin224151/login" });
              }}
            >
              <LogOut className="size-4" /> Logout
            </Button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          {back}
          <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Sheet open={open} onOpenChange={setOpen}>
                  <SheetTrigger asChild className="lg:hidden">
                    <Button variant="outline" size="icon" aria-label="Open admin menu">
                      <Menu className="size-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[82vw] max-w-xs">
                    <SheetTitle className="px-1 text-base">Admin Panel</SheetTitle>
                    <div className="mt-4">
                      <NavLinks onNavigate={() => setOpen(false)} />
                      <Button
                        variant="outline"
                        className="mt-4 w-full font-semibold text-destructive"
                        onClick={() => {
                          signOut();
                          setOpen(false);
                          navigate({ to: "/admin224151/login" });
                        }}
                      >
                        <LogOut className="size-4" /> Logout
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
                <h1 className="truncate text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
              </div>
              {description ? (
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              ) : null}
            </div>
            {actions ? (
              // Phones: full-width two-column grid; an odd last button spans the row.
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap xl:shrink-0 xl:justify-end max-sm:[&>div]:contents max-sm:[&>:last-child:nth-child(odd)]:col-span-2 max-sm:[&>div>:last-child:nth-child(odd)]:col-span-2">
                {actions}
              </div>
            ) : null}
          </div>

          <div className="mt-5 space-y-5 pb-10">{children}</div>
        </main>
      </div>
    </div>
  );
}

type ExportKind = "csv" | "xlsx";

/** Keeps the typed name safe to save: drops a typed extension and characters files can't contain. */
function cleanFileName(raw: string, fallback: string): string {
  const name = raw
    .trim()
    .replace(/\.(csv|xlsx|xls)$/i, "")
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return name || fallback;
}

/**
 * "Export CSV" / "Export Excel" buttons. Clicking one asks for a file name first
 * (pre-filled with `defaultName` + today's date), then calls onCsv / onExcel with the chosen name.
 */
export function ExportButtons({
  onCsv,
  onExcel,
  defaultName = "kcy-export",
}: {
  onCsv: (filename: string) => void;
  onExcel: (filename: string) => void;
  defaultName?: string;
}) {
  const [kind, setKind] = useState<ExportKind | null>(null);
  const [name, setName] = useState("");

  const openFor = (k: ExportKind) => {
    setName(`${defaultName}_${new Date().toISOString().slice(0, 10)}`);
    setKind(k);
  };

  const submit = () => {
    if (!kind) return;
    const finalName = cleanFileName(name, defaultName);
    setKind(null);
    if (kind === "csv") onCsv(finalName);
    else onExcel(finalName);
  };

  return (
    <>
      <Button variant="outline" size="sm" className="font-semibold" onClick={() => openFor("csv")}>
        Export CSV
      </Button>
      <Button variant="outline" size="sm" className="font-semibold" onClick={() => openFor("xlsx")}>
        Export Excel
      </Button>

      <Dialog open={kind !== null} onOpenChange={(v) => { if (!v) setKind(null); }}>
        <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] gap-0 overflow-y-auto rounded-3xl p-0 sm:max-w-md">
          <DialogHeader className="flex-row items-center gap-4 space-y-0 bg-accent/50 px-6 py-5 text-left">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-gradient-primary text-primary-foreground shadow-glow">
              <FileDown className="size-7" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-xl font-extrabold">Export File Name</DialogTitle>
              <DialogDescription className="mt-1 text-sm">Please enter a name for your exported file.</DialogDescription>
            </div>
          </DialogHeader>
          <form
            onSubmit={(e) => { e.preventDefault(); submit(); }}
            className="px-6 py-5"
          >
            <label htmlFor="export-file-name" className="text-sm font-semibold">File Name</label>
            <div className="relative mt-2">
              <Input
                id="export-file-name"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 rounded-xl pr-20"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md bg-muted px-2 py-1 text-xs font-semibold text-muted-foreground">
                .{kind === "xlsx" ? "xlsx" : "csv"}
              </span>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <Button type="button" variant="outline" className="rounded-full px-6 font-semibold" onClick={() => setKind(null)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-full bg-gradient-primary px-6 font-bold shadow-glow">
                <FileDown className="size-4" /> Export
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-extrabold">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
