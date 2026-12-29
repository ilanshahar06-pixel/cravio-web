import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FlagshipGame } from "@/components/games/flagship/FlagshipGame";
import { normalizeChallengeCode } from "@/lib/arcade/score-challenge";

export const Route = createFileRoute("/arcade_/flagship")({
  head: () => ({
    meta: [
      { title: "Neon Cyber Strike · Cravio Arcade" },
      {
        name: "description",
        content:
          "Cravio's flagship neon shooter: 20 levels, an alien mothership, EMP bombs and a cloud leaderboard.",
      },
      { property: "og:title", content: "Neon Cyber Strike · Cravio Arcade" },
      {
        property: "og:description",
        content:
          "20 levels, an alien mothership, EMP bombs and a cloud leaderboard. How far can you go?",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { challenge?: string } => {
    const code = normalizeChallengeCode(s.challenge);
    return code ? { challenge: code } : {};
  },
  component: FlagshipPage,
});

function FlagshipPage() {
  const navigate = useNavigate();
  const { challenge } = Route.useSearch();
  return <FlagshipGame challenge={challenge ?? null} onClose={() => void navigate({ to: "/arcade" })} />;
}
