import { createFileRoute } from "@tanstack/react-router";

// GitHub sends people back here after installing the Cravio app (with OAuth on install turned on).
export const Route = createFileRoute("/api/github/callback")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const g = await import("@/lib/github/app.server");
        const env = g.githubEnv();
        const state = url.searchParams.get("state") ?? "";
        const code = url.searchParams.get("code") ?? "";
        const installationId = Number(url.searchParams.get("installation_id"));
        const who = await g.verifyState(state);
        const back = (q: string) =>
          new Response(null, {
            status: 302,
            headers: { location: who ? `/build/${who.projectId}?github=${q}` : `/?github=${q}` },
          });
        if (!env || !who || !code || !Number.isFinite(installationId)) return back("error");
        try {
          // Only an installation the signed-in GitHub user can reach may be linked.
          const mine = await g.userInstallations(env, code);
          if (!mine.includes(installationId)) return back("error");
          const link = await g.readLink(who.userId);
          link.installationId = installationId;
          await g.writeLink(who.userId, link);
          return back("installed");
        } catch (e) {
          console.error("[github] callback", e);
          return back("error");
        }
      },
    },
  },
});
