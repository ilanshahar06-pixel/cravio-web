import { PaperScanSheet } from "@/components/scan/PaperScanSheet";
import { useEscape } from "@/hooks/useEscape";
import { LARGE_FILE_COPY, PROMPT_ATTACH_ACCEPT } from "@/lib/large-files";
import { PrepTile, useFilePrep } from "@/components/FilePrep";
import { DropOverlay, useWindowFileDrop } from "@/components/DropOverlay";
import type { BarAttachment } from "@/lib/attach-file";
import { RECORD_COPY, useShowAndTell } from "@/components/ShowAndTell";
import { scanCopy } from "@/lib/scan/scan";
import { GLASS_CHIP, GLASS_ICON_CHIP, PLAN_CHIP, PLAN_CHIP_ON } from "@/components/builder/glass-chip";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyCredits } from "@/lib/credits.functions";
import { readUiPrefs } from "@/lib/ui-prefs";
import { toast } from "sonner";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { AttachmentChip, Composer } from "@/components/Composer";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Zap, Brain, Plus, MessageCircle, SlidersHorizontal, ScanLine, Wand2, MonitorPlay } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { playSystemSound } from "@/lib/sound";
import { usePromptWand } from "@/components/PromptWand";
import { useOnline } from "@/components/offline/useOnline";
import { browserStore, clearDraft, readDraft, saveDraft } from "@/lib/time-machine/offline";
import { draftToOffer, keepDraft } from "@/lib/offline-drafts";
import { DraftChip } from "@/components/offline/DraftChip";
import { tmCopy } from "@/lib/time-machine/copy";
import { useI18n, type Lang } from "@/lib/i18n";
import type { EngineId } from "@/lib/engines";
import { VisualAnnotationModal } from "@/components/media/VisualAnnotationModal";
import { PlanSheet } from "@/components/PlanSheet";
import { markupCopy, planCopy } from "@/lib/markup/copy";
import { markedName, markupNote } from "@/lib/markup/markup";
import { MIN_PLAN_INPUT, type BuildPlan } from "@/lib/markup/plan";
import { planBuild } from "@/lib/markup/plan.functions";
import { CHAT_IMAGE_COPY } from "@/lib/chat-images";
import { localized } from "@/lib/langs";

export type Attachment = BarAttachment;
export type ModelTier = "fast" | "smart" | "pro";


const TIERS = [
  { id: "fast" as const, icon: Zap, label: "Cravio Core", desc: "יצירה מהירה למשחקים ואפליקציות פשוטות", premium: false },
  { id: "smart" as const, icon: Brain, label: "Cravio Turbo", desc: "מודל חזק יותר, תוצאה מדויקת ומפורטת", premium: true },
];

/** The options menu of the builder prompt bar (model, plan first, sketch). */
export const OPTIONS_COPY: Record<Lang, { options: string; model: string; mode: string; ask: string; askDesc: string; askChip: string; askPlaceholder: string }> = localized({
  he: { options: "אפשרויות יצירה", model: "מודל", mode: "מצב", ask: "ייעוץ", askDesc: "שאלות ורעיונות על היצירה, בלי לשנות אותה. חינם.", askChip: "ייעוץ", askPlaceholder: "שאל את קרביו על היצירה…" },
  en: { options: "Build options", model: "Model", mode: "Mode", ask: "Advice", askDesc: "Questions and ideas about the creation, without changing it. Free.", askChip: "Advice", askPlaceholder: "Ask Cravio about your creation…" },
  ar: { options: "خيارات الإنشاء", model: "النموذج", mode: "الوضع", ask: "استشارة", askDesc: "أسئلة وأفكار حول الإبداع دون تغييره. مجانًا.", askChip: "استشارة", askPlaceholder: "اسأل Cravio عن إبداعك…" },
  ru: { options: "Параметры создания", model: "Модель", mode: "Режим", ask: "Совет", askDesc: "Вопросы и идеи о творении, без его изменения. Бесплатно.", askChip: "Совет", askPlaceholder: "Спросите Cravio о вашем творении…" },
  es: { options: "Opciones de creación", model: "Modelo", mode: "Modo", ask: "Consulta", askDesc: "Preguntas e ideas sobre la creación, sin cambiarla. Gratis.", askChip: "Consulta", askPlaceholder: "Pregúntale a Cravio sobre tu creación…" },
});

/** Smart estimate of generation time based on how complex the request looks. */
export function estimateSeconds(prompt: string, tier: ModelTier, attachments = 0): number {
  const p = prompt.toLowerCase();
  let s = tier === "fast" ? 8 : tier === "smart" ? 25 : 60;
  const heavy = /משחק|דשבורד|חנות|game|dashboard|shop|store|3d|לוח|מערכת|app|אפליקציה|juego|игр|لعبة/;
  const small = /צבע|טקסט|גודל|כפתור|color|text|size|button|font|תקן|fix/;
  if (heavy.test(p)) s += tier === "fast" ? 8 : 18;
  else if (small.test(p) && p.length < 80) s -= tier === "fast" ? 2 : 8;
  s += Math.min(10, Math.floor(p.length / 60));
  if (tier !== "fast" && /תמונ|image|photo|picture|صور|изображ|imagen/.test(p)) s += 20;
  s += attachments * 3;
  return Math.max(5, s);
}

export function PromptBar({
  onSubmit,
  loading,
  onCancel,
  placeholder,
  seed,
  draftScope,
  planMode = false,
  onAsk,
}: {
  /**
   * Text (and optionally an engine and files) to put in the bar; a new n applies it again.
   * With submit, it is sent right away, as if the person pressed send.
   */
  seed?: { text: string; n: number; engine?: EngineId; attachments?: Attachment[]; submit?: boolean; keepText?: boolean };
  onSubmit: (prompt: string, atts: Attachment[], tier: ModelTier, engine: EngineId, opts?: { planned?: boolean }) => Promise<void> | void;
  loading?: boolean;
  onCancel?: () => void;
  placeholder?: string;
  /** Where the unsent text is kept on the device (defaults to the page's path). */
  draftScope?: string;
  /** Offer "Plan first": a free roadmap and questions before the build. */
  planMode?: boolean;
  /** Offers the Advice mode: questions answered in the conversation, nothing is built. */
  onAsk?: (prompt: string, atts: Attachment[]) => void;
}) {
  const { t, lang, dir } = useI18n();
  const online = useOnline();
  const scopeRef = useRef<string | null>(null);
  if (scopeRef.current === null) scopeRef.current = draftScope ?? (typeof window === "undefined" ? "/" : window.location.pathname);
  const oc = OPTIONS_COPY[lang] ?? OPTIONS_COPY.en;
  // Advice mode: the next messages are questions, answered for free without building.
  const [askOn, setAskOn] = useState(false);
  const asking = askOn && !!onAsk;
  const ph = asking ? oc.askPlaceholder : placeholder ?? t("מה תרצה לבנות היום עם קרביו?");
  const [value, setValue] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [tier, setTier] = useState<ModelTier>("fast");
  const [engine, setEngine] = useState<EngineId>("auto");
  const seedState = useRef({ atts, tier });
  seedState.current = { atts, tier };
  // Offline safeguard: the unsent prompt is kept on the device and comes back after a reload.
  // A draft left from before is offered back (Restore / Discard), never pasted in silently.
  const [offer, setOffer] = useState<string | null>(null);
  const draftChecked = useRef(false);
  useEffect(() => {
    draftChecked.current = true;
    setOffer(draftToOffer(browserStore(), scopeRef.current ?? "/", ""));
  }, []);
  useEffect(() => {
    if (!draftChecked.current || (offer !== null && !value.trim())) return;
    const id = setTimeout(() => keepDraft(browserStore() as Storage | null, scopeRef.current ?? "/", value), 250);
    return () => clearTimeout(id);
  }, [value, offer]);
  const wasOffline = useRef(false);
  useEffect(() => {
    if (!online) { wasOffline.current = true; return; }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    const draft = readDraft(browserStore(), scopeRef.current ?? "/");
    if (draft) {
      setValue((v) => v || draft);
      toast(tmCopy(lang).draftRestored);
    }
  }, [online]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!seed) return;
    if (seed.keepText) {
      // "Attach again": adds the pictures and leaves the draft exactly as it is.
      const cur = seedState.current.atts;
      const add = (seed.attachments ?? []).filter((a) => !cur.some((c) => c.dataUrl === a.dataUrl && c.path === a.path));
      const ic = CHAT_IMAGE_COPY[lang] ?? CHAT_IMAGE_COPY.en;
      if (cur.length + add.length > 6) toast(ic.full);
      else if (add.length) toast.success(ic.attached, { duration: 1400 });
      setAtts([...cur, ...add].slice(0, 6));
      setTimeout(() => taRef.current?.focus({ preventScroll: true }), 30);
      return;
    }
    const files = [...seedState.current.atts, ...(seed.attachments ?? [])].slice(0, 6);
    if (seed.submit && seed.text.trim() && navigator.onLine) {
      void run(seed.text.trim(), files, seedState.current.tier);
      return;
    }
    setValue(seed.text);
    if (seed.attachments?.length) setAtts(files);
    if (seed.engine) setEngine(seed.engine);
    setTimeout(() => { const el = taRef.current; if (el) { el.focus(); el.setSelectionRange(seed.text.length, seed.text.length); } }, 30);
  }, [seed?.n]);
  const [tierOpen, setTierOpen] = useState(false);
  // The options menu opens outside the chip slider, fixed above its button.
  useEscape(tierOpen, () => setTierOpen(false));
  const tierBtnRef = useRef<HTMLButtonElement>(null);
  const [tierPos, setTierPos] = useState<{ bottom: number; left: number } | null>(null);
  useLayoutEffect(() => {
    if (!tierOpen) return;
    const place = () => {
      const r = tierBtnRef.current?.getBoundingClientRect();
      if (!r) return;
      const w = Math.min(272, window.innerWidth - 16);
      setTierPos({ bottom: window.innerHeight - r.top + 8, left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) });
    };
    place();
    addEventListener("resize", place);
    addEventListener("scroll", place, true);
    return () => { removeEventListener("resize", place); removeEventListener("scroll", place, true); };
  }, [tierOpen]);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const creditsFn = useServerFn(getMyCredits);
  const { data: credits } = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => creditsFn(),
    staleTime: 10_000,
  });
  // Settings → "Default model": Turbo for Pro members who chose it, once credits are known.
  const modelPicked = useRef(false);
  useEffect(() => {
    if (modelPicked.current || credits?.isPro === undefined) return;
    modelPicked.current = true;
    if (credits.isPro && readUiPrefs().defaultModel === "smart") setTier("smart");
  }, [credits?.isPro]);

  // Big pictures, videos (all of them, with their words) and ZIPs (their code) are prepared on the device first.
  const filePrep = useFilePrep();
  async function handleFiles(files: FileList | File[] | null) {
    if (!files) return;
    await filePrep.prepare(Array.from(files), 6 - atts.length, (att) => setAtts((cur) => (cur.length < 6 ? [...cur, att] : cur)), atts);
  }

  async function run(prompt: string, currentAtts: Attachment[], useTier: ModelTier, opts?: { planned?: boolean }) {
    if (!navigator.onLine) {
      // Never lose a prompt to a dropped connection: keep it in the bar and on the device.
      setValue(prompt);
      saveDraft(browserStore(), scopeRef.current ?? "/", prompt);
      toast.error(tmCopy(lang).offlineSend);
      return;
    }
    setValue(""); setAtts([]); setOffer(null);
    clearDraft(browserStore(), scopeRef.current ?? "/");
    playSystemSound("send");
    try {
      await onSubmit(prompt, currentAtts, useTier, engine, opts);
    } finally {
      qc.invalidateQueries({ queryKey: ["my-credits"] });
    }
  }

  // Drawing on an attached image.
  const [marking, setMarking] = useState<number | null>(null);
  function saveMarks(i: number, dataUrl: string) {
    setAtts((cur) => cur.map((a, j) => (j === i ? { name: markedName(a.name), mime: "image/jpeg", dataUrl } : a)));
    const note = markupNote(lang);
    setValue((v) => (v.includes(note) ? v : v.trim() ? `${v.trim()}\n${note}` : note));
    setMarking(null);
    toast.success(markupCopy(lang).saved);
  }
  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
    const files = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    e.preventDefault();
    const dt = new DataTransfer();
    files.forEach((f, i) => dt.items.add(new File([f], f.name && f.name !== "image.png" ? f.name : `pasted-${Date.now()}-${i}.png`, { type: f.type })));
    void handleFiles(dt.files);
  }

  // Show and tell: record the screen and talk; the recording joins the message like any video.
  const talk = useShowAndTell((f) => {
    setValue((v) => (v.trim() ? v : RECORD_COPY[lang].prompt));
    void handleFiles([f]);
  });

  // Files dragged anywhere over the builder land in this message.
  const dropOver = useWindowFileDrop((f) => void handleFiles(f));

  const wand = usePromptWand(value, setValue);
  const [scanOpen, setScanOpen] = useState(false);
  // Plan first: a free roadmap before any credits are spent.
  const [planOn, setPlanOn] = useState(false);
  const [planning, setPlanning] = useState<{ prompt: string; atts: Attachment[]; tier: ModelTier; plan: BuildPlan | null; loading: boolean; failed: boolean } | null>(null);
  const planFn = useServerFn(planBuild);
  async function makePlan(prompt: string, currentAtts: Attachment[], useTier: ModelTier) {
    setPlanning({ prompt, atts: currentAtts, tier: useTier, plan: null, loading: true, failed: false });
    try {
      const plan = await planFn({ data: { prompt, lang } });
      setPlanning((p) => (p && p.prompt === prompt ? { ...p, plan, loading: false } : p));
    } catch {
      setPlanning((p) => (p && p.prompt === prompt ? { ...p, loading: false, failed: true } : p));
    }
  }

  async function submit() {
    const v = value.trim();
    // A file still being read would miss this message.
    if (!v || filePrep.prep) return;
    const currentAtts = atts;
    if (asking) {
      setValue(""); setAtts([]);
      clearDraft(browserStore(), scopeRef.current ?? "/");
      playSystemSound("send");
      onAsk?.(v, currentAtts);
      return;
    }
    if (planMode && planOn) {
      if (v.length < MIN_PLAN_INPUT) { toast(planCopy(lang).tooShort); return; }
      if (!navigator.onLine) { toast.error(tmCopy(lang).offlineSend); return; }
      void makePlan(v, currentAtts, tier);
      return;
    }
    await run(v, currentAtts, tier);
  }

  const activeTier = TIERS.find((x) => x.id === tier) ?? TIERS[0];
  const TierIcon = activeTier?.icon ?? Zap;

  return (
    <div>
      <DropOverlay show={dropOver} />
      {talk.ui}
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} accept={PROMPT_ATTACH_ACCEPT} />
      <DraftChip
        offer={offer}
        onRestore={() => { if (offer) setValue(offer); setOffer(null); }}
        onDiscard={() => { clearDraft(browserStore(), scopeRef.current ?? "/"); setOffer(null); }}
        className="mb-2"
      />
      <Composer
        value={value}
        onChange={setValue}
        onSubmit={() => void submit()}
        onPaste={onPaste}
        canSend={!!value.trim() && !filePrep.prep}
        placeholders={[ph]}
        textareaRef={taRef}
        onAttach={() => fileRef.current?.click()}
        onAttachFiles={(f) => void handleFiles(f)}
        attachAccept={PROMPT_ATTACH_ACCEPT}
        loading={loading}
        onStop={onCancel}
        files={atts.length > 0 || filePrep.prep ? <>{atts.map((a, i) => (
          <AttachmentChip key={`${a.name}-${i}`} name={a.name} mime={a.mime} image={a.mime.startsWith("image/") ? a.dataUrl : undefined} removeLabel={t("הסר קובץ")} onRemove={() => setAtts(atts.filter((_, j) => j !== i))} video={!!a.parts} videoId={a.video} {...(a.parts ? {} : { annotateLabel: markupCopy(lang).button, onAnnotate: () => setMarking(i) })} />
        ))}<PrepTile prep={filePrep.prep} /></> : undefined}
        queueButton={loading && value.trim() ? (
          <button type="button" onClick={() => void submit()} aria-label={t("הוסף לתור")} title={t("הוסף לתור")} className={GLASS_ICON_CHIP}><Plus className="h-5 w-5" /></button>
        ) : undefined}
        compact
        // + holds attach, scan a sketch and improve the idea: the row keeps +, mic, model, plan and send.
        plusActions={[
          { id: "talk", icon: <MonitorPlay className="text-cyan-600 dark:text-cyan-300" />, label: RECORD_COPY[lang].menu, onSelect: () => (atts.length < 6 ? talk.start() : toast.error(LARGE_FILE_COPY[lang].tooMuch)) },
          { id: "scan", icon: <ScanLine className="text-fuchsia-300" />, label: scanCopy(lang).button, onSelect: () => setScanOpen(true) },
          { id: "wand", icon: <Wand2 className="text-purple-700 dark:text-purple-300" />, label: wand.label, onSelect: () => void wand.run(), busy: wand.busy },
        ]}
        extra={
          <>
          {/* The options button holds the model and the Advice mode; plan sits beside it. Scan and wand live in +. */}
          <button ref={tierBtnRef} type="button" onClick={() => setTierOpen((v) => !v)} aria-expanded={tierOpen} aria-haspopup="menu"
            title={oc.options} aria-label={`${oc.options}: ${asking ? oc.ask : activeTier?.label}`}
            className={`${GLASS_CHIP} relative ${tierOpen ? "!border-purple-400/50 !text-white" : ""}`}>
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            {asking ? <MessageCircle className="h-4 w-4 shrink-0 text-cyan-300" /> : <TierIcon className="h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" />}
            <span>{asking ? oc.ask : activeTier?.label.replace(/^Cravio\s+/, "")}</span>
            <ChevronDown className={`h-3.5 w-3.5 shrink-0 opacity-70 transition-transform ${tierOpen ? "rotate-180" : ""}`} />
          </button>
          {asking && (
            <button type="button" aria-pressed title={oc.askDesc} onClick={() => setAskOn(false)} className={`${PLAN_CHIP} ${PLAN_CHIP_ON}`}>
              {oc.askChip} ✕
            </button>
          )}
          {planMode && !asking && (
            <button type="button" aria-pressed={planOn} title={planCopy(lang).chipTip} onClick={() => setPlanOn((v) => !v)}
              className={`${PLAN_CHIP} ${planOn ? PLAN_CHIP_ON : ""}`}>
              {planCopy(lang).chip}
            </button>
          )}
          {/* The wand's undo chip shows for a moment after the idea was improved. */}
          {wand.undoChip}
          </>
        }
      />
      {/* Portaled: a blurred panel around the composer would otherwise trap and hide the menu. */}
      {tierOpen && tierPos && typeof document !== "undefined" && createPortal(<>
        <div className="fixed inset-0 z-[60]" onClick={() => setTierOpen(false)} />
        <div role="menu" aria-label={oc.options} dir={dir}
          className="fixed z-[61] w-[17rem] max-w-[calc(100vw-1rem)] rounded-2xl border border-white/10 bg-background/80 p-1.5 shadow-[0_0_30px_-8px_rgba(168,85,247,0.3),0_18px_44px_-14px_rgba(91,33,182,.45)] backdrop-blur-2xl animate-in fade-in-0 slide-in-from-bottom-2"
          style={{ bottom: tierPos.bottom, left: tierPos.left }}>
          <div className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wide text-white/45">{oc.model}</div>
          {TIERS.map((ti) => <button type="button" role="menuitemradio" aria-checked={tier === ti.id} key={ti.id} onClick={() => {
            setTierOpen(false);
            if (ti.premium && !credits?.isPro) { openCreditPlans({ mode: "plans" }); return; }
            setTier(ti.id);
            setAskOn(false);
          }} className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-start transition hover:bg-white/10 ${tier === ti.id ? "bg-purple-500/15" : ""}`}>
            <ti.icon className="mt-0.5 h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">{ti.label}{ti.premium && credits?.isPro !== true && <span className="ms-2 text-xs text-accent">PRO</span>}</span><span className="block text-xs text-muted-foreground">{t(ti.desc)}</span></span>
            {tier === ti.id && <Check className="mt-0.5 h-4 w-4 shrink-0 text-purple-700 dark:text-purple-300 drop-shadow-[0_0_6px_rgba(168,85,247,.9)]" />}
          </button>)}
          {onAsk && (
            <>
              <div aria-hidden className="mx-2 my-1 h-px bg-white/10" />
              <div className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-white/45">{oc.mode}</div>
              <button type="button" role="menuitemcheckbox" aria-checked={askOn} onClick={() => { setAskOn((v) => !v); setTierOpen(false); setTimeout(() => taRef.current?.focus(), 30); }}
                className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-start transition hover:bg-white/10 ${askOn ? "bg-cyan-500/10" : ""}`}>
                <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
                <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">{oc.ask}</span><span className="block text-xs text-muted-foreground">{oc.askDesc}</span></span>
                <span aria-hidden className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition ${askOn ? "border-cyan-300/60 bg-cyan-400/30" : "border-white/15 bg-white/5"}`}>
                  <span className={`absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white transition-all ${askOn ? "start-[1.1rem] shadow-[0_0_8px_rgba(34,211,238,.9)]" : "start-0.5 opacity-60"}`} />
                </span>
              </button>
            </>
          )}
        </div>
      </>, document.body)}
      {scanOpen && (
        <PaperScanSheet
          onClose={() => setScanOpen(false)}
          onScan={(r) => {
            setScanOpen(false);
            // "Build the app" was pressed in the scanner: send right away, with any words already typed.
            const v = value.trim();
            void run(v ? `${v}\n\n${r.prompt}` : r.prompt, [...atts, r.attachment].slice(-6), tier);
          }}
        />
      )}
      {marking !== null && atts[marking] && createPortal(
        <VisualAnnotationModal lang={lang} dir={dir} src={atts[marking].dataUrl} onSave={(d) => saveMarks(marking, d)} onClose={() => setMarking(null)} />,
        document.body,
      )}
      {planning && createPortal(
        <PlanSheet
          lang={lang}
          dir={dir}
          prompt={planning.prompt}
          plan={planning.plan}
          loading={planning.loading}
          failed={planning.failed}
          onRetry={() => setPlanning(null)}
          onClose={() => { setValue((v) => v || planning.prompt); setPlanning(null); }}
          onApprove={(finalPrompt) => {
            const p = planning;
            setPlanning(null);
            setPlanOn(false);
            void run(finalPrompt, p.atts, p.tier, { planned: true });
          }}
        />,
        document.body,
      )}
      {loading && <div role="status" className="mx-auto mb-2 mt-3 flex w-fit max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs text-muted-foreground backdrop-blur-xl"><Zap className="h-3.5 w-3.5 shrink-0 animate-pulse text-primary" />{t("קרביו מכין את היצירה")}</div>}

    </div>
  );
}
