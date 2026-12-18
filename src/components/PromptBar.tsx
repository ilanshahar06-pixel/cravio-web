import { SketchScanButton } from "@/components/tools/SketchScanButton";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyCredits } from "@/lib/credits.functions";
import { toast } from "sonner";
import { openCreditPlans } from "@/lib/credit-plans-store";
import { AttachmentChip, Composer } from "@/components/Composer";
import { ChevronDown, Zap, Brain, Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { playSystemSound } from "@/lib/sound";
import { PromptWand } from "@/components/PromptWand";
import { useOnline } from "@/components/offline/useOnline";
import { browserStore, clearDraft, readDraft, saveDraft } from "@/lib/time-machine/offline";
import { tmCopy } from "@/lib/time-machine/copy";
import { useI18n } from "@/lib/i18n";
import type { EngineId } from "@/lib/engines";
import { VisualAnnotationModal } from "@/components/media/VisualAnnotationModal";
import { PlanSheet } from "@/components/PlanSheet";
import { markupCopy, planCopy } from "@/lib/markup/copy";
import { markedName, markupNote } from "@/lib/markup/markup";
import { MIN_PLAN_INPUT, type BuildPlan } from "@/lib/markup/plan";
import { planBuild } from "@/lib/markup/plan.functions";

export type Attachment = { name: string; mime: string; dataUrl: string };
export type ModelTier = "fast" | "smart" | "pro";

async function fileToDataUrl(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(f);
  });
}

const TIERS = [
  { id: "fast" as const, icon: Zap, label: "Cravio Core", desc: "יצירה מהירה למשחקים ואפליקציות פשוטות", premium: false },
  { id: "smart" as const, icon: Brain, label: "Cravio Turbo", desc: "מודל חזק יותר, תוצאה מדויקת ומפורטת", premium: true },
];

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
}: {
  /**
   * Text (and optionally an engine and files) to put in the bar; a new n applies it again.
   * With submit, it is sent right away, as if the person pressed send.
   */
  seed?: { text: string; n: number; engine?: EngineId; attachments?: Attachment[]; submit?: boolean };
  onSubmit: (prompt: string, atts: Attachment[], tier: ModelTier, engine: EngineId) => Promise<void> | void;
  loading?: boolean;
  onCancel?: () => void;
  placeholder?: string;
  /** Where the unsent text is kept on the device (defaults to the page's path). */
  draftScope?: string;
  /** Offer "Plan first": a free roadmap and questions before the build. */
  planMode?: boolean;
}) {
  const { t, lang, dir } = useI18n();
  const online = useOnline();
  const scopeRef = useRef<string | null>(null);
  if (scopeRef.current === null) scopeRef.current = draftScope ?? (typeof window === "undefined" ? "/" : window.location.pathname);
  const ph = placeholder ?? t("מה תרצה לבנות היום עם קרביו?");
  const [value, setValue] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [tier, setTier] = useState<ModelTier>("fast");
  const [engine, setEngine] = useState<EngineId>("auto");
  const seedState = useRef({ atts, tier });
  seedState.current = { atts, tier };
  // Offline safeguard: the unsent prompt is kept on the device and comes back after a reload.
  useEffect(() => {
    const draft = readDraft(browserStore(), scopeRef.current ?? "/");
    if (draft) setValue((v) => v || draft);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => saveDraft(browserStore(), scopeRef.current ?? "/", value), 250);
    return () => clearTimeout(id);
  }, [value]);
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
  // The chips scroll sideways, so the tier menu opens outside the slider, fixed above its chip.
  const tierBtnRef = useRef<HTMLButtonElement>(null);
  const [tierPos, setTierPos] = useState<{ bottom: number; left: number } | null>(null);
  useLayoutEffect(() => {
    if (!tierOpen) return;
    const place = () => {
      const r = tierBtnRef.current?.getBoundingClientRect();
      if (!r) return;
      const w = Math.min(240, window.innerWidth * 0.8);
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

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const next: Attachment[] = [...atts];
    for (const f of Array.from(files).slice(0, 6 - atts.length)) {
      if (f.size > 4 * 1024 * 1024) { toast.error(`${f.name}: ${t("עד 4MB לקובץ")}`); continue; }
      const dataUrl = await fileToDataUrl(f);
      next.push({ name: f.name, mime: f.type || "application/octet-stream", dataUrl });
    }
    setAtts(next);
  }

  async function run(prompt: string, currentAtts: Attachment[], useTier: ModelTier) {
    if (!navigator.onLine) {
      // Never lose a prompt to a dropped connection: keep it in the bar and on the device.
      setValue(prompt);
      saveDraft(browserStore(), scopeRef.current ?? "/", prompt);
      toast.error(tmCopy(lang).offlineSend);
      return;
    }
    setValue(""); setAtts([]);
    clearDraft(browserStore(), scopeRef.current ?? "/");
    playSystemSound("send");
    try {
      await onSubmit(prompt, currentAtts, useTier, engine);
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
    if (!v) return;
    const currentAtts = atts;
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
    <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void handleFiles(e.dataTransfer.files); }}>
      <input ref={fileRef} type="file" multiple hidden onChange={(e) => { void handleFiles(e.target.files); e.target.value = ""; }} accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" />
      <Composer
        value={value}
        onChange={setValue}
        onSubmit={() => void submit()}
        onPaste={onPaste}
        canSend={!!value.trim()}
        placeholders={[ph]}
        textareaRef={taRef}
        onAttach={() => fileRef.current?.click()}
        loading={loading}
        onStop={onCancel}
        files={atts.length > 0 ? atts.map((a, i) => (
          <AttachmentChip key={`${a.name}-${i}`} name={a.name} image={a.mime.startsWith("image/") ? a.dataUrl : undefined} removeLabel={t("הסר קובץ")} onRemove={() => setAtts(atts.filter((_, j) => j !== i))} annotateLabel={markupCopy(lang).button} onAnnotate={() => setMarking(i)} />
        )) : undefined}
        queueButton={loading && value.trim() ? (
          <button type="button" onClick={() => void submit()} aria-label={t("הוסף לתור")} title={t("הוסף לתור")} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-secondary/60 text-muted-foreground transition hover:border-primary/50 hover:text-foreground"><Plus className="h-5 w-5" /></button>
        ) : undefined}
        extra={
          <>
          <button ref={tierBtnRef} type="button" onClick={() => setTierOpen((v) => !v)} aria-expanded={tierOpen} aria-haspopup="menu"
            className="flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-3 text-sm text-muted-foreground backdrop-blur-xl transition hover:border-primary/50 hover:bg-white/10 hover:text-foreground">
            <TierIcon className="h-4 w-4 shrink-0 text-primary" /><span>{activeTier?.label}</span><ChevronDown className="h-4 w-4 shrink-0" />
          </button>
          {planMode && (
            <button type="button" aria-pressed={planOn} title={planCopy(lang).chipTip} onClick={() => setPlanOn((v) => !v)}
              className={`flex h-10 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition ${planOn ? "border-cyan-300 bg-cyan-400/15 text-cyan-100 shadow-[0_0_14px_rgba(34,211,238,.55)]" : "border-white/10 bg-white/5 text-muted-foreground backdrop-blur-xl hover:border-primary/50 hover:bg-white/10 hover:text-foreground"}`}>
              {planCopy(lang).chip}
            </button>
          )}
          <PromptWand value={value} onChange={setValue} />
          <SketchScanButton onSketch={(dataUrl, prompt) => {
            setAtts((cur) => [...cur, { name: "sketch.jpg", mime: "image/jpeg", dataUrl }].slice(0, 6));
            setValue((v) => v.trim() ? v : prompt);
            setTimeout(() => taRef.current?.focus(), 30);
          }} />
          </>
        }
      />
      {tierOpen && tierPos && <>
        <div className="fixed inset-0 z-[60]" onClick={() => setTierOpen(false)} />
        <div role="menu" className="fixed z-[61] w-60 max-w-[80vw] rounded-2xl border border-white/10 bg-popover/95 p-1 shadow-2xl backdrop-blur-2xl"
          style={{ bottom: tierPos.bottom, left: tierPos.left }}>
          {TIERS.map((ti) => <button type="button" role="menuitem" key={ti.id} onClick={() => {
            setTierOpen(false);
            if (ti.premium && !credits?.isPro) { openCreditPlans({ mode: "plans" }); return; }
            setTier(ti.id);
          }} className={`flex w-full items-start gap-2 rounded-xl px-2 py-3 text-start transition hover:bg-white/10 ${tier === ti.id ? "bg-primary/10" : ""}`}>
            <ti.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium">{ti.label}{ti.premium && <span className="ms-2 text-xs text-accent">PRO</span>}</span><span className="block text-xs text-muted-foreground">{t(ti.desc)}</span></span>
          </button>)}
        </div>
      </>}
      {marking !== null && atts[marking] && (
        <VisualAnnotationModal lang={lang} dir={dir} src={atts[marking].dataUrl} onSave={(d) => saveMarks(marking, d)} onClose={() => setMarking(null)} />
      )}
      {planning && (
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
            void run(finalPrompt, p.atts, p.tier);
          }}
        />
      )}
      {loading && <div role="status" className="mt-2 flex items-center justify-center gap-2 text-xs text-muted-foreground"><Zap className="h-4 w-4 animate-pulse text-primary" />{t("קרביו מכין את היצירה")}</div>}

    </div>
  );
}
