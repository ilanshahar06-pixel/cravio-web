import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { rememberIntended } from "@/lib/auth/redirect";
import { BoltLoader } from "@/components/brand/CravioBolt";
import { useI18n } from "@/lib/i18n";

function Pending() {
  const { t } = useI18n();
  return <BoltLoader label={t("טוען…")} className="min-h-[70dvh]" />;
}

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    // The session is read from this device (no network round trip), so moving between pages is
    // instant. The server still checks the token on every request it handles.
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      // Come back here after signing in (kept in this tab, survives the Google round trip).
      rememberIntended(typeof window === "undefined" ? null : window.sessionStorage, location.href);
      throw redirect({ to: "/auth" });
    }
    return { user: data.session.user };
  },
  pendingComponent: Pending,
  component: () => <Outlet />,
});
