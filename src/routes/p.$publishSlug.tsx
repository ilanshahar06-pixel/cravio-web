import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getByPublishSlug } from "@/lib/projects.functions";
import cravioLogo from "@/assets/cravio-logo.png";

export const Route = createFileRoute("/p/$publishSlug")({
  head: () => ({
    meta: [
      { title: "יצירה מפורסמת · Cravio" },
      { name: "description", content: "יצירה שנבנתה ופורסמה ב-Cravio." },
      { property: "og:title", content: "יצירה מפורסמת · Cravio" },
      { property: "og:description", content: "יצירה שנבנתה ופורסמה ב-Cravio." },
    ],
    links: [{ rel: "icon", href: "/favicon.png", type: "image/png" }],
  }),
  component: PublishedView,
});

function PublishedView() {
  const { publishSlug } = Route.useParams();
  const getFn = useServerFn(getByPublishSlug);
  const { data, isLoading, error } = useQuery({
    queryKey: ["publish", publishSlug],
    queryFn: () => getFn({ data: { slug: publishSlug } }),
  });

  if (isLoading) return <div className="p-12 text-center">טוען…</div>;
  if (error || !data) return <div className="p-12 text-center">😕 הפרויקט לא זמין</div>;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b-2 border-foreground/80 bg-white/80 p-3 backdrop-blur">
        <Link to="/" className="flex items-center gap-2">
          <img src={cravioLogo} alt="Cravio" width={32} height={32} className="h-8 w-8" />
          <span className="font-display font-bold">Cravio</span>
        </Link>
        <span className="text-sm font-display truncate max-w-[50%]">{data.name}</span>
        <Link to="/" className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✨ צרו משלכם</Link>
      </header>
      <iframe title={data.name} srcDoc={data.code}
        sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
        className="flex-1 w-full border-0" />
    </div>
  );
}
