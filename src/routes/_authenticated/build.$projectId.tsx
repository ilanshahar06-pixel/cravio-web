import { useCreationStorage } from "@/hooks/useCreationStorage";
import { SITE_ORIGIN } from "@/lib/share-page";
import { BoltLoader } from "@/components/brand/CravioBolt";
import { useSeason } from "@/hooks/useSeason";
import { SnowBurst } from "@/components/seasonal/Decor";
import { CloudSaveSettings } from "@/components/cloud/CloudSaveSettings";
import { storageHook } from "@/lib/creation-storage";
import { BRAND_KIT_COPY } from "@/lib/brand-kit";
import { LEARN_COPY, writeBuildLearn } from "@/lib/build-learn";
import { useBuildLearn } from "@/components/builder/BuildLearnCard";
import { TEASER_COPY } from "@/lib/teaser-recorder";
import { PROJECT_MENU_COPY, projectMenuLayout, type ProjectMenuId } from "@/lib/project-menu";
import { canUseFeature, featureProMark } from "@/lib/pro-gating";
import { FirstTour } from "@/components/onboarding/FirstTour";
import { BrandKitDialog } from "@/components/builder/BrandKitDialog";
import { TeaserRecorderDialog } from "@/components/builder/TeaserRecorderDialog";
import { OwnerCollab } from "@/components/collab/CollabWidgets";
import { ScanCompare, saveScanImage } from "@/components/scan/ScanCompare";
import { isScanFile } from "@/lib/scan/scan";
import { AUDIT_FIX_HEADER } from "@/lib/simulator/audit";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { askBuildNotifications } from "@/lib/notifications";
import { builderPreviewDoc, builderPreviewKey } from "@/lib/preview-frame";
import { usePreviewGameKeys } from "@/hooks/usePreviewGameKeys";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyProject, deleteProject, updateProject, restoreVersion, toggleFavoriteVersion, applyMagicAction, savePrintEdit, postAdvisoryNote, setProjectThumbnail } from "@/lib/projects.functions";
import { TimeMachine } from "@/components/project/TimeMachine";
import { CaptureGuard } from "@/components/media/CaptureGuard";
import { isGuardedStudio } from "@/lib/media/capture";
import { ProjectRulesModal, useProjectRules } from "@/components/ProjectRulesModal";
import { registerCommand } from "@/lib/quick/commands";
import { MultiScreenCanvas } from "@/components/canvas/MultiScreenCanvas";
import { canvasCopy } from "@/lib/canvas/copy";
import { builderCopy } from "@/lib/builder-copy";
import { LuxMenu, type LuxMenuItem } from "@/components/builder/LuxMenu";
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
import { clearAdvisoryError, clearBuildError, isBuildRunning, onAdvisoryFinished, projectAdvisoryKey, removeQueuedBuild, retryBuild, startBuild, startProjectAdvisory, stopBuild, useBuildJob, useProjectAdvisoryJob, type BuildVars } from "@/lib/background-jobs";
import { supabase } from "@/integrations/supabase/client";
import { askFiles } from "@/lib/ask-files";
import { uploadErrorText } from "@/lib/chat-uploads";
import { readSeenMap, seenFor, withSeen } from "@/lib/seen-sync";
import { ADVISORY_COPY } from "@/components/advisory/copy";
import type { AdvisoryMsg } from "@/lib/advisory-chat";
import { PromptBar, type Attachment } from "@/components/PromptBar";
import { BuildProgressCard, BuildProgressLine } from "@/components/builder/BuildProgressCard";
import { progressKind, progressView, type ProgressEvents, type ProgressKind } from "@/lib/build-progress";
import { looksLikeGame } from "@/lib/project-card";
import { useKeyboardDock } from "@/hooks/useKeyboardDock";
import { readBeatVersions } from "@/lib/beat/spec";
import { BuildStream, readStream, type StreamMsg } from "@/components/builder/BuildStream";
import { CravioLiveVoiceSheet } from "@/components/voice/CravioLiveVoiceSheet";
import { voiceCopy as liveVoiceCopy } from "@/lib/voice/copy";
import { useI18n } from "@/lib/i18n";
import { supportHref } from "@/lib/support/prefill";
import { OPS_COPY } from "@/lib/staff/ops-copy";
import { SplitPane } from "@/components/builder/SplitPane";
import { CodeWorkbench } from "@/components/builder/CodeWorkbench";
import { splitCopy } from "@/lib/split/copy";
import { loadRatio, mainView, saveRatio, SPLIT_DEFAULT, viewsFor, type MobileTab } from "@/lib/split/split";
import { CopyrightMark } from "@/components/CopyrightMark";
import { getMyFixes } from "@/lib/credits.functions";
import { renderPodVoices } from "@/lib/podcast-voices.functions";
import { voiceErrorText, voiceCopy } from "@/lib/podcast/voice-copy";
import { Info, Share2, Code2, Globe, Smartphone, History, MonitorSmartphone, AudioLines, PenLine, Sparkles, ScrollText, Rocket, X, Clock, Pencil, Layers, Zap, PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen, Wand2, Palette, Video, GraduationCap, Users } from "lucide-react";
import { cravioConfirm } from "@/components/ConfirmHost";
import { PublishLaunchpad } from "@/components/PublishLaunchpad";
import { NativeExportDialog } from "@/components/native/NativeExportDialog";
import { StoreMarks } from "@/components/native/StoreIcons";
import { STORE_COPY } from "@/lib/native-export/store-copy";
import { ToolsDialog } from "@/components/tools/ToolsDialog";
import { saveProjectCode } from "@/lib/code-edit.functions";
import { saveQuickTweak } from "@/lib/quick-tweak.functions";
import { QuickTweakPanel } from "@/components/builder/QuickTweakPanel";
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
import { PreviewFloatingControls } from "@/components/PreviewFloatingControls";
import { PreviewAddressBar } from "@/components/builder/PreviewAddressBar";
import { CreationNotFound } from "@/components/builder/CreationNotFound";
import { isNotFoundError, retryUnlessMissing } from "@/lib/not-found";
import { browserCopy, popoutHtml, readScreenReport, screenReportHook } from "@/lib/preview-browser";
import { tx } from "@/lib/langs";
import { scanScreens } from "@/lib/canvas/screens";
import { showScreenHook } from "@/lib/canvas/hooks";
import { CanvasDock } from "@/components/CanvasDock";
import { CanvasAnnotationLayer } from "@/components/CanvasAnnotationLayer";
import { PinpointPopover } from "@/components/PinpointPopover";
import { ShareSheetBody } from "@/components/ShareSheet";
import { RESUME_COMMAND, pickCommand, pinpointInstruction, readPick, type PickedElement } from "@/lib/pinpoint";
import { snapshotPreview } from "@/lib/preview-snapshot";
import { renderAnnotatedImage } from "@/lib/annotation-image";
import { annotatedFileName, downloadDataUrl } from "@/lib/download";
import { magicCopy, magicState, type MagicKind } from "@/lib/magic-actions";
import { stripCreditsTag } from "@/lib/credit-plans";
import { anchorOf, describeAnnotations, type Annotation, type AnnotationTool } from "@/lib/annotations";
import { probePreview } from "@/lib/preview-probe";
import { printCopy, type PrintLang } from "@/lib/print3d/player";
import { PRINT_DATA_ID, PRINT_MATERIALS, type PrintMaterial } from "@/lib/print3d/spec";
import {
  isTypingTarget,
  loadPreviewTheme,
  previewFrameBg,
  loadShortcuts,
  previewControlsFor,
  savePreviewTheme,
  saveShortcuts,
  shortcutFor,
  type PreviewDevice,
  deviceMaxWidth,
  type PreviewTheme,
} from "@/lib/preview-controls";


/**
 * A build the server is still finishing (started before the page was closed or reloaded).
 * After a few minutes a "running" status is treated as stale.
 */
function serverStillBuilding(p: { gen_status?: string | null; gen_started_at?: string | null } | null | undefined) {
  if (p?.gen_status !== "running" || !p.gen_started_at) return false;
  return Date.now() - Date.parse(p.gen_started_at) < 4 * 60_000;
}
type Version = { id: string; code: string; at: string; prompt?: string; favorite?: boolean };

/** Up to this width the builder shows one view at a time instead of side by side. */
const SINGLE_PANE_QUERY = "(max-width: 899px)";
/** Only a real phone screen (already phone-sized) hides the device sizes; tablets keep them. */
const PHONE_SCREEN_QUERY = "(max-width: 599px)";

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

  const { data: project, isLoading, isError, error: projectError } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getFn({ data: { id: projectId } }),
    // A deleted or foreign creation fails at once instead of loading forever.
    retry: retryUnlessMissing,
    // While the server finishes a build started before the page was closed, check back every few seconds.
    refetchInterval: (q) => (serverStillBuilding(q.state.data) && !isBuildRunning(projectId) ? 3000 : false),
  });

  const [voiceOpen, setVoiceOpen] = useState(false);
  const [launchOpen, setLaunchOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [nativeOpen, setNativeOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsTab, setToolsTab] = useState<"alive" | "sfx">("sfx");
  const [brandOpen, setBrandOpen] = useState(false);
  const learnOn = useBuildLearn();
  const [teaserOpen, setTeaserOpen] = useState(false);
  const creditsFn = useServerFn(getMyCredits);
  const { data: myCredits } = useQuery({ queryKey: ["my-credits"], queryFn: () => creditsFn() });
  const saveCodeFn = useServerFn(saveProjectCode);
  const quickTweakFn = useServerFn(saveQuickTweak);
  // Quick Tweak's live draft: shown in the preview until it is saved or cancelled.
  const [tweakCode, setTweakCode] = useState<string | null>(null);
  /** Save & Rebuild from the code pane: the saved code becomes the preview right away. */
  const saveCode = async (code: string) => {
    const r = await saveCodeFn({ data: { id: projectId, code } });
    await qc.invalidateQueries({ queryKey: ["project", projectId] });
    return { saved: r.saved !== false };
  };
  // Two screens, like a studio: the build stream beside the preview (or code) on desktop and
  // tablet, and one full-height view at a time on phones (preview, code or writing).
  const spc = splitCopy(lang);
  useKeyboardDock();
  const [splitRatio, setSplitRatio] = useState(0.38);
  // One view at a time (switched by the pill) on phones and small tablets: side by side, the chat
  // column there is too narrow to read.
  const [isPhone, setIsPhone] = useState(false);
  // "Share to edit" opens from the Share & publish window; its live session runs all the time.
  const [collabOpen, setCollabOpen] = useState(false);
  const [phoneScreen, setPhoneScreen] = useState(false);
  // Wider screens can close the chat column and give the preview the whole width.
  const [chatHidden, setChatHidden] = useState(false);
  const [view, setView] = useState<MobileTab>("preview");
  // The code pane mounts the first time it is opened, then stays (a half-edited draft survives).
  const [codeSeen, setCodeSeen] = useState(false);
  useEffect(() => { if (view === "code") setCodeSeen(true); }, [view]);
  useEffect(() => {
    if (window.localStorage.getItem("cravio_split_ratio")) setSplitRatio(loadRatio(window.localStorage));
    setChatHidden(window.localStorage.getItem("cravio_chat_hidden") === "1");
    const mq = window.matchMedia(SINGLE_PANE_QUERY);
    const small = window.matchMedia(PHONE_SCREEN_QUERY);
    const update = () => {
      setIsPhone(mq.matches);
      setPhoneScreen(small.matches);
    };
    update();
    mq.addEventListener("change", update);
    small.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      small.removeEventListener("change", update);
    };
  }, []);
  const showChat = (on: boolean) => {
    setChatHidden(!on);
    try { window.localStorage.setItem("cravio_chat_hidden", on ? "0" : "1"); } catch { /* private mode */ }
  };
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [previewTheme, setPreviewTheme] = useState<PreviewTheme>("auto");
  // Which preview page has finished loading (by its key), so a new one fades in cleanly.
  const [frameLoaded, setFrameLoaded] = useState("");
  const [shortcuts, setShortcuts] = useState(true);
  // The phone view is a plain 390px-wide preview, no phone mockup. The builder is a fixed,
  // full-height workspace, so the preview takes touches right away: no tap-to-use layer.
  const previewBoxRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setPreviewTheme(loadPreviewTheme());
    setShortcuts(loadShortcuts());
  }, []);
  const [fullscreen, setFullscreen] = useState(false);
  const [stopMenu, setStopMenu] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [previewErrors, setPreviewErrors] = useState<string[]>([]);
  const [picking, setPicking] = useState(false);
  // Visual feedback: the tool in use and the marks made on the preview.
  const [tool, setTool] = useState<AnnotationTool | null>(null);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [sendingMarks, setSendingMarks] = useState(false);
  const [seed, setSeed] = useState<{ text: string; n: number; engine?: StudioId; attachments?: Attachment[]; submit?: boolean; keepText?: boolean } | undefined>();
  // Phones: text placed in the prompt bar (quote, pinpoint, wand…) opens the writing view to review it.
  useEffect(() => {
    if (!seed || seed.submit) return;
    if (window.matchMedia(SINGLE_PANE_QUERY).matches) setView("stream");
    else showChat(true);
  }, [seed]);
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
  // Saved state for the creation (its own localStorage, kept per project through the bridge).
  const cloudTarget = useMemo(() => ({ kind: "project" as const, projectId }), [projectId]);
  const creationStore = useCreationStorage(iframeRef, `build:${projectId}`, project?.updated_at, cloudTarget);
  // The "stabilized" toast shows once per preview load.
  const healedRef = useRef(false);
  const healedMsgRef = useRef("");
  healedMsgRef.current = bc.healed;
  const previewLoad = project?.updated_at;
  useEffect(() => {
    healedRef.current = false;
  }, [previewLoad]);
  const refineRef = useRef<(prompt: string) => void>(() => {});
  // The preview's browser bar: the screen on show, the one asked for, and a refresh counter.
  const [activeScreen, setActiveScreen] = useState<string | null>(null);
  const [previewScreen, setPreviewScreen] = useState<string | null>(null);
  const [reloadN, setReloadN] = useState(0);
  const screenMap = useMemo(() => scanScreens(project?.code ?? ""), [project?.code]);
  const screenIdsRef = useRef<string[]>([]);
  screenIdsRef.current = screenMap.screens.map((x) => x.id);
  useEffect(() => {
    setActiveScreen(null);
  }, [project?.updated_at, reloadN]);
  useEffect(() => {
    setPreviewScreen(null);
  }, [projectId]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow || e.origin !== "null") return;
      const shown = readScreenReport(e.data, screenIdsRef.current);
      if (shown !== undefined) {
        setActiveScreen(shown);
        return;
      }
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
  // The chat's progress card, moved only by real build events (see lib/build-progress).
  const [progress, setProgress] = useState<{ key: number; kind: ProgressKind; ev: ProgressEvents } | null>(null);
  const finishedSeen = useRef(job.finished);
  // Set each render below, once the studio is known (effects read them after render).
  const studioRef = useRef<StudioId>("apps");
  const codeRef = useRef<string | null>(null);
  useEffect(() => {
    const run = job.running;
    if (!run) return;
    const key = job.startedAt ?? 0;
    setProgress((p) => {
      const base =
        p && p.key === key
          ? p
          : {
              key,
              kind: progressKind({ studio: studioRef.current, engine: run.engine ?? null, prompt: run.prompt, fix: !!run.autoFixErrors, codeIsGame: looksLikeGame(codeRef.current) }),
              // Only an apps creation gets the automatic playtest after its build.
              ev: { sent: false, planned: !!run.planned, written: false, check: studioRef.current === "apps" ? ("waiting" as const) : ("none" as const), failed: false },
            };
      return job.sent && !base.ev.sent ? { ...base, ev: { ...base.ev, sent: true } } : base;
    });
  }, [job.running, job.startedAt, job.sent]);

  // Advice mode: a question answered in the conversation, nothing is built and no credits are used.
  const askJob = useProjectAdvisoryJob(projectId);
  // The last answer, shown until the saved conversation (refetched) includes it.
  const [askDone, setAskDone] = useState<StreamMsg[] | null>(null);
  useEffect(
    () =>
      onAdvisoryFinished((key, msgs) => {
        if (key !== projectAdvisoryKey(projectId)) return;
        setAskDone(msgs.slice(-2).map((m) => ({ role: m.role, content: m.content, ...(m.meta ? { meta: m.meta } : {}) })));
        void qc.invalidateQueries({ queryKey: ["project", projectId] });
        setTimeout(() => void qc.invalidateQueries({ queryKey: ["project", projectId] }), 2000);
      }),
    [projectId, qc],
  );
  useEffect(() => {
    if (askJob?.status !== "error") return;
    toast.error(ADVISORY_COPY[lang]?.error ?? ADVISORY_COPY.en.error);
    const q = askJob.history.at(-1);
    clearAdvisoryError(projectAdvisoryKey(projectId));
    // The question goes back into the bar, so nothing is lost.
    if (q?.role === "user") setSeed((p) => ({ text: q.content, n: (p?.n ?? 0) + 1 }));
  }, [askJob?.status]); // eslint-disable-line react-hooks/exhaustive-deps
  function ask(prompt: string, atts: Attachment[]) {
    if (!project) return;
    const files = askFiles(atts);
    const history: AdvisoryMsg[] = [
      ...readStream(project.advisory_chat, project.prompts_history).map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: prompt, ...(files.length ? { files } : {}) },
    ];
    setAskDone(null);
    clearAdvisoryError(projectAdvisoryKey(projectId));
    startProjectAdvisory(projectId, history);
  }
  /** The saved conversation plus the question being answered now (or just answered). */
  function withAsk(saved: StreamMsg[]): StreamMsg[] {
    if (askJob?.status === "running") {
      const q = askJob.history.at(-1);
      return [
        ...saved,
        ...(q ? [{ role: "user" as const, content: q.content }] : []),
        { role: "assistant" as const, content: askJob.reply || "…", pending: true },
      ];
    }
    if (askDone?.length === 2 && !saved.some((m) => m.role === "assistant" && m.content === askDone[1]!.content)) return [...saved, ...askDone];
    return saved;
  }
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
      if (post) setProgress((p) => (p && p.ev.check === "running" ? { ...p, ev: { ...p.ev, check: "done" } } : p));
      if (report && post) {
        const review = simReview(report, auditCreation(code, report), lang);
        await noteFn({ data: { projectId, content: review } }).catch(() => null);
        void qc.invalidateQueries({ queryKey: ["project", projectId] });
      }
    } finally {
      setSimRunning(false);
      // A playtest that could not run is no check: its step is left out rather than shown done.
      if (post) setProgress((p) => (p && p.ev.check === "running" ? { ...p, ev: { ...p.ev, check: "none" } } : p));
    }
  }
  // Auto-thumbnail: a fresh picture of the creation for its cards whenever a build finishes.
  const thumbFn = useServerFn(setProjectThumbnail);
  const thumbCode = useRef<string | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  // The builder's only decoration: a winter snow burst when a requested build succeeds.
  const holiday = useSeason();
  const holidayRef = useRef(false);
  holidayRef.current = holiday.winter;
  const [snowBurst, setSnowBurst] = useState(0);
  const endSnowBurst = useCallback(() => setSnowBurst(0), []);
  // Project rules, the desktop phone frame's orientation, and the command palette's builder actions.
  const [rulesOpen, setRulesOpen] = useState(false);
  const projectRules = useProjectRules(projectId);
  useEffect(() => {
    if (readMessageHash(window.location.hash) !== null) setView("stream");
  }, []);
  useEffect(() => {
    const code = project?.code ?? "";
    const willCheck = wasBuilding.current && !building && !!code && code !== simulatedCode.current && studio === "apps";
    // The progress card: a build that ended with a new finished count really wrote its code.
    if (wasBuilding.current && !building) {
      const ok = job.finished > finishedSeen.current;
      // Winter: a short snow celebration, only for a build the person asked for that finished well.
      if (ok && holidayRef.current) setSnowBurst((n) => n + 1);
      setProgress((p) => {
        if (!p) return p;
        if (!ok) return job.error ? { ...p, ev: { ...p.ev, failed: true } } : null; // stopped by the person: no card
        return { ...p, ev: { ...p.ev, written: true, check: willCheck ? "running" : "none" } };
      });
    }
    finishedSeen.current = job.finished;
    if (willCheck) void playtest(code, true);
    if (wasBuilding.current && !building && canThumbnail(code) && code !== thumbCode.current && project?.owner_id) {
      thumbCode.current = code;
      void refreshThumbnail(code, project.owner_id, projectId, (url) => thumbFn({ data: { projectId, url } })).then((url) => {
        if (url) void qc.invalidateQueries({ queryKey: ["projects"] });
      });
    }
    // Phones: a finished build opens the preview, so the result is the first thing seen.
    if (wasBuilding.current && !building && code && isPhone) setView("preview");
    wasBuilding.current = building;
  }, [building, project?.code]); // eslint-disable-line react-hooks/exhaustive-deps
  const serverBuilding = !building && serverStillBuilding(project);
  const creationIsSong = useMemo(() => !!readBeatVersions(project?.code ?? ""), [project?.code]);
  const stored = project as { studio?: unknown; canvas?: unknown } | undefined;
  const studio: StudioId = isStudioId(stored?.studio) ? stored.studio : localStudio?.studio ?? (creationIsSong ? "music" : detectStudio(project?.code));
  studioRef.current = studio;
  codeRef.current = project?.code ?? null;
  // A build that keeps going on the server (after a reload): the request was sent, the server is writing.
  useEffect(() => {
    if (serverBuilding) {
      setProgress((p) => (p?.key === -1 ? p : { key: -1, kind: progressKind({ studio, codeIsGame: looksLikeGame(project?.code ?? null) }), ev: { sent: true, planned: false, written: false, check: "none", failed: false } }));
    } else {
      setProgress((p) => {
        if (p?.key !== -1) return p;
        const st = (project as { gen_status?: string | null } | undefined)?.gen_status;
        return st === "error" ? { ...p, ev: { ...p.ev, failed: true } } : { ...p, ev: { ...p.ev, written: true } };
      });
    }
  }, [serverBuilding]); // eslint-disable-line react-hooks/exhaustive-deps
  // A failed build from before this page opened still shows where it stopped, with "Try again".
  const shownProgress = progress ?? (job.error && !building ? { key: -2, kind: progressKind({ studio, prompt: job.error.vars.prompt, fix: !!job.error.vars.autoFixErrors }), ev: { sent: true, planned: !!job.error.vars.planned, written: false, check: "none" as const, failed: true } } : null);
  const progressViewNow = shownProgress ? progressView(shownProgress.ev) : null;
  const buildError = job.error && !building ? uploadErrorText(job.error.message, lang) ?? (stripCreditsTag(job.error.message).slice(0, 140) || t("שגיאה")) : null;
  const progressCard =
    shownProgress && progressViewNow ? (
      <BuildProgressCard
        view={progressViewNow}
        kind={shownProgress.kind}
        lang={lang}
        dir={dir}
        error={progressViewNow.failedAt ? buildError : null}
        {...(progressViewNow.failedAt && job.error
          ? {
              onRetry: () => retryBuild(projectId),
              onDismiss: () => { clearBuildError(projectId); setProgress(null); },
              // Only the project id and a cleaned error summary go into the link — never the prompt.
              reportHref: supportHref({ category: "bug", projectId, error: stripCreditsTag(job.error.message) }),
              reportLabel: (OPS_COPY[lang] ?? OPS_COPY.en).reportToSupport,
            }
          : {})}
      />
    ) : null;
  // Phones: one line above the preview while building, on failure, and briefly once done.
  const [phoneLineDone, setPhoneLineDone] = useState(false);
  useEffect(() => {
    if (!progressViewNow?.finished) { setPhoneLineDone(false); return; }
    const id = window.setTimeout(() => setPhoneLineDone(true), 2500);
    return () => window.clearTimeout(id);
  }, [progressViewNow?.finished, shownProgress?.key]);
  const canvas: Canvas | null = cleanCanvas(stored?.canvas) ?? localStudio?.canvas ?? null;
  const sCopy = studioCopy(lang);
  const studioLang = lang as StudioLang;
  // A fixed canvas shapes the preview. Music players and podcast studios are full pages (the
  // podcast's canvas sets its audiogram's shape instead), so they stay full width. So does the
  // Cravio 3D Print studio, whose viewer and tools fill the page.
  const isPrintStudio = !!project?.code?.includes(PRINT_DATA_ID);
  const previewCanvas = studio !== "music" && studio !== "podcast" && !isPrintStudio ? canvas : null;
  // On a phone the screen is already phone-sized, so there is no device choice there. Tablets
  // and narrow windows (one view at a time) keep desktop / tablet / phone.
  const baseControls = previewControlsFor(studio, !!previewCanvas);
  const controls = phoneScreen ? { ...baseControls, devices: false } : baseControls;
  const effectiveDevice: PreviewDevice = controls.devices ? device : "desktop";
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
    iframeRef.current?.contentWindow?.postMessage(RESUME_COMMAND, "*");
  };
  // Picking is switched on and off inside the running preview, never by reloading it: whatever the
  // person has open (a level, a modal, a scrolled list) stays on screen and can be picked.
  const pickingRef = useRef(pickingNow);
  pickingRef.current = pickingNow;
  useEffect(() => {
    iframeRef.current?.contentWindow?.postMessage(pickCommand(pickingNow), "*");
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

  // Game keys: while the pointer is over the preview, or after a tap in it, the arrows, Space,
  // WASD and Enter go to the creation (held keys keep moving: key up is sent too). The builder
  // page doesn't scroll, and its own letter shortcuts wait until the person leaves the preview.
  usePreviewGameKeys(previewBoxRef, iframeRef, () => {
    const st = shortcutState.current;
    return st.picking || !!st.tool;
  });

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
    askBuildNotifications();
    const scanned = v.attachments.find((a) => isScanFile(a.name));
    if (scanned) saveScanImage(projectId, scanned.dataUrl);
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

  // The same picture, saved as a file; the marks stay so they can still be edited or sent.
  const [downloadingMarks, setDownloadingMarks] = useState(false);
  async function downloadMarks() {
    if (annotations.length === 0 || downloadingMarks) return;
    setDownloadingMarks(true);
    try {
      const frame = iframeRef.current;
      const base = await snapshotPreview(frame?.contentWindow);
      const rect = frame?.getBoundingClientRect();
      const image = await renderAnnotatedImage({ base, annotations, width: rect?.width || 1280, height: rect?.height || 720, dir }).catch(() => null);
      if (image) downloadDataUrl(image, annotatedFileName(project?.publish_slug, project?.name));
      else toast.error(t("שגיאה"));
    } finally {
      setDownloadingMarks(false);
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
    const text = project?.code ? fillCopy(sCopy.convertPrompt, { type: tx(STUDIO_LABELS[to], studioLang) }) : "";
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
  // How many answers were read: kept on the account, so reading here clears the badge on every device.
  const [seen, setSeen] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    setSeen(null);
    const take = (metadata: unknown) => {
      if (alive) setSeen((s) => Math.max(s ?? 0, seenFor(readSeenMap(metadata), projectId)));
    };
    // Reads kept on this device before syncing still count.
    const legacy = Number(localStorage.getItem(`cravio-seen-${projectId}`) ?? "0") || 0;
    if (legacy) setSeen(legacy);
    void supabase.auth.getSession().then(({ data }) => take(data.session?.user.user_metadata));
    const pull = () => {
      if (document.visibilityState !== "visible") return;
      void supabase.auth
        .getUser()
        .catch(() => null)
        .then((res) => {
          if (alive && res?.data.user) take(res.data.user.user_metadata);
        });
    };
    pull();
    document.addEventListener("visibilitychange", pull);
    window.addEventListener("focus", pull);
    const id = window.setInterval(pull, 30_000);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", pull);
      window.removeEventListener("focus", pull);
      window.clearInterval(id);
    };
  }, [projectId]);
  const seenPush = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chatVisible = isPhone ? view === "stream" : !chatHidden || !project?.code;
  const unread = seen === null || chatVisible ? 0 : Math.max(0, assistantCount - seen);
  function markSeen() {
    setSeen(assistantCount);
    clearTimeout(seenPush.current);
    // Saved to the account after a short pause, and only when it moves forward.
    seenPush.current = setTimeout(async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const map = readSeenMap(data.user.user_metadata);
      if (seenFor(map, projectId) >= assistantCount) return;
      const { error } = await supabase.auth.updateUser({ data: { cravio_seen: withSeen(map, projectId, assistantCount) } });
      if (!error) localStorage.removeItem(`cravio-seen-${projectId}`);
    }, 800);
  }
  useEffect(() => { if (chatVisible) markSeen(); }, [chatVisible, assistantCount]);

  // The preview's room on screen, so framed and fixed-size previews fill it exactly.
  const [stageBox, setStageBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = previewBoxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const w = Math.round(e.contentRect.width);
      const h = Math.round(e.contentRect.height);
      setStageBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    });
    ro.observe(el);
    return () => ro.disconnect();
    // The preview box appears once the creation has code (and again after a canvas view).
  }, [!!project?.code, canvasView]); // eslint-disable-line react-hooks/exhaustive-deps
  // Gone, not ours, or a broken link. A passing network error on a later refetch keeps the creation.
  if ((isError && (!project || isNotFoundError(projectError))) || (!project && !isLoading)) return <CreationNotFound />;
  if (!project) return <BoltLoader label={t("טוען…")} className="min-h-[70dvh] p-12" />;

  const shareUrl = `${SITE_ORIGIN}/s/${encodeURIComponent(project.share_id)}`;
  const publishUrl = project.publish_slug ? `${SITE_ORIGIN}/p/${project.publish_slug}` : "";

  return (
    <div
      className="fixed inset-x-0 flex w-full max-w-full flex-col overflow-hidden overscroll-none"
      // Exactly the visible area: with the keyboard open, the prompt bar sits right on it.
      style={{ top: "var(--app-vtop, 0px)", height: "var(--app-vh, 100dvh)" }}
    >
      {snowBurst > 0 && <SnowBurst key={snowBurst} onDone={endSnowBurst} />}
      {/* Top bar: one quiet row. Everything about the project lives in the menu on its name. */}
      <header className="flex min-w-0 shrink-0 flex-nowrap items-center gap-1.5 border-b border-white/10 bg-[#0b0816]/80 px-2 py-1.5 shadow-[0_10px_30px_-18px_rgba(168,85,247,.6)] backdrop-blur-xl sm:gap-2 sm:p-2.5">
        <Link to="/projects" aria-label={bc.back} title={bc.back} className="lux-btn shrink-0 max-sm:!px-2.5">
          <span aria-hidden>{dir === "rtl" ? "→" : "←"}</span> <span className="max-sm:sr-only">{bc.back}</span>
        </Link>
        {nameDraft !== null ? (
          <input autoFocus value={nameDraft} onChange={(e) => setNameDraft(e.target.value)}
            aria-label={bc.rename}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setNameDraft(null); }}
            onBlur={() => { if (nameDraft && nameDraft !== project.name) updateMut.mutate({ id: project.id, name: nameDraft }); setNameDraft(null); }}
            className="min-w-0 flex-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 font-display text-base outline-none focus:border-purple-400/60" />
        ) : (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden lg:min-w-min lg:overflow-visible" data-note="phones: the name shrinks and truncates so every button stays on screen">
            <LuxMenu
              dir={dir}
              title
              label={project.name === "יצירה חדשה" ? t("יצירה חדשה") : project.name}
              tip={bc.projectMenu}
              icon={null}
              items={(() => {
                // Three short groups with small headings; the screen map only when the header lacks its switch.
                const pm = PROJECT_MENU_COPY[lang] ?? PROJECT_MENU_COPY.en;
                const all: Record<ProjectMenuId, Omit<LuxMenuItem, "id">> = {
                  rename: { icon: <Pencil size={16} />, label: bc.rename, onSelect: () => setNameDraft(project.name) },
                  details: { icon: <Info size={16} />, label: bc.details, onSelect: () => setDetailsOpen(true) },
                  time: { icon: <History size={16} />, label: bc.timeMachine, onSelect: () => setTimeOpen(true), disabled: !project.code },
                  rules: { icon: <ScrollText size={16} />, label: projectRules.rules ? bc.rulesActive : bc.rules, onSelect: () => setRulesOpen(true), active: !!projectRules.rules },
                  hub: { icon: <Sparkles size={16} />, label: bc.hub, onSelect: () => setHubOpen(true), disabled: !project.code },
                  // The toolbox: sounds, "Make it alive" and the rest, in one window.
                  tools: { icon: <Wand2 size={16} />, label: bc.powerTools, onSelect: () => { setToolsTab("sfx"); setToolsOpen(true); }, disabled: !project.code },
                  learn: { icon: <GraduationCap size={16} />, label: LEARN_COPY[lang].title, active: learnOn, onSelect: () => { writeBuildLearn(!learnOn); toast.success(`${LEARN_COPY[lang].title} · ${learnOn ? "OFF" : "ON"}`); } },
                  brand: { icon: <Palette size={16} />, label: BRAND_KIT_COPY[lang].title, badge: featureProMark("brandKit", myCredits?.isPro) ? "PRO" : undefined, onSelect: () => (canUseFeature("brandKit", myCredits?.isPro) ? setBrandOpen(true) : openCreditPlans({ mode: "plans" })), disabled: !project.code },
                  teaser: { icon: <Video size={16} />, label: TEASER_COPY[lang].title, badge: featureProMark("teaserVideo", myCredits?.isPro) ? "PRO" : undefined, onSelect: () => (canUseFeature("teaserVideo", myCredits?.isPro) ? setTeaserOpen(true) : openCreditPlans({ mode: "plans" })), disabled: !project.code },
                  screens: { icon: <Layers size={16} />, label: canvasCopy(lang).multi, onSelect: () => setScreenView(screenView === "canvas" ? "single" : "canvas"), active: screenView === "canvas" },
                  native: { icon: <Smartphone size={16} />, label: bc.appStores, onSelect: () => setNativeOpen(true), disabled: !project.code },
                };
                return projectMenuLayout({ screens: !!(controls.inspect && project.code) }).flatMap((g, gi) =>
                  g.ids.map((id, i) => ({ id, ...all[id], ...(i === 0 ? { heading: pm.groups[g.group], divider: gi > 0 } : {}) })),
                );
              })()}
            />
            {/* Phones: no room beside back, name, voice and Share & Publish. */}
            <span className="hidden shrink-0 sm:inline-flex">
              <StudioBadge studio={studio} canvas={previewCanvas} lang={studioLang} dir={dir} copy={sCopy} onConvert={convertTo} />
            </span>
          </div>
        )}
        {!isPhone && project.code && (
          <button
            type="button"
            onClick={() => showChat(chatHidden)}
            aria-pressed={!chatHidden}
            aria-label={chatHidden ? bc.showChat : bc.hideChat}
            title={chatHidden ? bc.showChat : bc.hideChat}
            className="lux-btn relative shrink-0 !px-2.5"
          >
            {(() => {
              // The chat sits at the start of the row: the right edge in RTL, the left in LTR.
              const Icon = dir === "rtl" ? (chatHidden ? PanelRightOpen : PanelRightClose) : chatHidden ? PanelLeftOpen : PanelLeftClose;
              return <Icon size={16} />;
            })()}
            {chatHidden && unread > 0 && (
              <span aria-hidden className="absolute -top-1 -end-1 grid h-4 min-w-4 place-items-center rounded-full bg-cyan-400 px-1 text-[10px] font-bold text-black shadow-[0_0_8px_rgba(34,211,238,.9)]">{unread}</span>
            )}
          </button>
        )}
        {project.code && !isPhone && (
          <SlidingPill
            label={spc.views}
            value={mainView(view)}
            onChange={setView}
            options={viewsFor(false).map((id) => ({ id: id as "preview" | "code", label: id === "code" ? spc.code : spc.preview, icon: id === "code" ? <Code2 size={14} /> : <MonitorSmartphone size={14} /> }))}
          />
        )}
        {/* Who is editing with you (the invite itself is in Share & publish). */}
        <OwnerCollab projectId={projectId} open={collabOpen} onOpenChange={setCollabOpen} onBuild={(text) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true }))} />
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          title={liveVoiceCopy(lang).subtitle}
          aria-label={liveVoiceCopy(lang).button}
          className="lux-btn lux-cyan shrink-0 max-sm:!px-2.5"
        >
          <AudioLines size={15} /> <span className="max-xl:hidden">{liveVoiceCopy(lang).button}</span>
        </button>
        <LuxMenu
          dir={dir}
          accent
          compact
          label={bc.sharePublish}
          tip={bc.sharePublishTip}
          icon={<Globe size={15} />}
          items={[
            { id: "share", icon: <Share2 size={16} />, label: bc.share, onSelect: () => setShareOpen(true) },
            { id: "publish", icon: <Rocket size={16} />, label: project.is_published ? bc.published : bc.publish, onSelect: () => setLaunchOpen(true), disabled: !project.code, active: !!project.is_published },
          ]}
        />
      </header>

      {/* Phones: one full-height view at a time, switched by the neon sliding pill. */}
      {project.code && isPhone && (
        <div className="kb-hide flex shrink-0 overflow-x-auto px-2 pt-2 scrollbar-none">
          <SlidingPill
            className="mx-auto"
            size="lg"
            label={spc.views}
            value={view}
            onChange={setView}
            options={viewsFor(true).map((id) => ({
              id,
              label: id === "preview" ? spc.preview : id === "code" ? spc.code : spc.stream,
              icon: id === "preview" ? <MonitorSmartphone size={16} /> : id === "code" ? <Code2 size={16} /> : <PenLine size={16} />,
              ...(id === "stream" && unread > 0 ? { badge: unread, badgeLabel: spc.unread(unread) } : {}),
            }))}
          />
        </div>
      )}

      {/* The workspace: build stream + preview/code, each pane full height. */}
      {/* Bottom clearance: the iPhone home bar never sits on a game's or studio's bottom controls. */}
      <main className="min-h-0 flex-1 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-3 sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <SplitPane
          split={!isPhone}
          rtl={dir === "rtl"}
          ratio={splitRatio}
          onRatio={setSplitRatio}
          onRatioDone={(r) => saveRatio(r, window.localStorage)}
          resizeLabel={spc.resize}
          hideSide={isPhone ? !!project.code && view !== "stream" : chatHidden && !!project.code}
          hidePreview={isPhone && (!project.code || view === "stream")}
          side={
            <div className="flex h-full min-h-0 flex-col overflow-hidden sm:rounded-2xl sm:border sm:border-foreground/10 sm:bg-white/60 sm:shadow-[0_8px_30px_-12px_rgba(124,58,237,.25)] dark:sm:bg-[#0d0914]/70 dark:sm:shadow-[inset_0_1px_0_rgba(255,255,255,.05)] sm:backdrop-blur-xl">
              {!project.code && isPhone && (
                <div className="shrink-0 pt-2">
          <div className="flex h-full flex-col items-center justify-center px-6 pb-2 text-center">
            <div className="text-5xl animate-floaty">{studio === "apps" ? "🎨" : STUDIO_LABELS[studio].emoji}</div>
            <h2 className="mt-4 text-2xl font-display">{sCopy.empty[studio].title}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{sCopy.empty[studio].body}</p>
            {previewCanvas && <p className="mt-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></p>}
          </div>
                </div>
              )}
              <BuildStream
                lang={lang}
                projectId={project.id}
                messages={withAsk(readStream(project.advisory_chat, project.prompts_history))}
                running={building ? (job.running?.prompt ?? "") : serverBuilding ? "" : null}
                onQuote={(text) => { setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 })); toast(quickCopy(lang).msg.quoted, { duration: 1400 }); }}
                onEditPrompt={(text) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1 }))}
                onReuseImage={(img) => setSeed((p) => ({ text: "", n: (p?.n ?? 0) + 1, attachments: [img], keepText: true }))}
                {...(building && job.running?.attachments.some((a) => a.mime.startsWith("image/")) ? { runningImages: job.running.attachments.filter((a) => a.mime.startsWith("image/")) } : {})}
                {...(building && !serverBuilding ? { onStop: cancelGen } : {})}
                {...(building || serverBuilding ? {} : { onRetryPrompt: (text: string) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true })) })}
                onBuildOffer={(text) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit: true }))}
                learnCode={project.code ?? ""}
                progress={progressCard}
                footer={
                  <div className="space-y-2">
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
              </div>
              <ol className="relative max-h-32 space-y-1.5 overflow-y-auto overscroll-contain">
                {job.queue.map((q, i) => (
                  <li key={q.id} className="group flex items-center gap-2.5 rounded-xl border border-white/[.06] bg-black/20 px-2.5 py-2 transition hover:border-purple-300/30 hover:bg-white/[.05]">
                    <span aria-hidden className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${i === 0 ? "bg-gradient-to-br from-purple-500 to-cyan-400 text-white shadow-[0_0_10px_rgba(168,85,247,.6)]" : "border border-white/10 bg-white/5 text-white/50"}`}>{i === 0 ? <Zap size={12} className="animate-pulse" /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}</span>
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
          {/* Build progress and errors live in the chat card under the request (BuildProgressCard). */}
          <PromptBar
            planMode
            placeholder={project.code ? t("מה תרצה לשנות או להוסיף?") : undefined}
            onAsk={ask}
            loading={building || serverBuilding}
            onCancel={serverBuilding ? undefined : cancelGen}
            seed={seed}
            onSubmit={(prompt, attachments, tier, engine, opts) => {
              if (serverBuilding) {
                toast(t("קרביו עדיין מסיים את היצירה, רגע…"));
                return;
              }
              start({ prompt, attachments, tier, engine, ...(opts?.planned ? { planned: true } : {}) });
            }}
          />
                  </div>
                }
              />
            </div>
          }
        >
          {project.code ? (
            <>
        {canvasView ? (
          <MultiScreenCanvas
            lang={lang}
            dir={dir}
            projectId={project.id}
            code={project.code}
            version={project.updated_at}
            height="100%"
            onSeed={(text, submit) => setSeed((p) => ({ text, n: (p?.n ?? 0) + 1, submit }))}
            onLinked={() => void qc.invalidateQueries({ queryKey: ["project", projectId] })}
          />
        ) : project.code ? (
          <div className={fullscreen ? "fixed inset-0 z-[70] flex flex-col bg-background" : `${view === "code" ? "hidden" : "flex"} h-full min-h-0 flex-col gap-2`}>
            {isPhone && !fullscreen && shownProgress && progressViewNow && !phoneLineDone && (
              <BuildProgressLine view={progressViewNow} kind={shownProgress.kind} lang={lang} dir={dir} />
            )}
            {/* Preview tools sit above the creation, never on it. */}
            <div className={fullscreen ? "absolute inset-x-0 top-3 z-20 flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1.5 px-3" : "flex min-w-0 max-w-full shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1.5 lg:flex-nowrap"}>
              <PreviewAddressBar
                lang={lang}
                dir={dir}
                showDevices={controls.devices}
                device={effectiveDevice}
                onDevice={setDevice}
                screens={screenMap.screens}
                activeScreen={activeScreen}
                onScreen={(id) => {
                  setPreviewScreen(id);
                  setReloadN((n) => n + 1);
                }}
                onRefresh={() => {
                  // Like a browser's refresh: the screen on show stays.
                  setPreviewScreen(activeScreen);
                  setReloadN((n) => n + 1);
                }}
                onCopyLink={() => {
                  const bc2 = browserCopy(lang);
                  const link = publishUrl && project.is_published ? publishUrl : project.share_permission !== "none" ? shareUrl : "";
                  if (!link) {
                    toast(bc2.shareFirst);
                    setShareOpen(true);
                    return;
                  }
                  navigator.clipboard.writeText(link).then(() => toast.success(bc2.copied), () => toast.error(t("שגיאה")));
                }}
                onPopOut={isGuardedStudio(studio) && myCredits?.isPro !== true ? undefined : () => {
                  const html = popoutHtml(project.code ?? "", project.name);
                  const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
                  const w = window.open(url, "_blank");
                  if (!w) toast.error(browserCopy(lang).popBlocked);
                  setTimeout(() => URL.revokeObjectURL(url), 60_000);
                }}
                shortcuts={shortcuts}
              />
              {/* Free small changes (title, color, size) without the AI; web creations only. */}
              {controls.inspect && project.code && (
                <QuickTweakPanel
                  lang={lang}
                  dir={dir}
                  code={project.code}
                  onPreview={setTweakCode}
                  onSave={async (tweaks) => {
                    const r = await quickTweakFn({ data: { id: projectId, tweaks } });
                    await qc.invalidateQueries({ queryKey: ["project", projectId] });
                    return r.saved;
                  }}
                />
              )}
              <ScanCompare projectId={projectId} code={project.code ?? ""} />
              {(previewCanvas || pickingNow) && (
                <PreviewFloatingControls
                  lang={lang}
                  dir={dir}
                  showDevices={false}
                  device={effectiveDevice}
                  onDevice={setDevice}
                  picking={pickingNow}
                  onTogglePick={togglePick}
                  shortcuts={shortcuts}
                  extra={previewCanvas ? <>📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></> : undefined}
                />
              )}
                <CanvasDock
                inline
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
                shortcuts={shortcuts}
                onShortcuts={(on) => { setShortcuts(on); saveShortcuts(on); }}
                theme={previewTheme}
                onTheme={(th) => { setPreviewTheme(th); savePreviewTheme(th); }}
                magic={controls.magic ? { state: magicNow, busy: magicMut.isPending, onAction: (kind) => magicMut.mutate(kind) } : undefined}
              />
            </div>
            <div ref={previewBoxRef} className={`relative flex min-h-0 min-w-0 flex-1 justify-center overflow-hidden ${fullscreen ? "pt-24 sm:pt-14" : ""}`}>
              {/* The frame keeps the preview's size; the marks sit on it. */}
              <div
                className={`relative preview-stage rounded-2xl border border-white/10 ${previewFrameBg(previewTheme)} ${previewCanvas ? "" : "h-full"} transition-all`}
                style={previewCanvas ? {
                  // Exactly the canvas shape, as large as fits the screen.
                  aspectRatio: `${previewCanvas.w} / ${previewCanvas.h}`,
                  height: fullscreen || !stageBox.h
                    ? `min(calc(100dvh - 5rem), calc((100vw - 2rem) * ${(previewCanvas.h / previewCanvas.w).toFixed(4)}))`
                    : `${Math.floor(Math.min(stageBox.h, stageBox.w * (previewCanvas.h / previewCanvas.w)))}px`,
                  width: "auto",
                  flexShrink: 0,
                } : {
                  width: "100%",
                  maxWidth: deviceMaxWidth(effectiveDevice),
                  flexShrink: 0,
                }}
              >
                <iframe
                  ref={iframeRef}
                  // The key and the page never depend on picking or marking: those hooks are always
                  // there, idle until a message turns them on, so toggling them never resets the creation.
                  key={builderPreviewKey(project.updated_at, previewTheme, reloadN)}
                  title="preview"
                  onLoad={(e) => {
                    if (creationStore.ready) setFrameLoaded(builderPreviewKey(project.updated_at, previewTheme, reloadN));
                    if (pickingRef.current) e.currentTarget.contentWindow?.postMessage(pickCommand(true), "*");
                  }}
                  srcDoc={!creationStore.ready ? undefined : builderPreviewDoc(previewTheme, tweakCode ?? project.code ?? "", storageHook(`build:${projectId}`, creationStore.seed) + (screenMap.screens.length > 1 ? screenReportHook(screenMap.screens.map((x) => x.id), screenMap.marked) + (previewScreen && screenMap.screens.some((x) => x.id === previewScreen) ? showScreenHook(previewScreen, screenMap.screens.map((x) => x.id), screenMap.marked) : "") : ""))}
                  sandbox="allow-scripts allow-forms allow-modals allow-popups allow-pointer-lock allow-downloads"
                  style={{ colorScheme: previewTheme === "auto" ? undefined : previewTheme }}
                  // Fades in once the creation has loaded, over a quiet background (no white flash).
                  className={`block h-full w-full rounded-2xl transition-opacity duration-200 ${previewFrameBg(previewTheme)} ${frameLoaded === builderPreviewKey(project.updated_at, previewTheme, reloadN) ? "opacity-100" : "opacity-0"}`}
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
                    onDownload={() => void downloadMarks()}
                    downloading={downloadingMarks}
                  />
                )}
                {pinned && pickingNow && (
                  <PinpointPopover lang={lang} dir={dir} pick={pinned} onClose={() => closePinRef.current()} onSubmit={submitPin} />
                )}
              </div>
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
              {codeSeen && (
                <div className={`${view === "code" && !fullscreen ? "flex" : "hidden"} h-full min-h-0 flex-col`}>
                  <CodeWorkbench
                    className="h-full"
                    code={project.code ?? ""}
                    lang={lang}
                    isPro={myCredits?.isPro === true}
                    onSave={saveCode}
                    onUpgrade={() => openCreditPlans({ mode: "plans" })}
                  />
                </div>
              )}
            </>
          ) : (
            <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d0914]/60 backdrop-blur-xl">
          <div className="flex h-full flex-col items-center justify-center p-6 text-center">
            <div className="text-6xl animate-floaty">{studio === "apps" ? "🎨" : STUDIO_LABELS[studio].emoji}</div>
            <h2 className="mt-4 text-2xl font-display">{sCopy.empty[studio].title}</h2>
            <p className="mt-2 max-w-md text-muted-foreground">{sCopy.empty[studio].body}</p>
            {previewCanvas && <p className="mt-3 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold">📐 <CanvasSize canvas={previewCanvas} lang={studioLang} /></p>}
          </div>
            </div>
          )}
        </SplitPane>
      </main>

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
                <button onClick={() => { setDetailsOpen(false); setTimeOpen(true); }} className="lux-btn lux-accent !py-2 text-sm">{t("🕘 גרסאות")}</button>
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

      <ProjectRulesModal
        projectId={projectId}
        open={rulesOpen}
        onClose={() => setRulesOpen(false)}
        rules={projectRules.rules}
        onSaved={projectRules.setRules}
      />

      <FirstTour lang={lang} dir={dir} />
      {project.code && (
        <BrandKitDialog open={brandOpen} onClose={() => setBrandOpen(false)} lang={lang} dir={dir} code={project.code} onSave={saveCode} />
      )}
      <TeaserRecorderDialog open={teaserOpen} onClose={() => setTeaserOpen(false)} lang={lang} dir={dir} name={project.name} target={previewBoxRef} />

      {launchOpen && (
        <PublishLaunchpad
          project={project}
          onClose={() => setLaunchOpen(false)}
          // Quality-check issues go to the free audit fix (the same pipeline as "Fix to 100").
          onFix={(prompt) => {
            setLaunchOpen(false);
            start({ prompt: "auto-fix", attachments: [], tier: "fast", autoFixErrors: prompt.slice(0, 3900) });
          }}
          // A published creation always gets a real in-game picture (an uploaded cover still shows first).
          onPublished={() => {
            if (!project.code || !canThumbnail(project.code) || !project.owner_id) return;
            thumbCode.current = project.code;
            void refreshThumbnail(project.code, project.owner_id, projectId, (url) => thumbFn({ data: { projectId, url } })).then((url) => {
              if (url) void qc.invalidateQueries({ queryKey: ["published-games"] });
            });
          }}
        />
      )}
      {hubOpen && (
        <ProjectCapabilitiesDrawer
          project={{ id: project.id, owner_id: project.owner_id, name: project.name, code: project.code ?? "", is_published: !!project.is_published, publish_slug: project.publish_slug ?? null, updated_at: project.updated_at, versions: (project as { versions?: unknown }).versions, prompts_history: (project as { prompts_history?: unknown }).prompts_history }}
          sim={sim}
          simRunning={simRunning}
          onClose={() => setHubOpen(false)}
          onRunAudit={() => void playtest(project.code ?? "", false)}
          onInstantFix={async (code) => (await saveCode(code)).saved}
          onFix={async (prompt) => {
            // The audit's "Fix to 100" is always free; other fixes use the daily free fixes.
            if (!prompt.startsWith(AUDIT_FIX_HEADER) && fixes && fixes.remaining <= 0 && !(await cravioConfirm(t("ניצלת את 3 התיקונים החינמיים להיום. תיקון זה יעלה קרדיט אחד. להמשיך?")))) return;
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
          initial={toolsTab}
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
            <button onClick={togglePublish} disabled={!project.code && !project.is_published} className="lux-btn mt-4 w-full lux-accent !py-2 text-sm disabled:opacity-50">{project.is_published ? t("בטל פרסום") : t("🚀 פרסם")}</button>
            <button
              type="button"
              onClick={() => { setShareOpen(false); setCollabOpen(true); }}
              className="lux-btn mt-3 w-full !py-2 text-sm"
            >
              <Users size={15} /> {(PROJECT_MENU_COPY[lang] ?? PROJECT_MENU_COPY.en).shareToEdit}
            </button>
            <CloudSaveSettings projectId={project.id} />
            {link && (
              <div className="mt-5">
                <ShareSheetBody url={link} name={project.name} creatorId={project.owner_id} />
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
        onToggleStar={async (versionId) => {
          try {
            await favFn({ data: { projectId, versionId } });
            await qc.invalidateQueries({ queryKey: ["project", projectId] });
            return true;
          } catch (e) {
            const msg = e instanceof Error ? e.message : "";
            toast.error(msg.includes("FAV_LIMIT") ? tmCopy(lang).starLimit : msg || t("שגיאה"));
            return false;
          }
        }}
      />

    </div>
  );
}


