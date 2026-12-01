import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyCredits } from "@/lib/credits.functions";
import { toast } from "sonner";
import { ProDialog } from "@/components/BudgetPanel";
import { Button } from "@/components/ui/button";
import { ArrowUp, ChevronDown, File, Image, Mic, Paperclip, Square, X, Zap, Brain, Plus } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { playSystemSound } from "@/lib/sound";
import { useI18n } from "@/lib/i18n";
import { promptShortcut, createCtrlTap } from "@/lib/prompt-shortcuts";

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
}: {
  seed?: { text: string; n: number };
  onSubmit: (prompt: string, atts: Attachment[], tier: ModelTier) => Promise<void> | void;
  loading?: boolean;
  onCancel?: () => void;
  placeholder?: string;
}) {
  const { t } = useI18n();
  const ph = placeholder ?? t("מה תרצה לבנות היום עם קרביו?");
  const [value, setValue] = useState("");
  const taRef = useRef<HTMLTextAreaElement>(null);
  const ctrlTap = useRef(createCtrlTap());
  useEffect(() => {
    if (!seed) return;
    setValue(seed.text);
    setTimeout(() => { const el = taRef.current; if (el) { el.focus(); el.setSelectionRange(seed.text.length, seed.text.length); } }, 30);
  }, [seed?.n]);
  const [focused, setFocused] = useState(false);
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [tier, setTier] = useState<ModelTier>("fast");
  const [tierOpen, setTierOpen] = useState(false);
  const [proModal, setProModal] = useState(false);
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

  const [listening, setListening] = useState(false);
  function startVoice() {
    const W = window as unknown as { SpeechRecognition?: new () => any; webkitSpeechRecognition?: new () => any };
    const SR = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!SR) { toast.error(t("הדפדפן לא תומך בהקלטה קולית")); return; }
    const rec = new SR();
    rec.lang = document.documentElement.lang || "he-IL";
    rec.interimResults = false;
    rec.onresult = (e: any) => { const txt = Array.from(e.results).map((r: any) => r[0].transcript).join(" "); setValue((v) => (v ? v + " " : "") + txt); };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    setListening(true); rec.start();
  }

  async function run(prompt: string, currentAtts: Attachment[], useTier: ModelTier) {
    setValue(""); setAtts([]);
    playSystemSound("send");
    try {
      await onSubmit(prompt, currentAtts, useTier);
    } finally {
      qc.invalidateQueries({ queryKey: ["my-credits"] });
    }
  }

  async function submit() {
    const v = value.trim();
    if (!v) return;
    const currentAtts = atts;
    await run(v, currentAtts, tier);
  }

  const activeTier = TIERS.find((x) => x.id === tier) ?? TIERS[0];
  const TierIcon = activeTier?.icon ?? Zap;

  return (
    <div
      className={`relative rounded-3xl border border-border bg-card p-3 transition ${focused ? "animate-glow-pulse" : "neon"}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
    >
      {atts.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {atts.map((a, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-cream px-2 py-1 text-xs">
              {a.mime.startsWith("image/") ? <Image size={16} /> : <File size={16} />} {a.name}
              <Button variant="ghost" size="icon" aria-label={t("הסר קובץ")} title={t("הסר קובץ")} onClick={() => setAtts(atts.filter((_, j) => j !== i))} className="h-6 w-6 text-destructive"><X /></Button>
            </div>
          ))}
        </div>
      )}
      <textarea
        ref={taRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyUp={(e) => {
          if (!ctrlTap.current.up(e.key)) return;
          const ta = e.currentTarget;
          const s = ta.selectionStart, en = ta.selectionEnd;
          const next = value.slice(0, s) + "\n" + value.slice(en);
          setValue(next);
          requestAnimationFrame(() => { ta.selectionStart = ta.selectionEnd = s + 1; });
        }}
        onKeyDown={(e) => {
          ctrlTap.current.down(e.key, e.repeat);
          const action = promptShortcut({
            key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey,
            shiftKey: e.shiftKey, altKey: e.altKey,
            isComposing: e.nativeEvent.isComposing, repeat: e.repeat,
            isMobile: window.matchMedia("(pointer: coarse)").matches,
          });
          if (!action) return;
          e.preventDefault();
          if (action === "stop") {
            if (loading) onCancel?.();
            return;
          }
          void submit();
        }}
        placeholder={ph}
        rows={2}
        className="w-full resize-none rounded-2xl bg-transparent px-2 py-1 text-base outline-none placeholder:text-muted-foreground sm:min-h-[5.5rem] sm:px-3 sm:py-2"
      />
      <div className="flex items-center justify-between gap-2 pt-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Button variant="ghost" size="icon" onClick={() => fileRef.current?.click()} aria-label={t("קבצים")} title={t("קבצים")}><Paperclip /></Button>
          <Button variant="ghost" size="icon" onClick={startVoice} aria-label={t("הקלטה קולית")} title={t("הקלטה קולית")} className={listening ? "animate-pulse text-accent" : ""}><Mic /></Button>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => handleFiles(e.target.files)} accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" />
          <div className="relative min-w-0">
            <Button variant="secondary" size="sm" onClick={() => setTierOpen((v) => !v)} aria-expanded={tierOpen}>
              <TierIcon /><span className="truncate">{activeTier?.label}</span><ChevronDown />
            </Button>
            {tierOpen && <>
              <div className="fixed inset-0 z-40" onClick={() => setTierOpen(false)} />
              <div className="absolute bottom-full start-0 z-50 mb-2 w-60 max-w-[80vw] rounded-lg border border-border bg-popover p-1 neon">
                {TIERS.map((ti) => <Button key={ti.id} variant="ghost" onClick={() => {
                  setTierOpen(false);
                  if (ti.premium && !credits?.isPro) { setProModal(true); return; }
                  setTier(ti.id);
                }} className="h-auto w-full justify-start whitespace-normal px-2 py-3 text-start">
                  <ti.icon /><span className="min-w-0 flex-1"><span className="block">{ti.label}{ti.premium && <span className="ms-2 text-xs text-accent">PRO</span>}</span><span className="block text-xs text-muted-foreground">{t(ti.desc)}</span></span>
                </Button>)}
              </div>
            </>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {loading && value.trim() && <Button variant="secondary" size="icon" onClick={submit} aria-label={t("הוסף לתור")} title={t("הוסף לתור")}><Plus /></Button>}
          {loading ? <Button variant="destructive" size="icon" onClick={onCancel} aria-label={t("עצור")} title={t("עצור")}><Square /></Button> : <Button size="icon" onClick={submit} disabled={!value.trim()} aria-label={t("שליחה")} title={t("שליחה")} className="neon"><ArrowUp /></Button>}
        </div>
      </div>
      {loading && <div role="status" className="mt-2 flex items-center gap-2 text-xs text-muted-foreground"><Zap className="h-4 w-4 animate-pulse text-primary" />{t("קרביו מכין את היצירה")}</div>}

      <p className="mt-2 text-center text-[11px] text-muted-foreground" dir="ltr">Cravio is an AI and can make mistakes.</p>

      {proModal && <ProDialog onClose={() => setProModal(false)} onUpgraded={() => { setTier("smart"); qc.invalidateQueries({ queryKey: ["my-credits"] }); }} />}
    </div>
  );
}
