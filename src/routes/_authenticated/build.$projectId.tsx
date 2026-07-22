import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { getMyProject, generateCode, updateProject } from "@/lib/projects.functions";
import { PromptBar, type Attachment } from "@/components/PromptBar";
import { AdvisoryChat } from "@/components/AdvisoryChat";

export const Route = createFileRoute("/_authenticated/build/$projectId")({
  head: () => ({ meta: [{ title: "בילדר · Cravio" }] }),
  component: BuilderPage,
});

function BuilderPage() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const getFn = useServerFn(getMyProject);
  const generateFn = useServerFn(generateCode);
  const updateFn = useServerFn(updateProject);

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getFn({ data: { id: projectId } }),
  });

  const [chatOpen, setChatOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);


  const genMut = useMutation({
    mutationFn: (v: { prompt: string; attachments: Attachment[] }) =>
      generateFn({ data: { projectId, prompt: v.prompt, attachments: v.attachments } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "שגיאה"),
  });

  type UpdatePatch = { id: string; name?: string; share_permission?: "view" | "edit" | "none"; is_published?: boolean };
  const updateMut = useMutation({
    mutationFn: (patch: UpdatePatch) => updateFn({ data: patch }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
  });


  function download() {
    if (!project?.code) return;
    const blob = new Blob([project.code], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${project.name || "cravio"}.html`;
    a.click(); URL.revokeObjectURL(url);
  }

  async function togglePublish() {
    if (!project) return;
    await updateMut.mutateAsync({ id: project.id, is_published: !project.is_published });
    toast.success(project.is_published ? "בוטל הפרסום" : "פורסם! 🚀");
  }

  if (isLoading || !project) return <div className="p-12 text-center">טוען…</div>;

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${project.share_id}` : "";
  const publishUrl = project.publish_slug && typeof window !== "undefined" ? `${window.location.origin}/p/${project.publish_slug}` : "";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground/80 bg-white/80 p-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Link to="/projects" className="btn-toy bg-cream !py-1.5 !px-3 text-sm">← חזרה</Link>
          {nameDraft !== null ? (
            <input autoFocus value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => { if (nameDraft && nameDraft !== project.name) updateMut.mutate({ id: project.id, name: nameDraft }); setNameDraft(null); }}
              className="rounded-lg border-2 border-foreground/70 bg-white px-2 py-1 font-display" />
          ) : (
            <button onClick={() => setNameDraft(project.name)} className="font-display text-lg hover:underline">{project.name} ✎</button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setChatOpen(true)} className="btn-toy bg-mint text-white !py-1.5 !px-3 text-sm">💬 ייעוץ</button>
          <button onClick={() => setPromptsOpen(true)} className="btn-toy bg-sun !py-1.5 !px-3 text-sm">📝 מה כתבתי</button>
          <button onClick={() => setCodeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{"</>"} הקוד</button>
          <button onClick={() => setShareOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">🔗 שיתוף</button>
          <button onClick={togglePublish} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm">
            {project.is_published ? "בטל פרסום" : "🚀 פרסם"}
          </button>
          <button onClick={download} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">⬇ הורדה</button>

        </div>
      </header>

      {/* Preview */}
      <div className="flex-1 p-4">
        {project.code ? (
          <iframe
            key={project.updated_at}
            title="preview"
            srcDoc={project.code}
            sandbox="allow-scripts allow-forms allow-modals allow-popups"
            className="h-full min-h-[60vh] w-full rounded-2xl border-2 border-foreground/80 bg-white shadow-[6px_6px_0_0_rgba(34,20,60,.9)]"
          />
        ) : (
          <div className="card-toy flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
            <div className="text-6xl animate-floaty">🎨</div>
            <h2 className="mt-4 text-2xl font-display">מה נבנה היום?</h2>
            <p className="mt-2 text-muted-foreground">כתוב תיאור בבר למטה. אתה יכול לצרף תמונות או קבצים.</p>
          </div>
        )}
      </div>

      {/* Prompt bar */}
      <div className="sticky bottom-0 border-t-2 border-foreground/80 bg-cream/95 p-4 backdrop-blur">
        <div className="mx-auto max-w-4xl">
          <PromptBar
            loading={genMut.isPending}
            onSubmit={async (prompt, attachments) => { await genMut.mutateAsync({ prompt, attachments }); }}
          />
        </div>
      </div>

      {chatOpen && <AdvisoryChat projectId={project.id} onClose={() => setChatOpen(false)} initialMessages={Array.isArray(project.advisory_chat) ? (project.advisory_chat as unknown as { role: "user" | "assistant"; content: string }[]) : undefined} />}

      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShareOpen(false)}>
          <div className="card-toy w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-display">שיתוף</h3>
            <p className="mt-1 text-sm text-muted-foreground">בחר איזו הרשאה יש למי שיקבל את הלינק:</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["view", "edit", "none"] as const).map((p) => (
                <button key={p}
                  onClick={() => updateMut.mutate({ id: project.id, share_permission: p })}
                  className={`btn-toy !px-2 !py-2 text-sm ${project.share_permission === p ? "text-white animate-gradient" : "bg-cream"}`}
                  style={project.share_permission === p ? { background: "var(--gradient-primary)" } : {}}
                >{p === "view" ? "👁 צפייה" : p === "edit" ? "✏ עריכה (רמיקס)" : "🚫 סגור"}</button>
              ))}
            </div>
            {project.share_permission !== "none" && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">קישור לשיתוף</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={shareUrl} className="flex-1 rounded-xl border-2 border-foreground/70 bg-white px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success("הועתק!"); }} className="btn-toy bg-mint text-white !py-2 !px-3 text-sm">העתק</button>
                </div>
              </div>
            )}
            {project.is_published && publishUrl && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">קישור פרסום ציבורי</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={publishUrl} className="flex-1 rounded-xl border-2 border-foreground/70 bg-white px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(publishUrl); toast.success("הועתק!"); }} className="btn-toy bg-purple text-white !py-2 !px-3 text-sm">העתק</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
