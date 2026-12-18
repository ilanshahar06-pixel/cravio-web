import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyProject, deleteProject, updateProject, restoreVersion, toggleFavoriteVersion, applyMagicAction, savePrintEdit, postAdvisoryNote, setProjectThumbnail } from "@/lib/projects.functions";
import { TimeMachine } from "@/components/project/TimeMachine";
import { PhoneFrame } from "@/components/PreviewFrame";
import { ProjectRulesModal, useProjectRules } from "@/components/ProjectRulesModal";
import { registerCommand } from "@/lib/quick/commands";
import { MultiScreenCanvas } from "@/components/canvas/MultiScreenCanvas";
import { canvasCopy } from "@/lib/canvas/copy";
import { quickCopy } from "@/lib/quick/copy";
import { readMessageHash } from "@/lib/quick/messages";
import type { ReactNode } from "react";
import { tmCopy } from "@/lib/time-machine/copy";
import { canThumbnail } from "@/lib/time-machine/thumbnail";
import { refreshThumbnail } from "@/lib/time-machine/thumbnail-upload";
import { ProjectCapabilitiesDrawer } from "@/components/project/ProjectCapabilitiesDrawer";
import { HUB_COPY } from "@/lib/capabilities-copy";
import { runSimulation } from "@/lib/simulator/run";
import { auditCreation, simReview } from "@/lib/simulator/audit";
import type { SimReport } from "@/lib/simulator/hook";
import { clearBuildError, isBuildRunning, removeQueuedBuild, retryBuild, startBuild, stopBuild, useBuildJob, type BuildVars } from "@/lib/background-jobs";
import { PromptBar, estimateSeconds, type Attachment } from "@/components/PromptBar";
import { TaskProgressChecklist } from "@/components/TaskProgressChecklist";
import { buildStepKind } from "@/lib/build-steps";
import { readBeatVersions } from "@/lib/beat/spec";
import { AdvisoryChat } from "@/components/AdvisoryChat";
import { useI18n } from "@/lib/i18n";
import { SettingsButton } from "@/components/SettingsModal";
import { CopyrightMark } from "@/components/CopyrightMark";
import { QrCode } from "@/components/QrCode";
import { getMyFixes } from "@/lib/credits.functions";
import { renderPodVoices } from "@/lib/podcast-voices.functions";
import { voiceErrorText, voiceCopy } from "@/lib/podcast/voice-copy";
import { Info, MessageSquare, Share2, Code2, Globe, Smartphone, Pencil } from "lucide-react";
import { cravioConfirm } from "@/components/ConfirmHost";
import { PublishLaunchpad } from "@/components/PublishLaunchpad";
import { NativeExportDialog } from "@/components/native/NativeExportDialog";
import { ToolsDialog } from "@/components/tools/ToolsDialog";
import { TOOLS_COPY } from "@/lib/tools/copy";
import { saveProjectCode } from "@/lib/code-edit.functions";
import { getMyCredits } from "@/lib/credits.functions";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { GROWTH_COPY } from "@/lib/growth-copy";
import { browserCreationStorage, takeCreationHandoff } from "@/lib/creation-handoff";
import { cleanCanvas, detectStudio, isStudioId, loadLocalStudio, saveLocalStudio, takeSeed, STUDIO_LABELS, type Canvas, type Lang as StudioLang, type StudioId } from "@/lib/studios";
import { studioCopy, fill as fillCopy } from "@/components/studio/studio-copy";
import { StudioBadge } from "@/components/studio/StudioBadge";
import { CanvasSize } from "@/components/studio/CanvasSize";
import { VideoTimeline } from "@/components/studio/VideoTimeline";
import { SlidesFilmstrip } from "@/components/studio/SlidesFilmstrip";
import { PreviewFloatingControls, PreviewTouchShield } from "@/components/PreviewFloatingControls";
import { CanvasDock } from "@/components/CanvasDock";
import { CanvasAnnotationLayer } from "@/components/CanvasAnnotationLayer";
import { PinpointPopover } from "@/components/PinpointPopover";
import { PICK_HOOK, pinpointInstruction, readPick, type PickedElement } from "@/lib/pinpoint";
import { SNAPSHOT_HOOK, snapshotPreview } from "@/lib/preview-snapshot";
import { renderAnnotatedImage } from "@/lib/annotation-image";
import { magicCopy, magicState, type MagicKind } from "@/lib/magic-actions";
import { stripCreditsTag } from "@/lib/credit-plans";
import { anchorOf, describeAnnotations, type Annotation, type AnnotationTool } from "@/lib/annotations";
import { PROBE_HOOK, probePreview } from "@/lib/preview-probe";
import { printCopy, type PrintLang } from "@/lib/print3d/player";
import { PRINT_DATA_ID, PRINT_MATERIALS, type PrintMaterial } from "@/lib/print3d/spec";
import {
  isTypingTarget,
  loadPreviewTheme,
  loadShortcuts,
  previewControlsFor,
  savePreviewTheme,
  saveShortcuts,
  shortcutFor,
  themeHook,
  type PreviewDevice,
  type PreviewTheme,
} from "@/lib/preview-controls";

/** Tells creations they are previewed in the builder (a Cravio Beat player then shows its refine tools). */
const BUILDER_FLAG = `<script>window.__CRAVIO_BUILDER=true</script>`;
const ERROR_HOOK = `<script>(function(){var IGN=/^(script error\\.?|resizeobserver|.*(play\\(\\)|autoplay|notallowederror|audiocontext|aborterror|failed to fetch|networkerror|load failed|tailwind).*)$/i;function s(m){m=String(m||"");if(!m||IGN.test(m.trim()))return;try{parent.postMessage({__cravioError:m.slice(0,300)},"*")}catch(e){}}window.addEventListener("error",function(e){if(!e.message||!e.lineno||e.target&&e.target!==window)return;s(e.message+" @"+e.lineno)});window.addEventListener("unhandledrejection",function(e){var r=e.reason;if(!r||!(r instanceof Error))return;s("Promise: "+r.message)});})();</script>`;

/**
 * A build the server is still finishing (started before the page was closed or reloaded).
 * After a few minutes a "running" status is treated as stale.
 */
function serverStillBuilding(p: { gen_status?: string | null; gen_started_at?: string | null } | null | undefined) {
  if (p?.gen_status !== "running" || !p.gen_started_at) return false;
  return Date.now() - Date.parse(p.gen_started_at) < 4 * 60_000;
}
type Version = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };

export const Route = createFileRoute("/_authenticated/build/$projectId")({
  head: () => ({ meta: [{ title: "בילדר · Cravio" }] }),
  component: BuilderPage,
});

function BuilderPage() {
  const { t, locale, lang, dir } = useI18n();
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const getFn = useServerFn(getMyProject);
  const updateFn = useServerFn(updateProject);
  const restoreFn = useServerFn(restoreVersion);
  const favFn = useServerFn(toggleFavoriteVersion);
  const magicFn = useServerFn(applyMagicAction);
  const printSaveFn = useServerFn(savePrintEdit);
  const printSaveRef = useRef<(v: { text: string; material: string }) => void>(() => {});
  const podVoicesFn = useServerFn(renderPodVoices);
  const podVoicesRef = useRef<() => void>(() => {});

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getFn({ data: { id: projectId } }),
    // While the server finishes a build started before the page was closed, check back every few seconds.
    refetchInterval: (q) => (serverStillBuilding(q.state.data) && !isBuildRunning(projectId) ? 3000 : false),
  });

  const [chatOpen, setChatOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [nativeOpen, setNativeOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [codeDraft, setCodeDraft] = useState<string | null>(null);
  const creditsFn = useServerFn(getMyCredits);
  const { data: myCredits } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn() });
  const saveCodeFn = useServerFn(saveProjectCode);
  const saveCode = useMutation({
    mutationFn: (code: string) => saveCodeFn({ data: { id: projectId, code } }),
    onSuccess: () => { toast.success(GROWTH_COPY[lang].codeSaved); setCodeDraft(null); void qc.invalidateQueries({ queryKey: ["project", projectId] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const [codeTab, setCodeTab] = useState<"html" | "css" | "js">("html");
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>("auto");
  const [shortcuts, setShortcuts] = useState(true);
  // Touch screens: the preview takes touches only after a tap, so swipes scroll the page.
  const [touchScreen, setTouchScreen] = useState(false);
  const [touchLive, setTouchLive] = useState(false);
  const previewBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setPreviewTheme(loadPreviewTheme());
    setShortcuts(loadShortcuts());
    const mq = window.matchMedia("(pointer: coarse)");
    const update = () => setTouchScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    if (!touchLive) return;
    // A touch anywhere outside the preview gives scrolling back to the page.
    const onTouch = (e: TouchEvent) => {
      if (!previewBoxRef.current?.contains(e.target as Node)) setTouchLive(false);
    };
    document.addEventListener("touchstart", onTouch, { passive: true });
    return () => document.removeEventListener("touchstart", onTouch);
  }, [touchLive]);
  const [fullscreen, setFullscreen] = useState(false);
  const [stopMenu, setStopMenu] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  // Visual feedback: the tool in use and the marks made on the preview.
  const [tool, setTool] = useState<AnnotationTool | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [sendingMarks, setSendingMarks] = useState(false);
  const [seed, setSeed] = useState<{ text: string; n: number; engine?: StudioId; attachments?: Attachment[]; submit?: boolean } | undefined>();
  // The element picked in inspect mode, edited in the pinpoint popover while the preview is paused.
  const [pinned, setPinned] = useState<PickedElement | null>(null);
  // The studio the creation lives in: saved on the creation, else kept on this device, else guessed from its code.
  const [localStudio, setLocalStudio] = useState<{ studio: StudioId; canvas: Canvas | null } | null>(null);
  useEffect(() => { setLocalStudio(loadLocalStudio(projectId)); }, [projectId]);
  const fixesFn = useServerFn(getMyFixes);
  const { data: fixes } = useQuery({ queryKey: ["fixes"], queryFn: () => fixesFn() });
  const tRef = useRef(t);
  tRef.current = t;
  const pinnedRef = useRef(pinned);
  pinnedRef.current = pinned;
  const closePinRef = useRef(() => {});
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const refineRef = useRef<(prompt: string) => void>(() => {});
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const d = e.data as { __cravioError?: string };
      const pk = (e.data as { __cravioPick?: string })?.__cravioPick;
      const refine = (e.data as { __cravioRefine?: unknown })?.__cravioRefine;
      if (typeof refine === "string" && refine.trim()) {
        // A refine pill or prompt inside a Cravio Beat player. The text only fills the
        // prompt bar: the preview runs creation code, which must never start a paid
        // build by itself, so the user always presses send.
        refineRef.current(refine.trim().slice(0, 1000));
        return;
      }
      if ((e.data as { __cravioPodVoices?: unknown })?.__cravioPodVoices) {
        // Cravio Pod asks for studio voices: the server reads the episode itself, so nothing
        // from the preview reaches the voice provider but the stored script.
        podVoicesRef.current();
        return;
      }
      const ps = (e.data as { __cravioPrintSave?: { text?: unknown; material?: unknown } })?.__cravioPrintSave;
      if (ps && typeof ps === "object") {
        // Cravio 3D Print: the viewer's text and material are saved on the creation, with no build.
        printSaveRef.current({ text: String(ps.text ?? "").slice(0, 200), material: String(ps.material ?? "") });
        return;
      }
      if (typeof pk === "string") {
        // The preview is paused on the element; the popover asks what to change in it.
        const pick = readPick(e.data);
        if (pick) setPinned(pick);
        else {
          setPicking(false);
          setSeed((p) => ({ text: `${tRef.current("באלמנט שנבחר")} (${pk}): `, n: (p?.n ?? 0) + 1 }));
        }
        return;
      }
      if ((e.data as { __cravioPickEsc?: unknown })?.__cravioPickEsc) {
        // Escape pressed inside the preview: close the popover first, then stop inspecting.
        if (pinnedRef.current) closePinRef.current();
        else setPicking(false);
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
  const autoStartRef = useRef<string | null>(null);

  // Builds run in the background job store, so they go on when the person leaves this screen.
  const job = useBuildJob(projectId);
  const building = !!job.running;
  // AI test player: plays the creation after each finished build and posts a review to Advisory.
  const [hubOpen, setHubOpen] = useState(false);
  const [sim, setSim] = useState<SimReport | null>(null);
  const [simRunning, setSimRunning] = useState(false);
  const noteFn = useServerFn(postAdvisoryNote);
  const simulatedCode = useRef<string | null>(null);
  const wasBuilding = useRef(false);
  async function playtest(code: string, post: boolean) {
    if (!code || simRunning) return;
    simulatedCode.current = code;
    setSimRunning(true);
    try {
      const report = await runSimulation(code);
      setSim(report);
      if (report && post) {
        const review = simReview(report, auditCreation(code, report), lang);
        await noteFn({ data: { projectId, content: review } }).catch(() => null);
        void qc.invalidateQueries({ queryKey: ["project", projectId] });
      }
    } finally {
      setSimRunning(false);
    }
  }
  // Auto-thumbnail: a fresh picture of the creation for its cards whenever a build finishes.
  const thumbFn = useServerFn(setProjectThumbnail);
  const thumbCode = useRef<string | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  // Project rules, the desktop phone frame's orientation, and the command palette's builder actions.
  const [rulesOpen, setRulesOpen] = useState(false);
  const projectRules = useProjectRules(projectId);
  const [landscape, setLandscape] = useState(false);
  useEffect(() => {
    if (readMessageHash(window.location.hash) !== null) setChatOpen(true);
  }, []);
  useEffect(() => {
    const code = project?.code ?? "";
    if (wasBuilding.current && !building && code && code !== simulatedCode.current && studio === "apps") void playtest(code, true);
    if (wasBuilding.current && !building && canThumbnail(code) && code !== thumbCode.current && project?.owner_id) {
      thumbCode.current = code;
      void refreshThumbnail(code, project.owner_id, projectId, (url) => thumbFn({ data: { projectId, url } })).then((url) => {
        if (url) void qc.invalidateQueries({ queryKey: ["projects"] });
      });
    }
    wasBuilding.current = building;
  }, [building, project?.code]); // eslint-disable-line react-hooks/exhaustive-deps
  const serverBuilding = !building && serverStillBuilding(project);
  const creationIsSong = useMemo(() => !!readBeatVersions(project?.code ?? ""), [project?.code]);
  const stored = project as { studio?: unknown; canvas?: unknown } | undefined;
  const studio: StudioId = isStudioId(stored?.studio) ? stored.studio : localStudio?.studio ?? (creationIsSong ? "music" : detectStudio(project?.code));
  const canvas: Canvas | null = cleanCanvas(stored?.canvas) ?? localStudio?.canvas ?? null;
  const sCopy = studioCopy(lang);
  const studioLang = lang as StudioLang;
  // A fixed canvas shapes the preview. Music players and podcast studios are full pages (the
  // podcast's canvas sets its audiogram's shape instead), so they stay full width. So does the
  // Cravio 3D Print studio, whose viewer and tools fill the page.
  const isPrintStudio = !!project?.code?.includes(PRINT_DATA_ID);
  const previewCanvas = studio !== "music" && studio !== "podcast" && !isPrintStudio ? canvas : null;
  const controls = previewControlsFor(studio, !!previewCanvas);
  const effectiveDevice: PreviewDevice = controls.devices ? device : "desktop";
  const phoneFrame = effectiveDevice === "phone" && !touchScreen && !previewCanvas;
  const [screenView, setScreenView] = useState<"single" | "canvas">("single");
  const canvasView = screenView === "canvas" && controls.inspect && !!project?.code;
  const cmdRef = useRef({ project, controls });
  cmdRef.current = { project, controls };
  useEffect(() => {
    const qc2 = quickCopy(lang).palette;
    const offs = [
      registerCommand("phone-frame", () => {
        if (!cmdRef.current.controls.devices) return;
        setDevice((d) => (d === "phone" ? "desktop" : "phone"));
      }),
      registerCommand("export-code", () => {
        const p = cmdRef.current.project;
        if (!p?.code) return;
        const url = URL.createObjectURL(new Blob([p.code], { type: "text/html" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(p.name || "cravio").replace(/[\\/:*?"<>|]+/g, "-").slice(0, 60)}.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast.success(qc2.exported);
      }),
      registerCommand("capabilities", () => setHubOpen(true)),
      registerCommand("rules", () => setRulesOpen(true)),
      registerCommand("time-machine", () => setTimeOpen(true)),
      registerCommand("canvas", () => {
        if (!cmdRef.current.controls.inspect || !cmdRef.current.project?.code) return;
        setScreenView((v) => (v === "canvas" ? "single" : "canvas"));
      }),
    ];
    return () => offs.forEach((off) => off());
  }, [lang]);
  const pickingNow = picking && controls.inspect;
  // Closing the popover lets the paused preview run again.
  closePinRef.current = () => {
    setPinned(null);
    iframeRef.current?.contentWindow?.postMessage({ __cravioCmd: { type: "resume" } }, "*");
  };
  useEffect(() => {
    if (!pickingNow) setPinned(null);
  }, [pickingNow]);
  function submitPin(request: string) {
    const pick = pinnedRef.current;
    if (!pick) return;
    setPinned(null);
    setPicking(false);
    setSeed((p) => ({ text: pinpointInstruction(pick, request, lang), n: (p?.n ?? 0) + 1, submit: true }));
  }
  const toolNow = controls.annotate ? tool : null;
  // Inspecting and marking take turns: starting one stops the other.
  const togglePick = () => {
    setTool(null);
    setPicking((p) => !p);
  };
  const chooseTool = (next: AnnotationTool | null) => {
    if (next) setPicking(false);
    setTool(next);
  };

  // Builder keyboard shortcuts (F fullscreen, I inspect, 1/2 device, T/D/S marking tools), when turned on.
  const shortcutState = useRef({ shortcuts, controls, fullscreen, picking: pickingNow, tool: toolNow });
  shortcutState.current = { shortcuts, controls, fullscreen, picking: pickingNow, tool: toolNow };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const st = shortcutState.current;
      if (e.defaultPrevented) return;
      const action = shortcutFor(e, { typing: isTypingTarget(e.target), devices: st.controls.devices, inspect: st.controls.inspect, fullscreen: st.fullscreen, picking: st.picking, annotate: st.controls.annotate, tool: !!st.tool });
      if (!action) return;
      if (action === "exit") {
        // One Escape leaves one thing: a tool or inspecting first, then fullscreen.
        if (pinnedRef.current) {
          e.stopImmediatePropagation();
          closePinRef.current();
        } else if (st.tool || st.picking) {
          e.stopImmediatePropagation();
          setTool(null);
          setPicking(false);
        }
        return; // Otherwise Escape leaves fullscreen through its own listener.
      }
      // Escape always works; the letter and number keys only when shortcuts are on.
      if (!st.shortcuts) return;
      e.preventDefault();
      if (action === "fullscreen") setFullscreen((f) => !f);
      else if (action === "inspect") {
        setTool(null);
        setPicking((p) => !p);
      } else if (action === "text" || action === "draw" || action === "shape") {
        setPicking(false);
        setTool((cur) => (cur === action ? null : action));
      } else setDevice(action);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function start(v: BuildVars) {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }
    genStarted.current = true;
    // A studio creation builds with its studio's engine unless another engine was picked.
    const engine = (!v.engine || v.engine === "auto") && studio !== "apps" ? studio : v.engine;
    const vars: BuildVars = { ...v, engine, lang, ...(previewCanvas ? { canvas: previewCanvas } : {}) };
    if (startBuild(projectId, vars) === "queued") toast(t("נוסף לתור ⏳"));
  }
  refineRef.current = (prompt) => {
    setSeed((p) => ({ text: prompt, n: (p?.n ?? 0) + 1 }));
  };

  // A finished build clears the old preview errors.
  useEffect(() => {
    if (job.finished > 0) {
      setPreviewErrors([]);
      setAnnotations([]);
    }
  }, [job.finished]);

  // Marks become a request in the prompt bar, naming the element under each one when the preview says.
  async function sendMarks() {
    if (annotations.length === 0 || sendingMarks) return;
    setSendingMarks(true);
    try {
      const frame = iframeRef.current;
      const win = frame?.contentWindow;
      const [elements, base] = await Promise.all([probePreview(win, annotations.map(anchorOf)), snapshotPreview(win)]);
      // A picture of the preview with the marks drawn on it goes along with the request.
      const rect = frame?.getBoundingClientRect();
      const image = await renderAnnotatedImage({ base, annotations, width: rect?.width || 1280, height: rect?.height || 720, dir }).catch(() => null);
      const text = describeAnnotations(annotations, elements, lang, { image: !!image });
      const attachments: Attachment[] = image ? [{ name: "cravio-visual-feedback.jpg", mime: "image/jpeg", dataUrl: image }] : [];
      setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, attachments }));
      setAnnotations([]);
      setTool(null);
    } finally {
      setSendingMarks(false);
    }
  }

  useEffect(() => {
    if (!project || project.code || building || serverBuilding || autoStartRef.current === projectId) return;
    autoStartRef.current = projectId;
    const draft = takeCreationHandoff(projectId, browserCreationStorage());
    if (draft) start(draft);
    else {
      // A creation started from a template opens with its name in the prompt bar.
      const text = takeSeed(projectId);
      if (text) setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, projectId, building, serverBuilding]);

  function cancelGen() {
    if (job.queue.length > 0) { setStopMenu(true); return; }
    stopCurrent();
  }
  function stopCurrent(clearQueue = false) {
    setStopMenu(false);
    stopBuild(projectId, clearQueue);
    toast(t("היצירה בוטלה"));
  }

  const restoreMut = useMutation({
    mutationFn: (versionId: string) => restoreFn({ data: { projectId, versionId } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["project", projectId] }); toast.success(t("שוחזר! ✨")); },
    onError: (e) => toast.error(e instanceof Error ? e.message : t("שגיאה")),
  });
  // Magic actions change the creation's code at once, with no build, and keep the old code as a version.
  const magicNow = useMemo(() => magicState(project?.code), [project?.code]);
  const magicMut = useMutation({
    mutationFn: (kind: MagicKind) => magicFn({ data: { projectId, kind } }),
    onSuccess: ({ state }, kind) => {
      qc.invalidateQueries({ queryKey: ["project", projectId] });
      const mc = magicCopy(lang);
      if (kind === "palette") toast.success(`🎨 ${state.palette ? mc.palettes[state.palette] : mc.original}`);
      else toast.success(`${kind === "sfx" ? mc.sfx : mc.confetti} · ${state[kind] ? mc.on : mc.off}`);
    },
    onError: () => toast.error(magicCopy(lang).failed),
  });
  printSaveRef.current = ({ text, material }) => {
    const mat = (PRINT_MATERIALS as readonly string[]).includes(material) ? (material as PrintMaterial) : "purple";
    const pc = printCopy(lang as PrintLang);
    printSaveFn({ data: { projectId, text, material: mat } })
      .then(() => {
        qc.invalidateQueries({ queryKey: ["project", projectId] });
        toast.success(pc.saved);
      })
      .catch(() => {
        iframeRef.current?.contentWindow?.postMessage({ __cravioPrintSaved: false }, "*");
        toast.error(pc.saveFailed);
      });
  };
  const podVoicesBusy = useRef(false);
  podVoicesRef.current = () => {
    if (podVoicesBusy.current) return;
    podVoicesBusy.current = true;
    const vc = voiceCopy(lang);
    const tid = toast.loading(vc.rendering);
    podVoicesFn({ data: { projectId } })
      .then(() => {
        qc.invalidateQueries({ queryKey: ["project", projectId] });
        toast.success(vc.done, { id: tid });
      })
      .catch((err: unknown) => {
        const text = voiceErrorText(lang, err instanceof Error ? err.message : undefined);
        iframeRef.current?.contentWindow?.postMessage({ __cravioPodVoicesDone: { error: text } }, "*");
        toast.error(text, { id: tid });
      })
      .finally(() => {
        podVoicesBusy.current = false;
      });
  };
  const favMut = useMutation({
    mutationFn: (versionId: string) => favFn({ data: { projectId, versionId } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
  });

  type UpdatePatch = { id: string; name?: string; share_permission?: "view" | "edit" | "none"; is_published?: boolean };
  const updateMut = useMutation({
    mutationFn: (patch: UpdatePatch) => updateFn({ data: patch }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", projectId] }),
  });

  function convertTo(to: StudioId) {
    const next = { studio: to, canvas };
    saveLocalStudio(projectId, next);
    setLocalStudio(next);
    updateFn({ data: { id: projectId, studio: to } })
      .then(() => qc.invalidateQueries({ queryKey: ["project", projectId] }))
      .catch(() => {});
    // Converting rebuilds the creation, so the person reviews the request and sends it.
    const text = project?.code ? fillCopy(sCopy.convertPrompt, { type: STUDIO_LABELS[to][studioLang] }) : "";
    setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, engine: to }));
  }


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

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${encodeURIComponent(project.share_id)}` : "";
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
          <StudioBadge studio={studio} canvas={previewCanvas} lang={studioLang} dir={dir} copy={sCopy} onConvert={convertTo} />
          <SettingsButton project={{ name: project.name, code: project.code }} />
          <span className="shrink-0"><CopyrightMark /></span>
        </div>
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 pb-1 pt-1 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
          {controls.inspect && project.code && (
            <div role="group" className="flex shrink-0 items-center rounded-full border border-purple-400/50 bg-card p-0.5 text-xs font-semibold shadow-[0_0_12px_rgba(168,85,247,.3)]">
              {(["single", "canvas"] as const).map((m) => (
                <button key={m} onClick={() => setScreenView(m)} aria-pressed={screenView === m}
                  className={`whitespace-nowrap rounded-full px-3 py-1 transition ${screenView === m ? "bg-gradient-to-r from-purple-500 to-cyan-400 text-white shadow-[0_0_12px_rgba(168,85,247,.6)]" : "text-muted-foreground hover:text-foreground"}`}>
                  {m === "single" ? canvasCopy(lang).single : canvasCopy(lang).multi}
                </button>
              ))}
            </div>
          )}
          <button onClick={() => setDetailsOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Info size={15} className="inline" /> {t("פרטי יצירה")}</button>
          <button onClick={() => { setChatOpen(true); markSeen(); }} className="btn-toy relative bg-mint text-white !py-1.5 !px-3 text-sm"><MessageSquare size={15} className="inline" /> {t("ייעוץ")}
            {unread > 0 && <span className="absolute -top-2 -end-2 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-pink px-1 text-[10px] font-bold text-white animate-pulse">{unread}</span>}
          </button>
          <button onClick={() => setCodeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Code2 size={15} className="inline" /> {t("הקוד")}</button>
          <button onClick={() => setShareOpen(true)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Share2 size={15} className="inline" /> {t("שיתוף")}</button>
          <button onClick={() => setTimeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{tmCopy(lang).open}</button>
          <button onClick={() => setRulesOpen(true)} className={`btn-toy !py-1.5 !px-3 text-sm ${projectRules.rules ? "bg-purple text-white shadow-[0_0_12px_rgba(168,85,247,.55)]" : "bg-cream"}`} title={projectRules.rules ? quickCopy(lang).rules.active : quickCopy(lang).rules.title}>📜 {quickCopy(lang).rules.button}</button>
          <button onClick={() => setHubOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✨ {HUB_COPY[lang].title}</button>
          <button onClick={() => setToolsOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">🧰 {TOOLS_COPY[lang].tools}</button>
          <button onClick={() => setNativeOpen(true)} disabled={!project.code} className="btn-toy bg-cream !py-1.5 !px-3 text-sm"><Smartphone size={15} className="inline" /> {GROWTH_COPY[lang].appButton} 📲</button>
          <button onClick={() => setLaunchOpen(true)} disabled={!project.code} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm shadow-[0_0_14px_rgba(168,85,247,.6)] disabled:opacity-50"><Globe size={15} className="inline" /> {project.is_published ? t("מפורסם בארקייד ⚡") : t("פרסם לעולם 🌍")}</button>
          </div>
        </div>
      </header>

      {/* Preview */}
      <div className="flex-1 p-2 sm:p-4">
        {project.code && canvasView ? (
          <MultiScreenCanvas
            lang={lang}
            dir={dir}
            projectId={project.id}
            code={project.code}
            version={project.updated_at}
            height="calc(100dvh - 9rem)"
            onSeed={(text, submit) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit }))}
            onLinked={() => void qc.invalidateQueries({ queryKey: ["project", projectId] })}
          />
        ) : project.code ? (
          <div className={fullscreen ? "fixed inset-0 z-[70] flex flex-col bg-background" : "flex flex-col gap-2"}>
            {(controls.devices || previewCanvas || pickingNow) && (
              <div className={fullscreen ? "absolute inset-x-0 top-3 z-20 flex justify-center px-3" : "flex justify-center"}>
                <PreviewFloatingControls
                  lang={lang}
                  dir={dir}
                  showDevices={controls.devices}
                  device={effectiveDevice}
                  onDevice={setDevice}
                  picking={pickingNow}
                  onTogglePick={togglePick}
                  shortcuts={shortcuts}
                  extra={previewCanvas ? <>📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></> : undefined}
                />
              </div>
            )}
            <div ref={previewBoxRef} className={`relative flex min-w-0 flex-1 justify-center overflow-hidden ${fullscreen ? "pt-14" : ""}`}>
              {/* The frame keeps the preview's size; the touch shield, marks and dock sit on it. */}
              <MaybePhone on={phoneFrame} lang={lang} landscape={landscape} onRotate={() => setLandscape((l) => !l)} maxHeight={fullscreen ? "calc(100dvh - 5rem)" : "70vh"}>
              <div
                className={`relative ${phoneFrame ? "h-full w-full" : previewCanvas ? "" : fullscreen ? "h-full" : "h-[50vh] sm:h-[65vh]"} transition-all`}
                style={phoneFrame ? undefined : previewCanvas ? {
                  // Exactly the canvas shape, as large as fits the screen.
                  aspectRatio: `${previewCanvas.w} / ${previewCanvas.h}`,
                  height: `min(${fullscreen ? "calc(100dvh - 5rem)" : "65vh"}, calc((100vw - 2rem) * ${(previewCanvas.h / previewCanvas.w).toFixed(4)}))`,
                  width: "auto",
                  flexShrink: 0,
                } : {
                  width: "100%",
                  maxWidth: effectiveDevice === "phone" ? "390px" : "100%",
                  flexShrink: 0,
                }}
              >
                {touchScreen && !touchLive && !fullscreen && !pickingNow && !toolNow && (
                  <PreviewTouchShield lang={lang} onActivate={() => setTouchLive(true)} />
                )}
                <iframe
                  ref={iframeRef}
                  key={project.updated_at + (pickingNow ? "-pick" : "") + previewTheme}
                  title="preview"
                  srcDoc={BUILDER_FLAG + ERROR_HOOK + themeHook(previewTheme) + (pickingNow ? PICK_HOOK : "") + (controls.annotate ? PROBE_HOOK + SNAPSHOT_HOOK : "") + project.code}
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads"
                  style={{ colorScheme: previewTheme === "auto" ? undefined : previewTheme }}
                  className={`block h-full w-full ${phoneFrame ? "" : "rounded-2xl border border-border neon"} ${previewTheme === "dark" ? "bg-[#0b0814]" : "bg-white"}`}
                />
                {controls.annotate && (
                  <CanvasAnnotationLayer
                    lang={lang}
                    dir={dir}
                    tool={toolNow}
                    annotations={annotations}
                    onChange={setAnnotations}
                    onClose={() => setTool(null)}
                    onSend={sendMarks}
                    sending={sendingMarks}
                  />
                )}
                {pinned && pickingNow && (
                  <PinpointPopover lang={lang} dir={dir} pick={pinned} onClose={() => closePinRef.current()} onSubmit={submitPin} />
                )}
                <CanvasDock
                  lang={lang}
                  dir={dir}
                  showInspect={controls.inspect}
                  picking={pickingNow}
                  onTogglePick={togglePick}
                  showAnnotate={controls.annotate}
                  tool={toolNow}
                  onTool={chooseTool}
                  fullscreen={fullscreen}
                  onToggleFullscreen={() => setFullscreen((f) => !f)}
                  theme={previewTheme}
                  onTheme={(th) => { setPreviewTheme(th); savePreviewTheme(th); }}
                  shortcuts={shortcuts}
                  onShortcuts={(on) => { setShortcuts(on); saveShortcuts(on); }}
                  magic={controls.magic ? { state: magicNow, busy: magicMut.isPending, onAction: (kind) => magicMut.mutate(kind) } : undefined}
                />
              </div>
              </MaybePhone>
            </div>
            {!fullscreen && studio === "video" && (
              <div className="mx-auto w-full max-w-4xl">
                <VideoTimeline iframeRef={iframeRef} resetOn={project.updated_at} copy={sCopy} onSeed={(text) => refineRef.current(text)} />
              </div>
            )}
            {!fullscreen && studio === "slides" && (
              <div className="mx-auto w-full max-w-4xl">
                <SlidesFilmstrip iframeRef={iframeRef} resetOn={project.updated_at} copy={sCopy} dir={dir} onSeed={(text) => refineRef.current(text)} />
              </div>
            )}
          </div>
        ) : (
          <div className="card-toy flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
            <div className="text-6xl animate-floaty">{studio === "apps" ? "🎨" : STUDIO_LABELS[studio].emoji}</div>
            <h2 className="mt-4 text-2xl font-display">{sCopy.empty[studio].title}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{sCopy.empty[studio].body}</p>
            {previewCanvas && <p className="mt-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></p>}
          </div>
        )}
      </div>

      {/* Prompt bar */}
      <div className="border-t-2 border-foreground/80 bg-cream/95 p-2 backdrop-blur sm:sticky sm:bottom-0 sm:p-4">
        <div className="mx-auto max-w-4xl space-y-2">
          {previewErrors.length > 0 && !building && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-sun bg-sun/20 px-3 py-2 text-sm">
              <span className="min-w-0 truncate">{t("🐞 קרביו מצא שגיאה ביצירה")}: <span dir="ltr" className="font-mono text-xs">{previewErrors[0].slice(0, 90)}</span></span>
              <div className="flex gap-2">
                <button onClick={async () => {
                    if (fixes && fixes.remaining <= 0 && !(await cravioConfirm(t("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?")))) return;
                    start({ prompt: "auto-fix", attachments: [], tier: "fast", autoFixErrors: previewErrors.join("\n") });
                  }}
                  className="btn-toy bg-mint text-white !py-1 !px-3 text-xs">
                  {fixes && fixes.remaining <= 0 ? t("🛠️ תקן שגיאה (עולה קרדיט 1)") : `${t("🛠️ תקן אוטומטית (חינם)")} ${fixes ? (fixes.unlimited ? "∞" : `${fixes.remaining}/${fixes.limit}`) : ""}`}
                </button>
                <button onClick={() => setPreviewErrors([])} className="btn-toy bg-cream !py-1 !px-3 text-xs">✕</button>
              </div>
            </div>
          )}
          {job.queue.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-2 text-sm">
              <div className="mb-1 text-xs font-semibold">{t("⏳ בתור")} ({job.queue.length})</div>
              {job.queue.map((q, i) => (
                <div key={q.id} className="flex items-center justify-between gap-2 py-0.5">
                  <span className="min-w-0 truncate">{i + 1}. {q.prompt}</span>
                  <button onClick={() => removeQueuedBuild(projectId, q.id)} className="shrink-0 text-destructive" aria-label="remove">✕</button>
                </div>
              ))}
            </div>
          )}
          {job.error && !building && (
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-destructive/60 bg-destructive/10 px-3 py-2 text-sm">
              <span>{t("⚠️ נכשל:")} {stripCreditsTag(job.error.message).slice(0, 140) || t("שגיאה")}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => retryBuild(projectId)}
                  className="btn-toy bg-mint text-white !py-1 !px-3 text-xs"
                >{t("🔁 נסה שוב")}</button>
                <button onClick={() => clearBuildError(projectId)} className="btn-toy bg-cream !py-1 !px-3 text-xs">{t("סגור")}</button>
              </div>
            </div>
          )}
          {/* Step-by-step progress while Cravio builds (here or, after a reload, on the server). */}
          <TaskProgressChecklist
            running={building || serverBuilding}
            kind={buildStepKind(job.running, creationIsSong)}
            startedAt={building ? job.startedAt : project.gen_started_at ? Date.parse(project.gen_started_at) : null}
            expectedSeconds={job.running ? estimateSeconds(job.running.prompt, job.running.tier, job.running.attachments.length) : 45}
            failed={!!job.error}
          />
          <PromptBar
            planMode
            loading={building || serverBuilding}
            onCancel={serverBuilding ? undefined : cancelGen}
            seed={seed}
            onSubmit={(prompt, attachments, tier, engine) => {
              if (serverBuilding) {
                toast(t("קרביו עדיין מסיים את היצירה, רגע…"));
                return;
              }
              start({ prompt, attachments, tier, engine });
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
              </div>
            </div>
          </div>
        );
      })()}

      {chatOpen && (
        <AdvisoryChat
          projectId={project.id}
          onClose={() => setChatOpen(false)}
          initialMessages={Array.isArray(project.advisory_chat) ? (project.advisory_chat as unknown as { role: "user" | "assistant"; content: string }[]) : undefined}
          onQuote={(text) => {
            setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 }));
            if (window.innerWidth < 768) setChatOpen(false);
            toast(quickCopy(lang).msg.quoted, { duration: 1400 });
          }}
          onEditPrompt={(text) => {
            setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 }));
            if (window.innerWidth < 768) setChatOpen(false);
          }}
          onRetryPrompt={(text) => {
            if (building || serverBuilding) return;
            setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true }));
          }}
        />
      )}
      <ProjectRulesModal
        projectId={projectId}
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        rules={projectRules.rules}
        onSaved={projectRules.setRules}
      />

      {launchOpen && <PublishLaunchpad project={project} onClose={() => setLaunchOpen(false)} />}
      {hubOpen && (
        <ProjectCapabilitiesDrawer
          project={{ id: project.id, owner_id: project.owner_id, name: project.name, code: project.code ?? "", is_published: !!project.is_published, publish_slug: project.publish_slug ?? null, updated_at: project.updated_at, versions: (project as { versions?: unknown }).versions, prompts_history: (project as { prompts_history?: unknown }).prompts_history }}
          sim={sim}
          simRunning={simRunning}
          onClose={() => setHubOpen(false)}
          onRunAudit={() => void playtest(project.code ?? "", false)}
          onFix={async (prompt) => {
            if (fixes && fixes.remaining <= 0 && !(await cravioConfirm(t("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?")))) return;
            setHubOpen(false);
            start({ prompt: "auto-fix", attachments: [], tier: "fast", autoFixErrors: prompt.slice(0, 3900) });
          }}
          onAsk={(text) => { setHubOpen(false); setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 })); }}
          onNativeExport={() => setNativeOpen(true)}
          onPublish={() => setLaunchOpen(true)}
        />
      )}
      {toolsOpen && (
        <ToolsDialog
          project={{ id: project.id, name: project.name, code: project.code ?? "", is_published: !!project.is_published, publish_slug: project.publish_slug ?? null }}
          onClose={() => setToolsOpen(false)}
          onWire={(text) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true }))}
        />
      )}
      {nativeOpen && (
        <NativeExportDialog
          project={{ id: project.id, name: project.name, code: project.code ?? "", tagline: (project as { tagline?: string }).tagline, category: (project as { category?: string }).category, is_published: !!project.is_published, publish_slug: project.publish_slug ?? null }}
          onClose={() => setNativeOpen(false)}
        />
      )}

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
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => { setCodeOpen(false); setCodeDraft(null); }}>
            <div className="card-toy flex max-h-[85vh] w-full max-w-3xl flex-col p-4" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-display">{"</>"} {t("הקוד של היצירה")}</h3>
                <div className="flex gap-2">
                  {codeDraft === null && (
                    <button
                      onClick={() => { if (myCredits?.isPro) setCodeDraft(full); else { setCodeOpen(false); openCreditPlans({ mode: "plans" }); } }}
                      className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm"
                    ><Pencil size={14} className="inline" /> {GROWTH_COPY[lang].editCode}{!myCredits?.isPro && " 👑"}</button>
                  )}
                  <button
                    onClick={() => { if (current) { navigator.clipboard.writeText(current); toast.success(t("הועתק!")); } }}
                    className="btn-toy bg-mint text-white !py-1.5 !px-3 text-sm"
                  >{t("העתק")}</button>
                  <button onClick={() => { setCodeOpen(false); setCodeDraft(null); }} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✕</button>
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
              {codeDraft !== null ? (
                <>
                  <textarea
                    value={codeDraft}
                    onChange={(e) => setCodeDraft(e.target.value)}
                    spellCheck={false}
                    dir="ltr"
                    aria-label={GROWTH_COPY[lang].editCode}
                    className="mt-3 min-h-[50vh] flex-1 resize-none rounded-xl border border-purple/50 bg-[#1e1e2e] p-3 font-mono text-xs text-white outline-hidden focus:border-purple"
                  />
                  <div className="mt-2 flex justify-end gap-2">
                    <button onClick={() => setCodeDraft(null)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">{GROWTH_COPY[lang].cancel}</button>
                    <button disabled={saveCode.isPending || !codeDraft.trim()} onClick={() => saveCode.mutate(codeDraft)} className="btn-toy bg-purple text-white !py-1.5 !px-3 text-sm disabled:opacity-50">{GROWTH_COPY[lang].saveCode}</button>
                  </div>
                </>
              ) : (
              <pre className="mt-3 flex-1 overflow-auto rounded-xl border border-border bg-[#1e1e2e] p-3 text-xs text-white" dir="ltr">
                <code>{current || `${t("אין עדיין")} ${codeTab.toUpperCase()} — ${t("כתוב בקשה בבר למטה 🎨")}`}</code>
              </pre>
              )}
            </div>
          </div>
        );
      })()}

      <TimeMachine
        open={timeOpen}
        onClose={() => setTimeOpen(false)}
        versions={(project as unknown as { versions?: unknown }).versions}
        currentCode={project.code}
        onRestore={async (versionId) => {
          const tc = tmCopy(lang);
          if (!(await cravioConfirm(tc.confirm))) return false;
          try {
            await restoreFn({ data: { projectId, versionId } });
            await qc.invalidateQueries({ queryKey: ["project", projectId] });
            toast.success(tc.restored);
            return true;
          } catch (e) {
            toast.error(e instanceof Error ? e.message : t("שגיאה"));
            return false;
          }
        }}
      />

      {versionsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setVersionsOpen(false)}>
          <div className="card-toy flex max-h-[85vh] w-full max-w-2xl flex-col p-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-display">{t("🕘 גרסאות קודמות")}</h3>
              <button onClick={() => setVersionsOpen(false)} className="btn-toy bg-cream !py-1.5 !px-3 text-sm">✕</button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{t("כל בקשה שומרת גרסה. סמן ⭐ מועדף כדי לשמור לצמיתות, או שחזר כדי לחזור לגרסה קודמת.")}</p>
            <button onClick={() => { setVersionsOpen(false); setTimeOpen(true); }} className="mt-2 self-start rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-1.5 text-xs font-bold text-white">{tmCopy(lang).open}</button>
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


/** Wraps the preview in the desktop phone mockup when on; otherwise renders it as is. */
function MaybePhone({ on, lang, landscape, onRotate, maxHeight, children }: { on: boolean; lang: string; landscape: boolean; onRotate: () => void; maxHeight: string; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <PhoneFrame lang={lang} landscape={landscape} onRotate={onRotate} maxHeight={maxHeight}>
      {children}
    </PhoneFrame>
  );
}
