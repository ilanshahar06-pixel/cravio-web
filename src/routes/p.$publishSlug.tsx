import { createFileRoute, Link } from "@tanstack/react-router";
import { getByPublishSlug } from "@/lib/projects.functions";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import cravioLogo from "@/assets/cravio-logo.png";

const DEFAULT_TITLE = "Cravio · Made with AI";
const SHARE_DESCRIPTION =
  "Play and experience this app built instantly with AI on Cravio. Create your own for free ⚡";

export const Route = createFileRoute("/p/$publishSlug")({
  // Loaded on the server too, so link previews (WhatsApp, social apps) see the creation's name.
  loader: async ({ params }) => {
    try {
      return await getByPublishSlug({ data: { slug: params.publishSlug } });
    } catch {
      return null;
    }
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name?.trim();
    const title = name ? `${name} · Cravio` : DEFAULT_TITLE;
    return {
      meta: [
        { title },
        { name: "description", content: SHARE_DESCRIPTION },
        { property: "og:title", content: title },
        { property: "og:description", content: SHARE_DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:site_name", content: "Cravio" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: SHARE_DESCRIPTION },
      ],
      links: [{ rel: "icon", href: "/favicon.png", type: "image/png" }],
    };
  },
  component: PublishedView,
});

function PublishedView() {
  const { t } = useI18n();
  const data = Route.useLoaderData();

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090514] p-12 text-center text-white/80">
        {t("😕 הפרויקט לא זמין")}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#090514]">
      <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#090514]/80 p-3 backdrop-blur-2xl">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img
            src={cravioLogo}
            alt="Cravio"
            width={32}
            height={32}
            className="h-8 w-8 rounded-full shadow-[0_0_16px_-2px_rgba(168,85,247,0.7)]"
          />
          <span className="hidden font-display font-bold text-white sm:inline">Cravio</span>
        </Link>
        <span className="min-w-0 max-w-[40%] truncate font-display text-sm text-white/85">
          {data.name}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher />
          <Link
            to="/"
            className="whitespace-nowrap rounded-full border border-purple-500/30 bg-purple-600/20 px-3.5 py-1.5 text-sm font-semibold text-white shadow-[0_0_18px_-4px_rgba(168,85,247,0.65)] backdrop-blur-xl transition hover:border-purple-400/60 hover:bg-purple-600/35 hover:shadow-[0_0_24px_-4px_rgba(168,85,247,0.85)]"
          >
            {t("✨ צרו משלכם")}
          </Link>
        </div>
      </header>
      <iframe
        title={data.name}
        srcDoc={data.code}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"
        className="w-full flex-1 border-0"
      />
    </div>
  );
}
