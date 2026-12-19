import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyProject, deleteProject, updateProject, restoreVersion, toggleFavoriteVersion, applyMagicAction, savePrintEdit, postAdvisoryNote, setProjectThumbnail } from "@/lib/projects.functions";
import { TimeMachine } from "@/components/project/TimeMachine";
import { PhoneFrame } from "@/components/PreviewFrame";
import { CaptureGuard } from "@/components/media/CaptureGuard";
import { HEAL_HOOK } from "@/lib/preview-heal";
import { isGuardedStudio } from "@/lib/media/capture";
import { ProjectRulesModal, useProjectRules } from "@/components/ProjectRulesModal";
import { registerCommand } from "@/lib/quick/commands";
import { MultiScreenCanvas } from "@/components/canvas/MultiScreenCanvas";
import { canvasCopy } from "@/lib/canvas/copy";
import { builderCopy } from "@/lib/builder-copy";
import { LuxMenu } from "@/components/builder/LuxMenu";
import { SlidingPill } from "@/components/builder/SlidingPill";
import { quickCopy } from "@/lib/quick/copy";
import { readMessageHash } from "@/lib/quick/messages";
import type { ReactNode } from "react";
import { tmCopy } from "@/lib/time-machine/copy";
import { canThumbnail } from "@/lib/time-machine/thumbnail";
import { refreshThumbnail } from "@/lib/time-machine/thumbnail-upload";
import { ProjectCapabilitiesDrawer } from "@/components/project/ProjectCapabilitiesDrawer";
import { runSimulation } from "@/lib/simulator/run";
import { auditCreation, simReview } from "@/lib/simulator/audit";
import type { SimReport } from "@/lib/simulator/hook";
import { clearBuildError, isBuildRunning, removeQueuedBuild, retryBuild, startBuild, stopBuild, useBuildJob, type BuildVars } from "@/lib/background-jobs";
import { PromptBar, estimateSeconds, type Attachment } from "@/components/PromptBar";
import { TaskProgressChecklist } from "@/components/TaskProgressChecklist";
import { buildStepKind } from "@/lib/build-steps";
import { readBeatVersions } from "@/lib/beat/spec";
import { AdvisoryChat } from "@/components/AdvisoryChat";
import { CravioLiveVoiceSheet } from "@/components/voice/CravioLiveVoiceSheet";
import { voiceCopy as liveVoiceCopy } from "@/lib/voice/copy";
import { useI18n } from "@/lib/i18n";
import { SplitPane } from "@/components/builder/SplitPane";
import { CodeWorkbench } from "@/components/builder/CodeWorkbench";
import { splitCopy } from "@/lib/split/copy";
import { loadRatio, saveRatio, SPLIT_DEFAULT, type MobileTab, type SidePane } from "@/lib/split/split";
import { SettingsButton } from "@/components/SettingsModal";
import { CopyrightMark } from "@/components/CopyrightMark";
import { QrCode } from "@/components/QrCode";
import { getMyFixes } from "@/lib/credits.functions";
import { renderPodVoices } from "@/lib/podcast-voices.functions";
import { voiceErrorText, voiceCopy } from "@/lib/podcast/voice-copy";
import { Info, MessageSquare, Share2, Code2, Globe, Smartphone, History, Columns2, MonitorSmartphone, AudioLines, Sparkles, ScrollText, Wrench, Rocket, X, Clock } from "lucide-react";
import { cravioConfirm } from "@/components/ConfirmHost";
import { PublishLaunchpad } from "@/components/PublishLaunchpad";
import { NativeExportDialog } from "@/components/native/NativeExportDialog";
import { ToolsDialog } from "@/components/tools/ToolsDialog";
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
  const bc = builderCopy(lang);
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
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [nativeOpen, setNativeOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const creditsFn = useServerFn(getMyCredits);
  const { data: myCredits } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn() });
  const saveCodeFn = useServerFn(saveProjectCode);
  /** Save & Rebuild from the code pane: the saved code becomes the preview right away. */
  const saveCode = async (code: string) => {
    const r = await saveCodeFn({ data: { id: projectId, code } });
    await qc.invalidateQueries({ queryKey: ["project", projectId] });
    return { saved: r.saved !== false };
  };
  // Split view (desktop and tablet) and the phone tabs.
  const spc = splitCopy(lang);
  const [splitOn, setSplitOn] = useState(false);
  const [sidePane, setSidePane] = useState<SidePane>("code");
  const [splitRatio, setSplitRatio] = useState(SPLIT_DEFAULT);
  const [isPhone, setIsPhone] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab>("preview");
  useEffect(() => {
    setSplitRatio(loadRatio(window.localStorage));
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  /** Shows the code (or the chat) next to the preview, or in its phone tab. */
  const openPane = (pane: SidePane) => {
    if (window.matchMedia("(max-width: 639px)").matches) setMobileTab(pane);
    else {
      setSidePane(pane);
      setSplitOn(true);
    }
  };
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
  // The "stabilized" toast shows once per preview load.
  const healedRef = useRef(false);
  const healedMsgRef = useRef("");
  healedMsgRef.current = bc.healed;
  const previewLoad = project?.updated_at;
  useEffect(() => {
    healedRef.current = false;
  }, [previewLoad]);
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
      if ((e.data as { __cravioHealed?: unknown })?.__cravioHealed) {
        // A frame of the creation's animation loop threw and the loop was kept alive.
        if (!healedRef.current) {
          healedRef.current = true;
          toast.success(healedMsgRef.current, { className: "healed-toast", duration: 3500 });
        }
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
  const chatVisible = chatOpen || (isPhone ? mobileTab === "chat" : splitOn && sidePane === "chat");
  const unread = seen === null || chatVisible ? 0 : Math.max(0, assistantCount - seen);
  function markSeen() { localStorage.setItem(`cravio-seen-${projectId}`, String(assistantCount)); setSeen(assistantCount); }
  useEffect(() => { if (chatVisible) markSeen(); }, [chatVisible, assistantCount]);

  if (isLoading || !project) return <div className="p-12 text-center">{t("טוען…")}</div>;

  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/s/${encodeURIComponent(project.share_id)}` : "";
  const publishUrl = project.publish_slug && typeof window !== "undefined" ? `${window.location.origin}/p/${project.publish_slug}` : "";

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col overflow-x-hidden">
      {/* Top bar */}
      <header className="flex min-w-0 flex-col gap-2 border-b border-white/10 bg-[#0b0816]/80 p-2 shadow-[0_10px_30px_-18px_rgba(168,85,247,.6)] backdrop-blur-xl sm:p-3">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/projects" className="lux-btn shrink-0">{dir === "rtl" ? "→" : "←"} {bc.back}</Link>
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
        {/* One row that slides sideways on phones; it never stacks into several rows. */}
        <div className="-mx-2 flex min-w-0 flex-nowrap items-center gap-2 overflow-x-auto px-2 py-1 scrollbar-none sm:-mx-3 sm:px-3">
          <button onClick={() => { if (isPhone && project.code) setMobileTab("chat"); else if (splitOn && !isPhone) setSidePane("chat"); else setChatOpen(true); markSeen(); }} title={bc.advisory} className="lux-btn lux-cyan relative shrink-0">
            <MessageSquare size={15} /> {bc.advisory}
            {unread > 0 && <span className="absolute -top-1.5 -end-1.5 flex h-5 min-w-5 animate-pulse items-center justify-center rounded-full border border-white/30 bg-gradient-to-br from-fuchsia-500 to-purple-600 px-1 text-[10px] font-bold text-white shadow-[0_0_12px_rgba(217,70,239,.9)]">{unread}</span>}
          </button>
          {controls.inspect && project.code && (
            <SlidingPill
              label={bc.viewToggle}
              value={screenView}
              onChange={setScreenView}
              options={[{ id: "single", label: canvasCopy(lang).single }, { id: "canvas", label: canvasCopy(lang).multi }]}
            />
          )}
          {project.code && (
            <button
              type="button"
              onClick={() => setSplitOn((v) => !v)}
              aria-pressed={splitOn}
              title={splitOn ? spc.exitSplit : spc.splitTip}
              className={`lux-btn shrink-0 max-sm:!hidden ${splitOn ? "lux-open" : ""}`}
            >
              <Columns2 size={15} /> {spc.split}
            </button>
          )}
          <button
            type="button"
            onClick={() => setVoiceOpen(true)}
            title={liveVoiceCopy(lang).subtitle}
            aria-label={liveVoiceCopy(lang).button}
            className="lux-btn lux-cyan shrink-0"
          >
            <AudioLines size={15} /> <span className="max-sm:hidden">{liveVoiceCopy(lang).button}</span>
          </button>
          <LuxMenu
            dir={dir}
            label={bc.creationCode}
            tip={bc.creationCodeTip}
            icon={<Code2 size={15} />}
            items={[
              { id: "details", icon: <Info size={16} />, label: bc.details, onSelect: () => setDetailsOpen(true) },
              { id: "time", icon: <History size={16} />, label: bc.timeMachine, onSelect: () => setTimeOpen(true), disabled: !project.code },
              { id: "code", icon: <Code2 size={16} />, label: bc.code, onSelect: () => openPane("code"), disabled: !project.code },
            ]}
          />
          <LuxMenu
            dir={dir}
            label={bc.toolsHub}
            tip={bc.toolsHubTip}
            icon={<Sparkles size={15} />}
            items={[
              { id: "rules", icon: <ScrollText size={16} />, label: projectRules.rules ? bc.rulesActive : bc.rules, onSelect: () => setRulesOpen(true), active: !!projectRules.rules },
              { id: "hub", icon: <Sparkles size={16} />, label: bc.hub, onSelect: () => setHubOpen(true), disabled: !project.code },
              { id: "tools", icon: <Wrench size={16} />, label: bc.powerTools, onSelect: () => setToolsOpen(true), disabled: !project.code },
              { id: "native", icon: <Smartphone size={16} />, label: bc.appStores, onSelect: () => setNativeOpen(true), disabled: !project.code },
            ]}
          />
          <LuxMenu
            dir={dir}
            accent
            label={bc.sharePublish}
            tip={bc.sharePublishTip}
            icon={<Globe size={15} />}
            items={[
              { id: "share", icon: <Share2 size={16} />, label: bc.share, onSelect: () => setShareOpen(true) },
              { id: "publish", icon: <Rocket size={16} />, label: project.is_published ? bc.published : bc.publish, onSelect: () => setLaunchOpen(true), disabled: !project.code, active: !!project.is_published },
            ]}
          />
        </div>
      </header>

      {/* Preview */}
      <div className="flex-1 p-2 sm:p-4">
        {project.code && isPhone && (
          <div role="tablist" aria-label={spc.split} className="mx-auto mb-2 flex w-fit items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-2xl">
            {([["preview", "📱", spc.preview], ["code", "💻", spc.code], ["chat", "💬", spc.chat]] as const).map(([id, icon, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={mobileTab === id}
                onClick={() => setMobileTab(id)}
                className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-[background,color,box-shadow] duration-300 [transition-timing-function:cubic-bezier(0.34,1.36,0.64,1)] ${mobileTab === id ? "bg-white/[0.12] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,.16),0_4px_16px_-6px_rgba(168,85,247,.6)]" : "text-muted-foreground hover:text-white"}`}
              >
                <span aria-hidden>{icon}</span> {label}
                {id === "chat" && unread > 0 && (
                  <span aria-label={spc.unread(unread)} className="flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 px-1 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(217,70,239,.8)]">{unread}</span>
                )}
              </button>
            ))}
          </div>
        )}
        {project.code ? (
          <SplitPane
            split={splitOn && !isPhone && !fullscreen}
            rtl={dir === "rtl"}
            ratio={splitRatio}
            onRatio={setSplitRatio}
            onRatioDone={(r) => saveRatio(r, window.localStorage)}
            resizeLabel={spc.resize}
            hidePreview={isPhone && mobileTab !== "preview"}
            side={(() => {
              const pane: SidePane | null = isPhone ? (mobileTab === "preview" ? null : mobileTab) : splitOn && !fullscreen ? sidePane : null;
              if (!pane) return null;
              return (
                <div className="flex h-[calc(100dvh-15rem)] min-h-[420px] flex-col gap-2 sm:h-[calc(100dvh-12rem)]">
                  {!isPhone && (
                    <div className="flex items-center gap-1">
                      <div role="tablist" className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] p-0.5 backdrop-blur-xl">
                        {(["code", "chat"] as const).map((id) => (
                          <button key={id} type="button" role="tab" aria-selected={sidePane === id} onClick={() => setSidePane(id)}
                            className={`relative rounded-full px-3 py-1 text-xs font-medium transition ${sidePane === id ? "bg-white/[0.12] text-white" : "text-muted-foreground hover:text-white"}`}>
                            {id === "code" ? `💻 ${spc.code}` : `💬 ${spc.chat}`}
                            {id === "chat" && unread > 0 && <span className="ms-1 rounded-full bg-fuchsia-500 px-1.5 text-[10px] font-bold text-white">{unread}</span>}
                          </button>
                        ))}
                      </div>
                      <button type="button" onClick={() => setSplitOn(false)} title={spc.exitSplit} aria-label={spc.exitSplit} className="ms-auto grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition hover:bg-white/10 hover:text-white"><X size={14} /></button>
                    </div>
                  )}
                  {pane === "code" ? (
                    <CodeWorkbench
                      className="flex-1"
                      code={project.code ?? ""}
                      lang={lang}
                      isPro={myCredits?.isPro === true}
                      onSave={saveCode}
                      onUpgrade={() => openCreditPlans({ mode: "plans" })}
                    />
                  ) : (
                    <div className="min-h-0 flex-1">
                      <AdvisoryChat
                        inline
                        projectId={project.id}
                        onClose={() => (isPhone ? setMobileTab("preview") : setSidePane("code"))}
                        initialMessages={Array.isArray(project.advisory_chat) ? (project.advisory_chat as unknown as { role: "user" | "assistant"; content: string }[]) : undefined}
                        onQuote={(text) => { setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 })); toast(quickCopy(lang).msg.quoted, { duration: 1400 }); }}
                        onEditPrompt={(text) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 }))}
                        onRetryPrompt={(text) => { if (building || serverBuilding) return; setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true })); }}
                      />
                    </div>
                  )}
                </div>
              );
            })()}
          >
        {canvasView ? (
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
              <MaybePhone on={phoneFrame} lang={lang} landscape={landscape} onRotate={() => setLandscape((l) => !l)} maxHeight={fullscreen ? "calc(100dvh - 5rem)" : "calc(100dvh - 12rem)"}>
              <div
                className={`relative ${phoneFrame ? "h-full w-full" : `preview-stage rounded-2xl border border-white/10 ${previewCanvas ? "" : fullscreen ? "h-full" : "h-[55vh] sm:h-[calc(100dvh-12rem)] sm:min-h-[420px]"}`} transition-all`}
                style={phoneFrame ? undefined : previewCanvas ? {
                  // Exactly the canvas shape, as large as fits the screen.
                  aspectRatio: `${previewCanvas.w} / ${previewCanvas.h}`,
                  height: `min(${fullscreen ? "calc(100dvh - 5rem)" : "calc(100dvh - 12rem)"}, calc((100vw - 2rem) * ${(previewCanvas.h / previewCanvas.w).toFixed(4)}))`,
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
                  srcDoc={BUILDER_FLAG + ERROR_HOOK + HEAL_HOOK + themeHook(previewTheme) + (pickingNow ? PICK_HOOK : "") + (controls.annotate ? PROBE_HOOK + SNAPSHOT_HOOK : "") + project.code}
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads"
                  style={{ colorScheme: previewTheme === "auto" ? undefined : previewTheme }}
                  className={`block h-full w-full ${phoneFrame ? "" : "rounded-2xl"} ${previewTheme === "dark" ? "bg-[#0b0814]" : "bg-white"}`}
                />
                {isGuardedStudio(studio) && <CaptureGuard active={!!myCredits && myCredits.isPro !== true} lang={lang} />}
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
        ) : null}
          </SplitPane>
        ) : (
          <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#0d0914]/60 p-8 text-center backdrop-blur-xl">
            <div className="text-6xl animate-floaty">{studio === "apps" ? "🎨" : STUDIO_LABELS[studio].emoji}</div>
            <h2 className="mt-4 text-2xl font-display">{sCopy.empty[studio].title}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{sCopy.empty[studio].body}</p>
            {previewCanvas && <p className="mt-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></p>}
          </div>
        )}
      </div>

      {/* Prompt bar */}
      <div className="border-t border-white/10 bg-[#0b0816]/85 p-2 shadow-[0_-12px_30px_-20px_rgba(168,85,247,.55)] backdrop-blur-xl sm:sticky sm:bottom-0 sm:p-4">
        <div className="mx-auto max-w-4xl space-y-2">
          {previewErrors.length > 0 && !building && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/40 bg-amber-400/10 px-3 py-2 text-sm text-amber-50 backdrop-blur-xl">
              <span className="min-w-0 truncate">{t("🐞 קרביו מצא שגיאה ביצירה")}: <span dir="ltr" className="font-mono text-xs">{previewErrors[0].slice(0, 90)}</span></span>
              <div className="flex gap-2">
                <button onClick={async () => {
                    if (fixes && fixes.remaining <= 0 && !(await cravioConfirm(t("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?")))) return;
                    start({ prompt: "auto-fix", attachments: [], tier: "fast", autoFixErrors: previewErrors.join("\n") });
                  }}
                  className="lux-btn lux-cyan !py-1 !px-3 text-xs">
                  {fixes && fixes.remaining <= 0 ? t("🛠️ תקן שגיאה (עולה קרדיט 1)") : `${t("🛠️ תקן אוטומטית (חינם)")} ${fixes ? (fixes.unlimited ? "∞" : `${fixes.remaining}/${fixes.limit}`) : ""}`}
                </button>
                <button onClick={() => setPreviewErrors([])} className="lux-btn !py-1 !px-3 text-xs">✕</button>
              </div>
            </div>
          )}
          {job.queue.length > 0 && (
            <section aria-label={bc.queueTitle} className="relative overflow-hidden rounded-2xl border border-purple-400/30 bg-white/[.04] p-3 shadow-[0_0_24px_-10px_rgba(168,85,247,.7),inset_0_1px_0_rgba(255,255,255,.06)] backdrop-blur-xl">
              <span aria-hidden className="pointer-events-none absolute -top-10 end-0 h-24 w-40 rounded-full bg-purple-500/20 blur-2xl" />
              <div className="relative mb-2 flex items-center gap-2 text-xs font-semibold text-purple-100">
                <span className="grid h-6 w-6 place-items-center rounded-full border border-purple-300/40 bg-purple-500/15 shadow-[0_0_10px_rgba(168,85,247,.5)]"><Clock size={13} className="animate-pulse" /></span>
                {bc.queueTitle}
                <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 tabular-nums text-white/80">{job.queue.length}</span>
              </div>
              <ol className="relative space-y-1.5">
                {job.queue.map((q, i) => (
                  <li key={q.id} className="group flex items-center gap-2.5 rounded-xl border border-white/[.06] bg-black/20 px-2.5 py-2 transition hover:border-purple-300/30 hover:bg-white/[.05]">
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums ${i === 0 ? "bg-gradient-to-br from-purple-500 to-cyan-400 text-white shadow-[0_0_10px_rgba(168,85,247,.6)]" : "border border-white/10 bg-white/5 text-white/70"}`}>{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      {i === 0 && <span className="block text-[10px] font-semibold uppercase tracking-wide text-cyan-300/90">{bc.queueNext}</span>}
                      <span className="block truncate text-sm text-white/90" dir="auto">{q.prompt}</span>
                    </span>
                    <button onClick={() => removeQueuedBuild(projectId, q.id)} aria-label={bc.queueRemove} title={bc.queueRemove}
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-white/50 transition hover:bg-red-500/15 hover:text-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-300/60">
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {job.error && !building && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm backdrop-blur-xl">
              <span>{t("⚠️ נכשל:")} {stripCreditsTag(job.error.message).slice(0, 140) || t("שגיאה")}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => retryBuild(projectId)}
                  className="lux-btn lux-cyan !py-1 !px-3 text-xs"
                >{t("🔁 נסה שוב")}</button>
                <button onClick={() => clearBuildError(projectId)} className="lux-btn !py-1 !px-3 text-xs">{t("סגור")}</button>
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
            <button onClick={() => stopCurrent(false)} className="lux-btn w-full lux-gold">{t("⏹ רק את הנוכחית")}</button>
            <button onClick={() => stopCurrent(true)} className="lux-btn w-full lux-danger">{t("🗑 את הנוכחית וכל התור")}</button>
            <button onClick={() => setStopMenu(false)} className="lux-btn w-full ">{t("ביטול")}</button>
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
                <button onClick={() => setDetailsOpen(false)} className="lux-btn !py-1 !px-3 text-sm">✕</button>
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
                <button onClick={() => { navigator.clipboard.writeText(code); toast.success(t("הועתק!")); }} disabled={!code} className="lux-btn !py-2 text-sm">{t("📋 העתק קוד מלא")}</button>
                <button onClick={() => { setDetailsOpen(false); setVersionsOpen(true); }} className="lux-btn lux-accent !py-2 text-sm">{t("🕘 גרסאות")}</button>
              </div>
            </div>
          </div>
        );
      })()}

      <CravioLiveVoiceSheet
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        lang={lang}
        dir={dir}
        projectId={project.id}
        onBuild={(text) => {
          // A spoken build goes through the normal prompt bar (credits, plan-first, rules).
          const busy = building || serverBuilding;
          setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: !busy }));
          return busy ? "busy" : "sent";
        }}
      />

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
            <button onClick={() => setShareOpen(false)} aria-label="close" className="absolute end-3 top-3 grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white">✕</button>
            <h3 className="text-xl font-display">{t("שיתוף")}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{t("בחר איזו הרשאה יש למי שיקבל את הלינק:")}</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {(["view", "edit", "none"] as const).map((p) => (
                <button key={p}
                  onClick={() => updateMut.mutate({ id: project.id, share_permission: p })}
                  className={`lux-btn !px-2 !py-2 text-sm ${project.share_permission === p ? "lux-accent" : ""}`}
                  style={project.share_permission === p ? { background: "var(--gradient-primary)" } : {}}
                >{p === "view" ? t("👁 צפייה") : p === "edit" ? t("✏ עריכה (רמיקס)") : t("🚫 סגור")}</button>
              ))}
            </div>
            {project.share_permission !== "none" && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">{t("קישור לשיתוף")}</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={shareUrl} className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(shareUrl); toast.success(t("הועתק!")); }} className="lux-btn lux-cyan !py-2 !px-3 text-sm">{t("העתק")}</button>
                </div>
              </div>
            )}
            <button onClick={togglePublish} disabled={!project.code && !project.is_published} className="lux-btn mt-4 w-full lux-accent !py-2 text-sm disabled:opacity-50">{project.is_published ? t("בטל פרסום") : t("🚀 פרסם")}</button>
            {project.is_published && publishUrl && (
              <div className="mt-4">
                <label className="text-xs text-muted-foreground">{t("קישור פרסום ציבורי")}</label>
                <div className="mt-1 flex gap-2">
                  <input readOnly value={publishUrl} className="flex-1 rounded-xl border border-border bg-card px-3 py-2 text-sm" />
                  <button onClick={() => { navigator.clipboard.writeText(publishUrl); toast.success(t("הועתק!")); }} className="lux-btn lux-accent !py-2 !px-3 text-sm">{t("העתק")}</button>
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
                    className="lux-btn inline-block lux-cyan !py-2 !px-3 text-sm">{t("💬 שתף בוואטסאפ")}</a>
                </div>
              </div>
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
              <button onClick={() => setVersionsOpen(false)} className="lux-btn !py-1.5 !px-3 text-sm">✕</button>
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
                        className={`lux-btn !py-1 !px-2 text-sm ${v.favorite ? "lux-gold" : ""}`}
                      >{v.favorite ? "⭐" : "☆"}</button>
                      <button
                        onClick={async () => { if (await cravioConfirm(t("לשחזר לגרסה הזאת? הגרסה הנוכחית תישמר בהיסטוריה."))) restoreMut.mutate(v.id); }}
                        className="lux-btn lux-cyan !py-1 !px-2 text-xs"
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
