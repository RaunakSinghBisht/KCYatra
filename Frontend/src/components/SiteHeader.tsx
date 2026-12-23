import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Menu, MountainSnow, LogOut, Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { useYatraAuth } from "@/lib/yatra-auth";
import { useAdminAuth } from "@/features/admin/lib/admin-auth";
import { cn } from "@/lib/utils";
import { setAdminTheme, useAdminTheme } from "@/features/admin/lib/admin-theme";

const clientLinks = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

const adminLinks = [
  { to: "/", label: "Home" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

const adminGuestLinks = [{ to: "/", label: "Home" }] as const;

// Light tint so the right-side navbar buttons stand out from the bar; a bit darker on hover.
// Works in both light and dark themes.
const navButton = "bg-primary/8 text-foreground/75 hover:bg-primary/20 hover:text-foreground";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { user, signOut } = useYatraAuth();
  const { admin, signOut: adminSignOut } = useAdminAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s?.location?.pathname ?? "" });

  const isAdminArea = pathname.startsWith("/admin224151");
  const adminTheme = useAdminTheme();
  const links = isAdminArea ? (admin ? adminLinks : adminGuestLinks) : clientLinks;

  const handleLogout = () => {
    if (isAdminArea) {
      adminSignOut();
      navigate({ to: "/admin224151/login" });
    } else {
      signOut();
    }
  };

  const loggedIn = isAdminArea ? Boolean(admin) : Boolean(user);
  const showBookButton = !isAdminArea && !user;

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
        <Link to="/" className="flex w-fit items-center gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow">
            <MountainSnow className="size-5" />
          </span>
          <span className="truncate text-lg font-extrabold tracking-tight">
            Krishna Conscious <span className="text-primary">Yatra</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
        {isAdminArea ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setAdminTheme(adminTheme === "dark" ? "light" : "dark")}
            aria-label={adminTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={adminTheme === "dark" ? "Light mode" : "Dark mode"}
            className={navButton}
          >
            {adminTheme === "dark" ? <Sun className="size-5" /> : <Moon className="size-5" />}
          </Button>
        ) : null}
        <nav className="hidden items-center gap-2 sm:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              {...(isAdminArea ? {} : { activeProps: { className: "!bg-primary/20 !text-accent-foreground" } })}
              className={cn(
                "rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
                navButton,
              )}
            >
              {l.label}
            </Link>
          ))}
          {loggedIn ? (
            <Button variant="ghost" size="sm" onClick={handleLogout} className={cn("font-semibold", navButton)}>
              <LogOut className="size-4" /> Logout
            </Button>
          ) : showBookButton ? (
            <Button asChild size="sm" className="bg-gradient-primary font-semibold shadow-glow">
              <Link to="/auth">Book Your Yatra</Link>
            </Button>
          ) : null}
        </nav>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="sm:hidden">
            <Button variant="outline" size="icon" aria-label="Open menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[80vw] max-w-xs">
            <SheetTitle className="px-1 text-base">Menu</SheetTitle>
            <div className="mt-4 flex flex-col gap-1">
              {links.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-3 text-base font-semibold text-foreground hover:bg-accent"
                >
                  {l.label}
                </Link>
              ))}
              {loggedIn ? (
                <Button
                  variant="outline"
                  className="mt-3 font-semibold"
                  onClick={() => {
                    handleLogout();
                    setOpen(false);
                  }}
                >
                  <LogOut className="size-4" /> Logout
                </Button>
              ) : showBookButton ? (
                <Button
                  asChild
                  className="mt-3 bg-gradient-primary font-semibold shadow-glow"
                  onClick={() => setOpen(false)}
                >
                  <Link to="/auth">Book Your Yatra</Link>
                </Button>
              ) : null}
            </div>
          </SheetContent>
        </Sheet>
        </div>
      </div>
    </header>
  );
}
