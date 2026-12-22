import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { slugForHost } from "@/lib/domains/domains.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { CravioHome } from "@/components/CravioHome";
import { createProject } from "@/lib/projects.functions";
import { browserCreationStorage, saveCreationHandoff, type CreationDraft } from "@/lib/creation-handoff";
import { useI18n } from "@/lib/i18n";

const OWN_HOSTS = /(^|\.)(lovable\.app|lovableproject\.com)$|^(localhost|127\.0\.0\.1)$/i;

export const Route = createFileRoute("/")({
  // A custom domain connected to a creation opens that creation full screen.
  beforeLoad: async () => {
    if (typeof window !== "undefined" && OWN_HOSTS.test(window.location.hostname)) return;
    const slug = await slugForHost().catch(() => null);
    if (slug) throw redirect({ to: "/p/$publishSlug", params: { publishSlug: slug }, search: { app: 1 } });
  },
  head: () => ({
    meta: [
      { title: "Cravio · AI app & game builder" },
      { name: "description", content: "Describe your vision and Cravio builds apps, games and pages instantly." },
      { property: "og:title", content: "Cravio · AI app & game builder" },
      { property: "og:description", content: "Describe your vision and start building a working app or game with AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const createFn = useServerFn(createProject);
  const { t } = useI18n();

  async function onCreateProject(draft: CreationDraft): Promise<boolean> {
    try {
      const name = draft.prompt.trim().slice(0, 80) || draft.attachments[0]?.name || undefined;
      const row = await createFn({ data: name ? { name } : {} });
      saveCreationHandoff(row.id, draft, browserCreationStorage());
      await navigate({ to: "/build/$projectId", params: { projectId: row.id } });
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("יצירה נכשלה"));
      return false;
    }
  }

  return <CravioHome onCreateProject={onCreateProject} />;
}
