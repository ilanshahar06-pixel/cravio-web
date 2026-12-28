import { createFileRoute } from "@tanstack/react-router";
import { OwnerAdminPage } from "@/components/admin/OwnerAdminPage";

// The owner's admin page. Never indexed; every tool on it is owner-checked on the server.
export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin · Cravio" },
      { name: "description", content: "Cravio owner admin: showcase, challenges, creators, billing, support and staff." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin · Cravio" },
      { property: "og:description", content: "Cravio owner admin: showcase, challenges, creators, billing, support and staff." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OwnerAdminPage,
});
