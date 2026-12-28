import { createFileRoute } from "@tanstack/react-router";
import { StaffConsole } from "@/components/staff/StaffConsole";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [
      { title: "Staff console · Cravio" },
      { name: "description", content: "Cravio staff console for support tickets, the content report queue and staff accounts." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Staff console · Cravio" },
      { property: "og:description", content: "Cravio staff console for support tickets, the content report queue and staff accounts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StaffConsole,
});
