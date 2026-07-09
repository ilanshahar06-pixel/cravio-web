import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getByPublishSlug } from "@/lib/projects.functions";

export const Route = createFileRoute("/p/$publishSlug")({
  head: () => ({ meta: [{ title: "יצירה מפורסמת · Cravio" }] }),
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
    <iframe title={data.name} srcDoc={data.code}
      sandbox="allow-scripts allow-forms allow-modals allow-popups allow-same-origin"
      className="h-screen w-screen border-0" />
  );
}
