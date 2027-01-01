import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { refFromSearch, saveReferral } from "@/lib/referral";

// An invite link: cravio-web.lovable.app/join?ref=CODE keeps the code until sign-up, then opens sign-up.
export const Route = createFileRoute("/join")({
  validateSearch: (s: Record<string, unknown>): { ref?: string } => {
    const ref = refFromSearch(s);
    return ref ? { ref } : {};
  },
  head: () => ({
    meta: [
      { title: "הוזמנת ל-Cravio · 10 קרדיטים במתנה" },
      { name: "description", content: "Create games and apps with AI in seconds. Join with a friend's invite and get 10 free credits ⚡" },
      { property: "og:title", content: "You're invited to Cravio ⚡ 10 free credits" },
      { property: "og:description", content: "Create games and apps with AI in seconds. Join with a friend's invite and get 10 free credits." },
      { property: "og:image", content: "https://cravio-web.lovable.app/og-cravio.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: JoinPage,
});

function JoinPage() {
  const { ref } = Route.useSearch();
  const navigate = useNavigate();
  useEffect(() => {
    if (ref) saveReferral(ref);
    navigate({ to: "/auth", search: ref ? ({ ref } as never) : undefined, replace: true });
  }, [ref, navigate]);
  return (
    <div className="grid min-h-dvh place-items-center bg-[#090514]">
      <Loader2 className="h-8 w-8 animate-spin text-purple-700 dark:text-purple-300" />
    </div>
  );
}
