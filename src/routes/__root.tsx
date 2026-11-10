import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ErrorComponentProps } from "@tanstack/react-router";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ConfirmHost } from "@/components/ConfirmHost";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { I18nProvider } from "@/lib/i18n";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="card-toy max-w-md p-10 text-center">
        <div className="text-7xl">🙈</div>
        <h1 className="mt-4 text-4xl gradient-text">404</h1>
        <p className="mt-2 text-muted-foreground">הדף שחיפשת ברח לאיפשהו.</p>
        <Link to="/" className="btn-toy mt-6 bg-primary text-primary-foreground">חזרה הביתה</Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => { reportLovableError(error, { boundary: "tanstack_root" }); }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card-toy max-w-md p-8 text-center">
        <div className="text-5xl">🧯</div>
        <h1 className="mt-3 text-2xl">משהו נשבר</h1>
        <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : String(error)}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="btn-toy mt-6 bg-primary text-primary-foreground"
        >נסה שוב</button>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Cravio — יוצרים דברים עם AI 🎨" },
      { name: "description", content: "פלטפורמה משחקית ליצירת אפליקציות, משחקים ועיצובים בעזרת AI. שתפו, פרסמו, הורידו." },
      { property: "og:title", content: "Cravio — יוצרים דברים עם AI 🎨" },
      { property: "og:description", content: "פלטפורמה משחקית ליצירת אפליקציות, משחקים ועיצובים בעזרת AI. שתפו, פרסמו, הורידו." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Cravio — יוצרים דברים עם AI 🎨" },
      { name: "twitter:description", content: "פלטפורמה משחקית ליצירת אפליקציות, משחקים ועיצובים בעזרת AI. שתפו, פרסמו, הורידו." },
      { property: "og:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/1139410a-799f-4083-aacf-829a19a32a1f/id-preview-51bbdfb0--1255820d-a9ba-4fd2-8148-b9d07812b7f9.lovable.app-1784292343668.png" },
      { name: "twitter:image", content: "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/1139410a-799f-4083-aacf-829a19a32a1f/id-preview-51bbdfb0--1255820d-a9ba-4fd2-8148-b9d07812b7f9.lovable.app-1784292343668.png" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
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
    <html lang="he" dir="rtl">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        <Outlet />
        <footer className="py-3 text-center text-xs text-muted-foreground" dir="ltr">© 2026 Cravio. All rights reserved to Ilan Shahar.</footer>
        <Toaster position="top-center" />
        <ConfirmHost />
      </I18nProvider>
    </QueryClientProvider>
  );
}

