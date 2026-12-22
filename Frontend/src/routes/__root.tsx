import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { YatraAuthProvider } from "@/lib/yatra-auth";
import { AdminAuthProvider } from "@/features/admin/lib/admin-auth";
import { AdminStoreProvider } from "@/features/admin/lib/admin-store";
import { SiteHeader } from "@/components/SiteHeader";
import { Toaster } from "@/components/ui/sonner";
import { DamPageView } from "@/components/DamPageView";
import { SiteSettingsProvider, useSiteSettings } from "@/lib/site-settings";
import { adminThemeBootScript, useApplyAdminTheme } from "@/features/admin/lib/admin-theme";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Krishna Conscious Yatra — Plan & Book Your Journey" },
      { name: "description", content: "Book divine Dham yatras and sacred pilgrimages across India." },
      { name: "author", content: "Krishna Conscious Yatra" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
      { rel: "icon", href: "/faviconLogo.ico", type: "image/x-icon" },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: adminThemeBootScript }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// While the Dam Page is ON, customer pages are replaced by the maintenance message — live,
// without a refresh. The landing page, login page (own handling) and admin area stay reachable.
function DamPageGate() {
  const settings = useSiteSettings();
  const pathname = useRouterState({ select: (s) => s?.location?.pathname ?? "" });
  const exempt = pathname === "/" || pathname === "/auth" || pathname.startsWith("/admin224151");

  if (settings?.enabled && !exempt) {
    return <DamPageView title={settings.title} description={settings.description} />;
  }
  /* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */
  return <Outlet />;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s?.location?.pathname ?? "" });
  const dark = useApplyAdminTheme(pathname.startsWith("/admin224151"));

  return (
    <QueryClientProvider client={queryClient}>
      <YatraAuthProvider>
        <AdminAuthProvider>
          <AdminStoreProvider>
            <SiteSettingsProvider>
              <SiteHeader />
              <DamPageGate />
              <Toaster position="top-center" richColors theme={dark ? "dark" : "light"} />
            </SiteSettingsProvider>
          </AdminStoreProvider>
        </AdminAuthProvider>
      </YatraAuthProvider>
    </QueryClientProvider>
  );
}

