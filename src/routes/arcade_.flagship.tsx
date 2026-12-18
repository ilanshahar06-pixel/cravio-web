import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { FlagshipGame } from "@/components/games/flagship/FlagshipGame";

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
    ],
  }),
  component: FlagshipPage,
});

function FlagshipPage() {
  const navigate = useNavigate();
  return <FlagshipGame onClose={() => void navigate({ to: "/arcade" })} />;
}
