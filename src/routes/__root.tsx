import { CHROME_COPY } from "@/lib/chrome-copy";
import { THEME_INIT_SCRIPT, applyTheme, getTheme, watchSystemTheme } from "@/lib/theme";
import { LANG_INIT_SCRIPT } from "@/lib/langs";
import { SESSION_INIT_SCRIPT } from "@/lib/auth/session-hint";
import { UI_PREFS_INIT_SCRIPT, applyUiPrefs, readUiPrefs, startScreenTarget } from "@/lib/ui-prefs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ErrorComponentProps } from "@tanstack/react-router";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";
import { takeIntended } from "@/lib/auth/redirect";
import { afterVisible, isTransientNetworkError, NETWORK_ERROR_COPY } from "@/lib/network-error";
import { RESET_PATH, recoveryTarget } from "@/lib/auth/reset";
import { CommandPalette } from "@/components/CommandPalette";
import { OfflineBanner } from "@/components/offline/OfflineBanner";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/ConfirmHost";
import { BottomNav } from "@/components/BottomNav";

/**
 * The copyright line under every page; the builder is a full-screen workspace (its header carries
 * the mark), and a shared creation (/s/) fills the screen with no page scroll.
 */
function LocalToaster() {
  const { lang } = useI18n();
  return <Toaster position="top-center" containerAriaLabel={CHROME_COPY[lang].notifications} />;
}

function SiteFooter() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { lang } = useI18n();
  if (pathname.startsWith("/build") || pathname.startsWith("/s/")) return null;
  return (
    <footer className="py-3 text-center text-xs text-muted-foreground" dir="auto">
      {CHROME_COPY[lang].rights}
    </footer>
  );
}
import { BackgroundJobsHost } from "@/components/BackgroundJobsHost";
import { InviteHost } from "@/components/referral/InviteHost";
import { CreditPlansHost } from "@/components/CreditPlansHost";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { applyDevicePrefs } from "@/lib/device-prefs";
import { startAccountSync } from "@/lib/account-sync";
import { applyAutoLogin, startSavedAccounts } from "@/lib/auth/session";
import { TriangleAlert } from "lucide-react";
import { CravioBolt } from "@/components/brand/CravioBolt";
import { supportHref } from "@/lib/support/prefill";
import { OPS_COPY } from "@/lib/staff/ops-copy";

function NotFoundComponent() {
  const { t, dir, lang } = useI18n();
  return (
    <div dir={dir} lang={lang} className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="card-toy bolt-backdrop max-w-md overflow-hidden p-10 text-center">
        <CravioBolt className="bolt-mark text-foreground" size="100%" />
        <CravioBolt variant="auto" loop={false} size={84} className="mx-auto text-foreground/15" />
        <h1 className="mt-4 text-4xl gradient-text" dir="ltr">404</h1>
        <p className="mt-2 text-muted-foreground">{t("הדף שחיפשת ברח לאיפשהו.")}</p>
        <Link to="/" className="lux-btn lux-accent mt-6">{t("חזרה הביתה")}</Link>
      </div>
    </div>
  );
}

/** The root's error screen stands in for the whole app, language included, so it brings its own. */
function ErrorComponent(props: ErrorComponentProps) {
  return <I18nProvider><ErrorScreen {...props} /></I18nProvider>;
}

function ErrorScreen({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const { t, dir, lang } = useI18n();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root" }); }, [error]);
  // A connection that dropped for a moment (a locked phone) is explained in plain words.
  const dropped = isTransientNetworkError(error) ? NETWORK_ERROR_COPY[lang] : null;
  const cancelRetry = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancelRetry.current?.(), []);
  const retry = () => {
    cancelRetry.current?.();
    cancelRetry.current = afterVisible(() => { void router.invalidate(); reset(); }, 300);
  };
  return (
    <div dir={dir} lang={lang} className="flex min-h-screen items-center justify-center px-4">
      <div className="card-toy max-w-md p-8 text-center">
        <TriangleAlert className="mx-auto h-12 w-12 text-destructive" />
        <h1 className="mt-3 text-2xl">{dropped?.title ?? t("משהו נשבר")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{dropped?.text ?? (error instanceof Error ? error.message : String(error))}</p>
        <button
          onClick={retry}
          className="lux-btn lux-accent mt-6"
        >{t("נסה שוב")}</button>
        <a
          href={supportHref({ category: "bug", error })}
          className="mt-3 block text-sm font-medium text-primary underline-offset-4 hover:underline"
        >{(OPS_COPY[lang] ?? OPS_COPY.en).contactSupport}</a>
      </div>
    </div>
  );
}

/** Routes that install as their own app, with their own manifest and home-screen icon. */
// The address the page opened with, read before the auth client tidies a reset link's tokens away.
const FIRST_HREF = typeof window === "undefined" ? "" : window.location.href;

const OWN_APP_ROUTES = new Set(["/p/$publishSlug"]);
const ownsAppIdentity = (matches: ReadonlyArray<{ routeId: string }>) =>
  matches.some((m) => OWN_APP_ROUTES.has(m.routeId));

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: ({ matches }) => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#0e0919" },
      { title: "Cravio" },
      { name: "description", content: "Build → Play → Publish" },
      { property: "og:title", content: "Cravio" },
      { property: "og:description", content: "Build → Play → Publish" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Cravio" },
      { name: "twitter:description", content: "Build → Play → Publish" },
      // Home-screen install. A published creation's page sets its own title (same name: it wins).
      { name: "apple-mobile-web-app-title", content: "Cravio" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      // Cravio's own icon and manifest, except on a published creation's page, which installs as that
      // creation with its own (links are not merged by name, and the first manifest would win).
      ...(ownsAppIdentity(matches)
        ? []
        : [
            { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
            { rel: "manifest", href: "/manifest.webmanifest" },
          ]),
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Nunito:wght@400;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    // The theme class is set before the first paint by the script below; React leaves it alone.
    // Guests start in English; a saved language's lang/dir is applied by LANG_INIT_SCRIPT before paint.
    <html lang="en" dir="ltr" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: LANG_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: UI_PREFS_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: SESSION_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // Text size and battery saver are kept on the device; apply them once the page is live.
  useEffect(() => { applyDevicePrefs(); applyUiPrefs(); }, []);
  // The chosen start screen: the first page of a visit, when it is the plain home page.
  useEffect(() => {
    let done = true;
    try {
      done = sessionStorage.getItem("cravio_start_done") === "1";
      sessionStorage.setItem("cravio_start_done", "1");
    } catch {
      // No session storage: stay where we are.
    }
    if (done) return;
    void supabase.auth.getSession().then(({ data }) => {
      const to = startScreenTarget(readUiPrefs(), window.location, !!data.session, false);
      if (to && window.location.pathname === "/") void router.navigate({ to, replace: true });
    });
  }, [router]);
  // Light / dark / automatic: already on <html> from the head script; follow the device in "auto".
  useEffect(() => { applyTheme(getTheme(), false); return watchSystemTheme(); }, []);
  // Settings, AI instructions and the device list follow the account to every device.
  useEffect(() => startAccountSync(), []);
  // Accounts used on this device (1-tap switching), and "auto-login" off = each visit starts signed out.
  useEffect(() => {
    void applyAutoLogin();
    return startSavedAccounts();
  }, []);

  // A password-reset link that landed anywhere but the reset page goes there (with its tokens).
  useEffect(() => {
    const to = recoveryTarget(FIRST_HREF);
    if (to && window.location.pathname !== RESET_PATH) void router.navigate({ href: to, replace: true });
  }, [router]);

  useEffect(() => {
    // Supabase announces SIGNED_IN again every time the tab comes back: only a different account
    // needs fresh data, and never before the page is visible and its network had a moment.
    let knownUser: string | null = null;
    let refreshQueries = false;
    let cancelRefresh: (() => void) | undefined;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const userId = session?.user.id ?? null;
      const sameUser = event === "SIGNED_IN" && userId !== null && userId === knownUser;
      if (event !== "PASSWORD_RECOVERY") knownUser = userId;
      if (event === "PASSWORD_RECOVERY" && window.location.pathname !== RESET_PATH) {
        window.setTimeout(() => void router.navigate({ to: RESET_PATH, replace: true }), 0);
        return;
      }
      // Back from Google/GitHub: once the session is in, open the page that asked for sign-in.
      if (event === "SIGNED_IN" && (window.location.pathname === "/" || window.location.pathname === "/projects")) {
        const to = takeIntended(window.sessionStorage);
        if (to && to !== window.location.pathname) window.setTimeout(() => void router.navigate({ href: to, replace: true }), 0);
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (sameUser) return;
      if (event === "SIGNED_OUT") {
        void import("../lib/video-store").then((m) => m.forgetVideos());
        queryClient.setQueryData(["creator-account"], null);
        queryClient.removeQueries({ queryKey: ["creator-follow"] });
        queryClient.removeQueries({ queryKey: ["creator-alerts"] });
      }
      // After signing out there is nothing to ask for again.
      refreshQueries = event !== "SIGNED_OUT";
      cancelRefresh?.();
      cancelRefresh = afterVisible(() => {
        void router.invalidate();
        if (refreshQueries) void queryClient.invalidateQueries();
      }, 300);
    });
    return () => {
      cancelRefresh?.();
      sub.subscription.unsubscribe();
    };
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <Outlet />
        <BottomNav />
        <SiteFooter />
        <OfflineBanner />
        <CommandPalette />
        <LocalToaster />
        <ConfirmHost />
        <BackgroundJobsHost />
        <CreditPlansHost />
        <InviteHost />
      </I18nProvider>
    </QueryClientProvider>
  );
}
