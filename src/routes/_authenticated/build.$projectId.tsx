import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyProject, deleteProject, generateCode, updateProject, restoreVersion, toggleFavoriteVersion } from "@/lib/projects.functions";
import { PromptBar, type Attachment } from "@/components/PromptBar";
import { AdvisoryChat } from "@/components/AdvisoryChat";
import { useI18n } from "@/lib/i18n";
import { SettingsButton } from "@/components/SettingsModal";
import { playSystemSound } from "@/lib/sound";
import { CopyrightMark } from "@/components/CopyrightMark";
import { QrCode } from "@/components/QrCode";
import { getMyFixes } from "@/lib/credits.functions";
import { Info, MessageSquare, Share2, Code2, Globe } from "lucide-react";
import { cravioConfirm } from "@/components/ConfirmHost";
import { PublishLaunchpad } from "@/components/PublishLaunchpad";
import { browserCreationStorage, takeCreationHandoff } from "@/lib/creation-handoff";

const PICK_HOOK = `<script>(function(){var b=document.createElement("div");b.style.cssText="position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #8b5cf6;background:rgba(139,92,246,.12);border-radius:4px;transition:all .06s";var l=document.createElement("div");l.style.cssText="position:fixed;pointer-events:none;z-index:2147483647;background:#8b5cf6;color:#fff;font:11px sans-serif;padding:2px 6px;border-radius:4px";document.addEventListener("DOMContentLoaded",function(){document.body.appendChild(b);document.body.appendChild(l)});function d(e){var t=e.tagName.toLowerCase();var x=(e.innerText||e.getAttribute("alt")||e.getAttribute("placeholder")||"").trim().replace(/\\s+/g," ").slice(0,40);return t+(e.id?"#"+e.id:"")+(x?' "'+x+'"':"")}document.addEventListener("mouseover",function(e){var r=e.target.getBoundingClientRect();b.style.left=r.left+"px";b.style.top=r.top+"px";b.style.width=r.width+"px";b.style.height=r.height+"px";l.textContent=d(e.target);l.style.left=r.left+"px";l.style.top=Math.max(0,r.top-18)+"px"},true);document.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();parent.postMessage({__cravioPick:d(e.target)},"*")},true)})();</script>`;
const ERROR_HOOK = `<script>(function(){var IGN=/^(script error\\.?|resizeobserver|.*(play\\(\\)|autoplay|notallowederror|audiocontext|aborterror|failed to fetch|networkerror|load failed|tailwind).*)$/i;function s(m){m=String(m||"");if(!m||IGN.test(m.trim()))return;try{parent.postMessage({__cravioError:m.slice(0,300)},"*")}catch(e){}}window.addEventListener("error",function(e){if(!e.message||!e.lineno||e.target&&e.target!==window)return;s(e.message+" @"+e.lineno)});window.addEventListener("unhandledrejection",function(e){var r=e.reason;if(!r||!(r instanceof Error))return;s("Promise: "+r.message)});})();</script>`;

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
  const [launchOpen, setLaunchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [codeTab, setCodeTab] = useState<"html" | "css" | "js">("html");
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [device, setDevice] = useState<"desktop" | "tablet" | "phone">("desktop");
  const [fullscreen, setFullscreen] = useState(false);
  const [queue, setQueue] = useState<{ id: string; prompt: string; attachments: Attachment[]; tier: Tier }[]>([]);
  const queueRef = useRef(queue);
  queueRef.current = queue;
  const [stopMenu, setStopMenu] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  const [seed, setSeed] = useState<{ text: string; n: number } | undefined>();
  const fixesFn = useServerFn(getMyFixes);
  const { data: fixes } = useQuery({ queryKey: ["fixes"], queryFn: () => fixesFn() });
  const tRef = useRef(t);
  tRef.current = t;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const d = e.data as { __cravioError?: string };
      const pk = (e.data as { __cravioPick?: string })?.__cravioPick;
      if (typeof pk === "string") {
        setPicking(false);
        setSeed((p) => ({ text: `${tRef.current("באלמנט שנבחר")} (${pk}): `, n: (p?.n ?? 0) + 1 }));
        return;
      }
      if (d && typeof d.__cravioError === "string") {
        setPreviewErrors((prev) => (prev.includes(d.__cravioError!) || prev.length >= 5 ? prev : [...prev, d.__cravioError!]));
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);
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
  const autoStartRef = useRef<string | null>(null);

  type GenVars = { prompt: string; attachments: Attachment[]; tier: Tier; autoFixErrors?: string };
  const genMut = useMutation<{ code: string }, Error, GenVars>({
    mutationFn: (v) => {
      if (typeof Notification !== "undefined" && Notification.permission === "default") {
        Notification.requestPermission().catch(() => {});
      }
      genStarted.current = true;
      const ac = new AbortController();
      abortRef.current = ac;
      return generateFn({ data: { projectId, prompt: v.prompt, attachments: v.attachments, tier: v.tier, autoFixErrors: v.autoFixErrors }, signal: ac.signal });
    },
    onSuccess: () => {
      playSystemSound("success");
      setPreviewErrors([]);
      qc.invalidateQueries({ queryKey: ["fixes"] });
      const next = queueRef.current[0];
      if (next) {
        setQueue((q) => q.slice(1));
        setTimeout(() => genMut.mutate({ prompt: next.prompt, attachments: next.attachments, tier: next.tier }), 50);
      }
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

  useEffect(() => {
    if (!project || project.code || genMut.isPending || autoStartRef.current === projectId) return;
    autoStartRef.current = projectId;
    const draft = takeCreationHandoff(projectId, browserCreationStorage());
    if (draft) genMut.mutate(draft);
  }, [project, projectId, genMut]);

  function cancelGen() {
    if (queueRef.current.length > 0) { setStopMenu(true); return; }
    stopCurrent();
  }
  function stopCurrent(clearQueue = false) {
    setStopMenu(false);
    if (clearQueue) setQueue([]);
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
    if (!project.is_published) {
      // Never publish in one click: open the launch form so the creator decides what goes out.
      setShareOpen(false);
      setLaunchOpen(true);
      return;
    }
    await updateMut.mutateAsync({ id: project.id, is_published: false });
    toast.success(t("בוטל הפרסום"));
  }

  const assistantCount = Array.isArray(project?.advisory_chat) ? (project!.advisory_chat as { role?: string }[]).filter((m) => m?.role === "assistant").length : 0;
  const [seen, setSeen] = useState<number | null>(null);
  useEffect(() => { setSeen(Number(localStorage.getItem(`cravio-seen-${projectId}`) ?? "0")); }, [projectId]);
  const unread = seen === null || chatOpen ? 0 : Math.max(0, assistantCount - seen);
  function markSeen() { localStorage.setItem(`cravio-seen-${projectId}`, String(assistantCount)); setSeen(assistantCount); }
  useEffect(() => { if (chatOpen) markSeen(); }, [chatOpen, assistantCount]);

  if (isLoading || !project) return <div className="p-12 text-center">{t("טוען…")}</div>;

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${project.share_id}` : "";
  const publishUrl = project.publish_slug && typeof window !== "undefined" ? `${window.location.origin}/p/${project.publish_slug}` : "";

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden">
      {/* Top bar */}
      <header className="flex min-w-0 flex-col gap-2 border-b border-border bg-card backdrop-blur-xl p-2 backdrop-blur sm:p-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/projects" className="btn-toy shrink-0 bg-cream !py-1.5 !px-3 text-sm">{t("← חזרה")}</Link>
          {nameDraft !== null ? (
            <input autoFocus value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => { if (nameDraft && nameDraft !== project.name) updateMut.mutate({ id: project.id, name: nameDraft }); setNameDraft(null); }}
              className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 font-display" />
          ) : (
            <button onClick={() => setNameDraft(project.name)} className="min-w-0 truncate font-display text-base hover:underline sm:text-lg">{project.name === "יצירה חדשה" ? t("יצירה חדשה") : project.name} ✎</button>
          )}
          <SettingsButton project={{ name: project.name, code: project.code }} />
          <span className="shrink-0"><CopyrightMark /></span>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 pb-1 pt-1 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
          <button onClick={() => setDetailsOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Info size={15} className="inline" /> {t("פרטי יצירה")}</button>
          <button onClick={() => { setChatOpen(true); markSeen(); }} className="btn-toy relative bg-mint text-white !py-1.5 !px-3 text-sm"><MessageSquare size={15} className="inline" /> {t("ייעוץ")}
            {unread > 0 && <span className="absolute -top-2 -end-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-pink px-1 text-[10px] font-bold text-white animate-pulse">{unread}</span>}
          </button>
          <button onClick={() => setCodeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Code2 size={15} className="inline" /> {t("הקוד")}</button>
          <button onClick={() => setShareOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Share2 size={15} className="inline" /> {t("שיתוף")}</button>
          <button onClick={() => setLaunchOpen(true)} disabled={!project.code} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm shadow-[0_0_14px_rgba(168,85,247,.6)] disabled:opacity-50"><Globe size={15} className="inline" /> {project.is_published ? t("מפורסם בארקייד ⚡") : t("פרסם לעולם 🌍")}</button>
          </div>
        </div>
      </header>

      {/* Preview */}
      <div className="flex-1 p-2 sm:p-4">
        {project.code ? (
          <div className={fullscreen ? "fixed inset-0 z-[70] flex flex-col bg-background" : "flex flex-col gap-2"}>
            <div className={`flex flex-wrap items-center justify-center gap-2 ${fullscreen ? "p-2" : ""}`}>
              {([["desktop", "🖥", "מחשב"], ["tablet", "📱", "טאבלט"], ["phone", "📲", "טלפון"]] as const).map(([d, ic, lb]) => (
                <button key={d} onClick={() => setDevice(d)}
                  className={`btn-toy !py-1 !px-3 text-xs ${device === d ? "bg-purple text-white" : "bg-cream"}`}>{ic} {t(lb)}</button>
              ))}
              <select value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="rounded-lg border border-border bg-card px-1 py-0.5 text-xs" aria-label="zoom">
                {[0.5, 0.75, 1].map((z) => <option key={z} value={z}>{z * 100}%</option>)}
              </select>
              <button onClick={() => setPicking((p) => !p)} title={t("לחץ על משהו בתצוגה כדי לשנות אותו")}
                className={`btn-toy !py-1 !px-3 text-xs ${picking ? "bg-purple text-white animate-pulse" : "bg-cream"}`}>{picking ? t("✕ ביטול בחירה") : t("🎯 בחר אלמנט")}</button>
              <button onClick={() => setFullscreen((f) => !f)} className="btn-toy bg-sun !py-1 !px-3 text-xs">
                {fullscreen ? t("✕ יציאה ממסך מלא") : t("⛶ מסך מלא")}
              </button>
            </div>
            <div className="flex min-w-0 flex-1 justify-center overflow-hidden">
              <iframe
                ref={iframeRef}
                key={project.updated_at + (picking ? "-pick" : "")}
                title="preview"
                srcDoc={ERROR_HOOK + (picking ? PICK_HOOK : "") + project.code}
                sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock"
                style={{ width: `${100 / zoom}%`, maxWidth: device === "desktop" ? `${100 / zoom}%` : `min(${device === "tablet" ? 768 : 390}px, ${100 / zoom}%)`, flexShrink: 0, transform: `scale(${zoom})`, transformOrigin: "top center", height: zoom !== 1 ? `${(fullscreen ? 90 : 55) / zoom}vh` : undefined }}
                className={`${fullscreen ? "h-full" : "h-[50vh] sm:h-[65vh]"} rounded-2xl border border-border bg-white neon transition-all`}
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
      <div className="border-t-2 border-foreground/80 bg-cream/95 p-2 backdrop-blur sm:sticky sm:bottom-0 sm:p-4">
        <div className="mx-auto max-w-4xl space-y-2">
          {previewErrors.length > 0 && !genMut.isPending && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-sun bg-sun/20 px-3 py-2 text-sm">
              <span className="min-w-0 truncate">{t("🐞 קרביו מצא שגיאה ביצירה")}: <span dir="ltr" className="font-mono text-xs">{previewErrors[0].slice(0, 90)}</span></span>
              <div className="flex gap-2">
                <button onClick={async () => {
                    if (fixes && fixes.remaining <= 0 && !(await cravioConfirm(t("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?")))) return;
                    genMut.mutate({ prompt: "auto-fix", attachments: [], tier: "fast", autoFixErrors: previewErrors.join("\n") });
                  }}
                  className="btn-toy bg-mint text-white !py-1 !px-3 text-xs">
                  {fixes && fixes.remaining <= 0 ? t("🛠️ תקן שגיאה (עולה קרדיט 1)") : `${t("🛠️ תקן אוטומטית (חינם)")} ${fixes ? (fixes.unlimited ? "∞" : `${fixes.remaining}/${fixes.limit}`) : ""}`}
                </button>
                <button onClick={() => setPreviewErrors([])} className="btn-toy bg-cream !py-1 !px-3 text-xs">✕</button>
              </div>
            </div>
          )}
          {queue.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-2 text-sm">
              <div className="mb-1 text-xs font-semibold">{t("⏳ בתור")} ({queue.length})</div>
              {queue.map((q, i) => (
                <div key={q.id} className="flex items-center justify-between gap-2 py-0.5">
                  <span className="min-w-0 truncate">{i + 1}. {q.prompt}</span>
                  <button onClick={() => setQueue((qq) => qq.filter((x) => x.id !== q.id))} className="shrink-0 text-destructive" aria-label="remove">✕</button>
                </div>
              ))}
            </div>
          )}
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
            seed={seed}
            onSubmit={async (prompt, attachments, tier) => {
              if (genMut.isPending) {
                setQueue((q) => [...q, { id: crypto.randomUUID(), prompt, attachments, tier }]);
                toast(t("נוסף לתור ⏳"));
                return;
              }
              await genMut.mutateAsync({ prompt, attachments, tier }).catch(() => {});
            }}
          />
        </div>
      </div>

      {stopMenu && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setStopMenu(false)}>
          <div className="card-toy w-full max-w-sm space-y-2 p-5 text-center" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg">{t("מה לעצור?")}</h3>
            <button onClick={() => stopCurrent(false)} className="btn-toy w-full bg-sun">{t("⏹ רק את הנוכחית")}</button>
            <button onClick={() => stopCurrent(true)} className="btn-toy w-full bg-destructive text-white">{t("🗑 את הנוכחית וכל התור")}</button>
            <button onClick={() => setStopMenu(false)} className="btn-toy w-full bg-cream">{t("ביטול")}</button>
          </div>
        </div>
      )}

      {detailsOpen && (() => {
        const code = project.code || "";
        const versions = Array.isArray((project as unknown as { versions?: Version[] }).versions) ? (project as unknown as { versions: Version[] }).versions : [];
        const hist = Array.isArray(project.prompts_history) ? project.prompts_history : [];
        const p = project as unknown as { created_at?: string; updated_at?: string };
        const rows: [string, string][] = [
          [t("גודל קוד"), `${(new Blob([code]).size / 1024).toFixed(1)} KB`],
          [t("שורות קוד"), String(code ? code.split("\n").length : 0)],
          [t("גרסה נוכחית"), `v${versions.length + (code ? 1 : 0)}`],
          [t("בקשות"), String(hist.length)],
          [t("נוצר"), p.created_at ? new Date(p.created_at).toLocaleString(locale) : "–"],
          [t("עודכן"), p.updated_at ? new Date(p.updated_at).toLocaleString(locale) : "–"],
        ];
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" onClick={() => setDetailsOpen(false)}>
            <div className="card-toy max-h-[90vh] w-full max-w-lg overflow-y-auto p-4 sm:p-6" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl">{t("ℹ️ פרטי יצירה")}</h3>
                <button onClick={() => setDetailsOpen(false)} className="btn-toy bg-cream !py-1 !px-3 text-sm">✕</button>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {rows.map(([k, v]) => (
                  <div key={k} className="rounded-xl border border-border bg-card p-2">
                    <div className="text-[11px] text-muted-foreground">{k}</div>
                    <div className="font-display text-sm">{v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button onClick={() => { navigator.clipboard.writeText(code); toast.success(t("הועתק!")); }} disabled={!code} className="btn-toy bg-cream !py-2 text-sm">{t("📋 העתק קוד מלא")}</button>
                <button onClick={() => { setDetailsOpen(false); setVersionsOpen(true); }} className="btn-toy bg-pink text-white !py-2 text-sm">{t("🕘 גרסאות")}</button>
                <button onClick={() => { setDetailsOpen(false); setPromptsOpen(true); }} className="btn-toy bg-sun !py-2 text-sm">{t("📝 מה כתבתי")}</button>
              </div>
            </div>
          </div>
        );
      })()}

      {chatOpen && <AdvisoryChat projectId={project.id} onClose={() => setChatOpen(false)} initialMessages={Array.isArray(project.advisory_chat) ? (project.advisory_chat as unknown as { role: "user" | "assistant"; content: string }[]) : undefined} />}

      {launchOpen && <PublishLaunchpad project={project} onClose={() => setLaunchOpen(false)} />}

      {shareOpen && (() => {
        const link = publishUrl && project.is_published ? publishUrl : project.share_permission !== "none" ? shareUrl : "";
        return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" onClick={() => setShareOpen(false)}>
          <div className="card-toy relative max-h-[90vh] w-full max-w-[92vw] overflow-y-auto p-4 sm:max-w-lg sm:p-6" onClick={(e) => e.stopPropagation()}>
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
                  <input readOnly value={shareUrl} className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success(t("הועתק!")); }} className="btn-toy bg-mint text-white !py-2 !px-3 text-sm">{t("העתק")}</button>
                </div>
              </div>
            )}
            <button onClick={togglePublish} disabled={!project.code && !project.is_published} className="btn-toy mt-4 w-full bg-purple text-white !py-2 text-sm disabled:opacity-50">{project.is_published ? t("בטל פרסום") : t("🚀 פרסם")}</button>
            {project.is_published && publishUrl && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">{t("קישור פרסום ציבורי")}</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={publishUrl} className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(publishUrl); toast.success(t("הועתק!")); }} className="btn-toy bg-purple text-white !py-2 !px-3 text-sm">{t("העתק")}</button>
                </div>
              </div>
            )}
            {link && (
              <div className="mt-4 flex items-center gap-3">
                <QrCode value={link} size={100} />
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
              <pre className="mt-3 flex-1 overflow-auto rounded-xl border border-border bg-[#1e1e2e] p-3 text-xs text-white" dir="ltr">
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
                  <div key={i} className="rounded-xl border border-border bg-card p-3">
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
                  <div key={v.id} className="flex items-start justify-between gap-2 rounded-xl border border-border bg-card p-3">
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
                        onClick={async () => { if (await cravioConfirm(t("לשחזר לגרסה הזאת? הגרסה הנוכחית תישמר בהיסטוריה."))) restoreMut.mutate(v.id); }}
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

