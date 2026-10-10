import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyProject, deleteProject, generateCode, updateProject, restoreVersion, toggleFavoriteVersion } from "@/lib/projects.functions";
import { PromptBar, type Attachment } from "@/components/PromptBar";
import { AdvisoryChat } from "@/components/AdvisoryChat";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { CopyrightMark } from "@/components/CopyrightMark";
import { QrCode } from "@/components/QrCode";

type Tier = "fast" | "smart" | "pro";
type Version = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };

export const Route = createFileRoute("/_authenticated/build/$projectId")({
  head: () => ({ meta: [{ title: "בילדר · Cravio" }] }),
  component: BuilderPage,
});

function BuilderPage() {
  const { t, locale } = useI18n();
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const getFn = useServerFn(getMyProject);
  const generateFn = useServerFn(generateCode);
  const updateFn = useServerFn(updateProject);
  const restoreFn = useServerFn(restoreVersion);
  const favFn = useServerFn(toggleFavoriteVersion);

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getFn({ data: { id: projectId } }),
  });

  const [chatOpen, setChatOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<"html" | "css" | "js">("html");
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "tablet" | "phone">("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const deleteFn = useServerFn(deleteProject);
  const projRef = useRef(project);
  projRef.current = project;
  const genStarted = useRef(false);
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setFullscreen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);
  // Leaving an empty creation (nothing written, nothing built) deletes it.
  useEffect(() => () => {
    const p = projRef.current;
    const hist = Array.isArray(p?.prompts_history) ? p.prompts_history : [];
    const chat = Array.isArray(p?.advisory_chat) ? p.advisory_chat : [];
    if (p && !p.code && hist.length === 0 && chat.length === 0 && !genStarted.current) {
      deleteFn({ data: { id: p.id } }).then(() => qc.invalidateQueries({ queryKey: ["projects"] })).catch(() => {});
    }
  }, []);
  const abortRef = useRef<AbortController | null>(null);

  type GenVars = { prompt: string; attachments: Attachment[]; tier: Tier };
  const genMut = useMutation<{ code: string }, Error, GenVars>({
    mutationFn: (v) => {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
      genStarted.current = true;
      const ac = new AbortController();
      abortRef.current = ac;
      return generateFn({ data: { projectId, prompt: v.prompt, attachments: v.attachments, tier: v.tier }, signal: ac.signal });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      const title = t("✅ היצירה שלך מוכנה!");
      const body = t("Cravio סיים את מה שביקשת");
      toast.success(title, { description: body });
      try {
        if (document.hidden && typeof Notification !== "undefined" && Notification.permission === "granted") {
          const n = new Notification(title, { body });
          n.onclick = () => { window.focus(); n.close(); };
        }
      } catch { /* notifications unsupported */ }
    },
    onError: (e) => {
      const msg = e instanceof Error ? e.message : t("שגיאה");
      if (!/aborted|AbortError/i.test(msg)) toast.error(msg);
    },
  });

  function cancelGen() {
    abortRef.current?.abort();
    abortRef.current = null;
    genMut.reset();
    toast(t("היצירה בוטלה"));
  }

  const restoreMut = useMutation({
    mutationFn: (versionId: string) => restoreFn({ data: { projectId, versionId } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["project", projectId] }); toast.success(t("שוחזר! ✨")); },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("שגיאה")),
  });
  const favMut = useMutation({
    mutationFn: (versionId: string) => favFn({ data: { projectId, versionId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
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
    toast.success(project.is_published ? t("בוטל הפרסום") : t("פורסם! 🚀"));
  }

  if (isLoading || !project) return <div className="p-12 text-center">{t("טוען…")}</div>;

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${project.share_id}` : "";
  const publishUrl = project.publish_slug && typeof window !== "undefined" ? `${window.location.origin}/p/${project.publish_slug}` : "";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top bar */}
      <header className="flex flex-col gap-2 border-b-2 border-foreground/80 bg-white/80 p-2 backdrop-blur sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/projects" className="btn-toy shrink-0 bg-cream !py-1.5 !px-3 text-sm">{t("← חזרה")}</Link>
          {nameDraft !== null ? (
            <input autoFocus value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => { if (nameDraft && nameDraft !== project.name) updateMut.mutate({ id: project.id, name: nameDraft }); setNameDraft(null); }}
              className="min-w-0 flex-1 rounded-lg border-2 border-foreground/70 bg-white px-2 py-1 font-display" />
          ) : (
            <button onClick={() => setNameDraft(project.name)} className="min-w-0 truncate font-display text-base hover:underline sm:text-lg">{project.name === "יצירה חדשה" ? t("יצירה חדשה") : project.name} ✎</button>
          )}
          <span className="shrink-0"><CopyrightMark /></span>
          <LanguageSwitcher className="ms-auto shrink-0 sm:hidden" />
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:block" />
          <div className="-mx-2 flex min-w-0 items-center gap-2 overflow-x-auto px-2 pb-2 pt-1 sm:mx-0 sm:overflow-visible sm:p-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
          <button onClick={() => setChatOpen(true)} className="btn-toy bg-mint text-white !py-1.5 !px-3 text-sm">{t("💬 ייעוץ")}</button>
          <button onClick={() => setVersionsOpen(true)} className="btn-toy bg-pink text-white !py-1.5 !px-3 text-sm">{t("🕘 גרסאות")}</button>
          <button onClick={() => setPromptsOpen(true)} className="btn-toy bg-sun !py-1.5 !px-3 text-sm">{t("📝 מה כתבתי")}</button>
          <button onClick={() => setCodeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{"</>"} {t("הקוד")}</button>
          <button onClick={() => setShareOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{t("🔗 שיתוף")}</button>
          <button onClick={togglePublish} disabled={!project.code && !project.is_published} title={!project.code ? t("כתוב בקשה בבר למטה 🎨") : undefined} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm disabled:opacity-50">
            {project.is_published ? t("בטל פרסום") : t("🚀 פרסם")}
          </button>
          <button onClick={download} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{t("⬇ הורדה")}</button>
          </div>
        </div>
      </header>

      {/* Preview */}
      <div className="flex-1 p-2 sm:p-4">
        {project.code ? (
          <div className={fullscreen ? "fixed inset-0 z-[70] flex flex-col bg-background" : "flex flex-col gap-2"}>
            <div className={`flex items-center justify-center gap-2 ${fullscreen ? "p-2" : ""}`}>
              {([["desktop", "🖥", "מחשב"], ["tablet", "📱", "טאבלט"], ["phone", "📲", "טלפון"]] as const).map(([d, ic, lb]) => (
                <button key={d} onClick={() => setDevice(d)}
                  className={`btn-toy !py-1 !px-3 text-xs ${device === d ? "bg-purple text-white" : "bg-cream"}`}>{ic} {t(lb)}</button>
              ))}
              <button onClick={() => setFullscreen((f) => !f)} className="btn-toy bg-sun !py-1 !px-3 text-xs">
                {fullscreen ? t("✕ יציאה ממסך מלא") : t("⛶ מסך מלא")}
              </button>
            </div>
            <div className="flex flex-1 justify-center">
              <iframe
                key={project.updated_at}
                title="preview"
                srcDoc={project.code}
                sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock"
                style={{ width: device === "desktop" ? "100%" : device === "tablet" ? 768 : 390, maxWidth: "100%" }}
                className={`${fullscreen ? "h-full" : "h-[65vh]"} rounded-2xl border-2 border-foreground/80 bg-white shadow-[6px_6px_0_0_rgba(34,20,60,.9)] transition-all`}
              />
            </div>
          </div>
        ) : (
          <div className="card-toy flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
            <div className="text-6xl animate-floaty">🎨</div>
            <h2 className="mt-4 text-2xl font-display">{t("מה נבנה היום?")}</h2>
            <p className="mt-2 text-muted-foreground">{t("כתוב תיאור בבר למטה. אתה יכול לצרף תמונות או קבצים.")}</p>
          </div>
        )}
      </div>

      {/* Prompt bar */}
      <div className="sticky bottom-0 border-t-2 border-foreground/80 bg-cream/95 p-4 backdrop-blur">
        <div className="mx-auto max-w-4xl space-y-2">
          {genMut.isError && !genMut.isPending && (
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-destructive/60 bg-destructive/10 px-3 py-2 text-sm">
              <span>{t("⚠️ נכשל:")} {genMut.error?.message?.slice(0, 140) || t("שגיאה")}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => { if (genMut.variables) genMut.mutate(genMut.variables); }}
                  className="btn-toy bg-mint text-white !py-1 !px-3 text-xs"
                >{t("🔁 נסה שוב")}</button>
                <button onClick={() => genMut.reset()} className="btn-toy bg-cream !py-1 !px-3 text-xs">{t("סגור")}</button>
              </div>
            </div>
          )}
          <PromptBar
            loading={genMut.isPending}
            onCancel={cancelGen}
            onSubmit={async (prompt, attachments, tier) => { await genMut.mutateAsync({ prompt, attachments, tier }); }}
          />
        </div>
      </div>

      {chatOpen && <AdvisoryChat projectId={project.id} onClose={() => setChatOpen(false)} initialMessages={Array.isArray(project.advisory_chat) ? (project.advisory_chat as unknown as { role: "user" | "assistant"; content: string }[]) : undefined} />}

      {shareOpen && (() => {
        const link = publishUrl && project.is_published ? publishUrl : project.share_permission !== "none" ? shareUrl : "";
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setShareOpen(false)}>
          <div className="card-toy relative w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShareOpen(false)} aria-label="close" className="absolute end-3 top-3 rounded-full bg-cream px-2 py-0.5 text-lg">✕</button>
            <h3 className="text-xl font-display">{t("שיתוף")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("בחר איזו הרשאה יש למי שיקבל את הלינק:")}</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["view", "edit", "none"] as const).map((p) => (
                <button key={p}
                  onClick={() => updateMut.mutate({ id: project.id, share_permission: p })}
                  className={`btn-toy !px-2 !py-2 text-sm ${project.share_permission === p ? "text-white animate-gradient" : "bg-cream"}`}
                  style={project.share_permission === p ? { background: "var(--gradient-primary)" } : {}}
                >{p === "view" ? t("👁 צפייה") : p === "edit" ? t("✏ עריכה (רמיקס)") : t("🚫 סגור")}</button>
              ))}
            </div>
            {project.share_permission !== "none" && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">{t("קישור לשיתוף")}</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={shareUrl} className="flex-1 rounded-xl border-2 border-foreground/70 bg-white px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success(t("הועתק!")); }} className="btn-toy bg-mint text-white !py-2 !px-3 text-sm">{t("העתק")}</button>
                </div>
              </div>
            )}
            {project.is_published && publishUrl && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">{t("קישור פרסום ציבורי")}</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={publishUrl} className="flex-1 rounded-xl border-2 border-foreground/70 bg-white px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(publishUrl); toast.success(t("הועתק!")); }} className="btn-toy bg-purple text-white !py-2 !px-3 text-sm">{t("העתק")}</button>
                </div>
              </div>
            )}
            {link && (
              <div className="mt-5 flex items-center gap-4">
                <QrCode value={link} />
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">{t("סרוק במצלמת הטלפון 📱")}</p>
                  <a target="_blank" rel="noreferrer"
                    href={`https://wa.me/?text=${encodeURIComponent(`${project.name} — Cravio ⚡ ${link}`)}`}
                    className="btn-toy inline-block bg-mint text-white !py-2 !px-3 text-sm">{t("💬 שתף בוואטסאפ")}</a>
                </div>
              </div>
            )}
          </div>
        </div>
        );
      })()}


      {codeOpen && (() => {
        const full = project.code || "";
        const cssMatches = Array.from(full.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)).map((m) => m[1]).join("\n\n");
        const jsMatches = Array.from(full.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)).map((m) => m[1]).join("\n\n");
        const htmlOnly = full
          .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "<!-- CSS -->")
          .replace(/<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, "<!-- JS -->");
        const current = codeTab === "css" ? cssMatches : codeTab === "js" ? jsMatches : htmlOnly;
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setCodeOpen(false)}>
            <div className="card-toy flex max-h-[85vh] w-full max-w-3xl flex-col p-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-display">{"</>"} {t("הקוד של היצירה")}</h3>
                <div className="flex gap-2">
                  <button
                    onClick={() => { if (current) { navigator.clipboard.writeText(current); toast.success(t("הועתק!")); } }}
                    className="btn-toy bg-mint text-white !py-1.5 !px-3 text-sm"
                  >{t("העתק")}</button>
                  <button onClick={() => setCodeOpen(false)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✕</button>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                {(["html", "css", "js"] as const).map((t) => (
                  <button key={t} onClick={() => setCodeTab(t)}
                    className={`btn-toy !py-1 !px-3 text-sm ${codeTab === t ? "text-white animate-gradient" : "bg-cream"}`}
                    style={codeTab === t ? { background: "var(--gradient-primary)" } : {}}
                  >{t === "html" ? "HTML" : t === "css" ? "CSS" : "JavaScript"}</button>
                ))}
              </div>
              <pre className="mt-3 flex-1 overflow-auto rounded-xl border-2 border-foreground/70 bg-[#1e1e2e] p-3 text-xs text-white" dir="ltr">
                <code>{current || `${t("אין עדיין")} ${codeTab.toUpperCase()} — ${t("כתוב בקשה בבר למטה 🎨")}`}</code>
              </pre>
            </div>
          </div>
        );
      })()}

      {promptsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setPromptsOpen(false)}>
          <div className="card-toy flex max-h-[85vh] w-full max-w-2xl flex-col p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-display">{t("📝 מה כתבתי ל‑AI")}</h3>
              <button onClick={() => setPromptsOpen(false)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✕</button>
            </div>
            <div className="mt-3 flex-1 space-y-2 overflow-auto">
              {(() => {
                const hist = Array.isArray(project.prompts_history) ? (project.prompts_history as unknown as { prompt: string; at?: string }[]) : [];
                if (hist.length === 0) return <p className="text-sm text-muted-foreground">{t("עדיין לא שלחת בקשות.")}</p>;
                return hist.slice().reverse().map((h, i) => (
                  <div key={i} className="rounded-xl border-2 border-foreground/70 bg-white p-3">
                    {h.at && <div className="text-[10px] text-muted-foreground">{new Date(h.at).toLocaleString(locale)}</div>}
                    <div className="mt-1 whitespace-pre-wrap text-sm">{h.prompt}</div>
                    <button
                      onClick={() => { navigator.clipboard.writeText(h.prompt); toast.success(t("הועתק!")); }}
                      className="mt-2 text-xs text-primary hover:underline"
                    >{t("העתק")}</button>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setVersionsOpen(false)}>
          <div className="card-toy flex max-h-[85vh] w-full max-w-2xl flex-col p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-display">{t("🕘 גרסאות קודמות")}</h3>
              <button onClick={() => setVersionsOpen(false)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✕</button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("כל בקשה שומרת גרסה. סמן ⭐ מועדף כדי לשמור לצמיתות, או שחזר כדי לחזור לגרסה קודמת.")}</p>
            <div className="mt-3 flex-1 space-y-2 overflow-auto">
              {(() => {
                const versions: Version[] = Array.isArray((project as unknown as { versions?: Version[] }).versions)
                  ? ((project as unknown as { versions: Version[] }).versions) : [];
                if (versions.length === 0) return <p className="text-sm text-muted-foreground">{t("אין עדיין גרסאות קודמות.")}</p>;
                return versions.slice().reverse().map((v) => (
                  <div key={v.id} className="flex items-start justify-between gap-2 rounded-xl border-2 border-foreground/70 bg-white p-3">
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] text-muted-foreground">{new Date(v.at).toLocaleString(locale)}</div>
                      {v.prompt && <div className="mt-1 truncate text-sm">{v.prompt}</div>}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <button
                        onClick={() => favMut.mutate(v.id)}
                        title={v.favorite ? t("בטל מועדף") : t("סמן כמועדף")}
                        className={`btn-toy !py-1 !px-2 text-sm ${v.favorite ? "bg-sun" : "bg-cream"}`}
                      >{v.favorite ? "⭐" : "☆"}</button>
                      <button
                        onClick={() => { if (confirm(t("לשחזר לגרסה הזאת? הגרסה הנוכחית תישמר בהיסטוריה."))) restoreMut.mutate(v.id); }}
                        className="btn-toy bg-mint text-white !py-1 !px-2 text-xs"
                      >{t("שחזר")}</button>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

