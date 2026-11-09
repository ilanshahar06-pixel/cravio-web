import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyCredits } from "@/lib/credits.functions";
import { toast } from "sonner";
import { BudgetDialog, ProDialog } from "@/components/BudgetPanel";
import { TIER_COST, addSpend, checkBudget, getSpend, isPro, loadBudget, setPro } from "@/lib/budget";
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

const TIERS: { id: ModelTier; label: string; emoji: string; desc: string; time: string; cost: string; premium?: boolean }[] = [
  { id: "fast", emoji: "⚡", label: "Cravio Core", desc: "יצירה מהירה למשחקים ואפליקציות פשוטות", time: "~15-30 שנ׳", cost: "זול 💚" },
  { id: "smart", emoji: "🧠", label: "Cravio Turbo", desc: "מודל חזק יותר, תוצאה מדויקת ומפורטת", time: "~45-90 שנ׳", cost: "בינוני 💛" },
  { id: "pro", emoji: "👑", label: "Cravio Ultra", desc: "המודל הכי מתקדם — לפרויקטים מורכבים", time: "~2-4 דק׳", cost: "יקר ❤️", premium: true },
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
  const [elapsed, setElapsed] = useState(0);
  const [estimate, setEstimate] = useState(20);
  const remaining = estimate - elapsed;
  useEffect(() => {
    if (!loading) { setElapsed(0); return; }
    const start = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [loading]);
  const [atts, setAtts] = useState<Attachment[]>([]);
  const [tier, setTier] = useState<ModelTier>("fast");
  const [tierOpen, setTierOpen] = useState(false);
  const [proModal, setProModal] = useState(false);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [confirm, setConfirm] = useState<{ prompt: string; atts: Attachment[]; tier: ModelTier; reason: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const { data: credits } = useQuery({
    queryKey: ["my-credits"],
    queryFn: () => getMyCredits(),
    staleTime: 10_000,
  });
  useEffect(() => { if (credits) setPro(credits.isPro); }, [credits]);

  async function handleFiles(files: FileList | null) {
    if (!files) return;
    const next: Attachment[] = [...atts];
    for (const f of Array.from(files).slice(0, 6 - atts.length)) {
      if (f.size > 4 * 1024 * 1024) { toast.error(`${f.name}: קובץ גדול מדי (עד 4MB)`); continue; }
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
    setEstimate(estimateSeconds(prompt, useTier, currentAtts.length));
    addSpend(TIER_COST[useTier]);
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
    const decision = checkBudget(tier, loadBudget(), getSpend());

    if (decision.action === "block") {
      toast.error(`${decision.reason} — אין מודל זול מספיק`);
      setProModal(true);
      return;
    }
    if (decision.action === "ask") {
      setConfirm({ prompt: v, atts: currentAtts, tier, reason: decision.reason });
      return;
    }
    if (decision.action === "downgrade") {
      const to = TIERS.find((x) => x.id === decision.tier)!;
      toast(`${t("חריגה מהתקציב")} — ${to.emoji} ${t(to.label)}`);
      await run(v, currentAtts, decision.tier);
      return;
    }
    await run(v, currentAtts, decision.tier);
  }

  const activeTier = TIERS.find((x) => x.id === tier)!;

  return (
    <div
      className={`relative rounded-3xl border-2 border-foreground/80 bg-white p-3 transition ${focused ? "animate-glow-pulse" : "shadow-[6px_6px_0_0_rgba(34,20,60,.9)]"}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}
    >
      {atts.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {atts.map((a, i) => (
            <div key={i} className="flex items-center gap-2 rounded-lg bg-cream px-2 py-1 text-xs">
              {a.mime.startsWith("image/") ? "🖼" : "📄"} {a.name}
              <button onClick={() => setAtts(atts.filter((_, j) => j !== i))} className="text-destructive">✕</button>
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
      {credits && !credits.isPro && credits.remaining <= 2 && (
        <div role="status" className={`mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-foreground/70 px-3 py-2 text-xs font-semibold sm:text-sm ${credits.remaining === 0 ? "bg-destructive/15" : "bg-cream"}`}>
          <span>
            {credits.remaining === 0
              ? t("⛔ נגמרו הקרדיטים להיום — מתחדש בחצות")
              : credits.remaining === 1
                ? t("⚠️ נשאר לך קרדיט אחרון להיום")
                : t("⚠️ נשארו לך 2 קרדיטים להיום")}
          </span>
          <button type="button" onClick={() => setProModal(true)} className="underline">{t("👑 שדרג לפרו — ללא מגבלות")}</button>
        </div>
      )}
      <div className="flex flex-col gap-2 px-1 pt-1 md:flex-row md:items-center md:justify-between sm:px-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2 [&>*]:shrink-0 [&_button]:whitespace-nowrap max-sm:[&_button]:!px-2 max-sm:[&_button]:!py-1 max-sm:[&_button]:!text-xs">
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-2 border-foreground/70 bg-cream px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            type="button"
          >{t("📎 קבצים")}</button>
          <button type="button" onClick={startVoice} title={t("הקלטה קולית")}
            className={`rounded-xl border-2 border-foreground/70 px-3 py-1.5 text-sm font-semibold transition hover:-translate-y-0.5 ${listening ? "animate-pulse bg-pink text-white" : "bg-white"}`}
          >🎙️</button>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => handleFiles(e.target.files)}
            accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" />

          {/* Model tier picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setTierOpen((v) => !v)}
              className="rounded-xl border-2 border-foreground/70 bg-white px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
              title={`${t("זמן")}: ${t(activeTier.time)} · ${t("עלות")}: ${t(activeTier.cost)}`}
            >
              {activeTier.emoji} {t(activeTier.label)} ▾
            </button>
            {tierOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTierOpen(false)} />
                <div className="absolute bottom-full z-50 mb-2 w-64 rounded-2xl border-2 border-foreground/80 bg-white p-2 shadow-[6px_6px_0_0_rgba(34,20,60,.9)]">
                  {TIERS.map((ti) => (
                    <button
                      key={ti.id}
                      type="button"
                      onClick={() => {
                        setTierOpen(false);
                        if (ti.premium && !isPro()) { setProModal(true); return; }
                        setTier(ti.id);
                      }}
                      className={`flex w-full flex-col items-start gap-0.5 rounded-xl p-2 text-right transition hover:bg-cream ${tier === ti.id ? "bg-cream" : ""}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-display text-sm">{ti.emoji} {t(ti.label)}</span>
                        {ti.premium && <span className="rounded-full bg-purple px-2 py-0.5 text-[10px] font-bold text-white">PRO</span>}
                      </div>
                      <span className="text-xs text-muted-foreground">{t(ti.desc)}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setBudgetOpen(true)}
            className="rounded-xl border-2 border-foreground/70 bg-white px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            title={t("מגבלת עלות")}
          >{t("💸 תקציב")}</button>

          <button
            type="button"
            onClick={() => setProModal(true)}
            className="rounded-xl border-2 border-foreground/70 bg-cream px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            title={credits?.isPro ? t("מנוי פרו — ללא הגבלה") : t("4 קרדיטים ליום, מתאפס בחצות")}
          >
            {credits?.isPro ? t("👑 ללא הגבלה") : `🎟 ${credits ? credits.remaining : "–"}/${credits?.limit ?? 4} ${t("היום")}`}
          </button>
        </div>
        {loading ? (
          <div className="flex w-full gap-2 sm:w-auto">
            {value.trim() && (
              <button onClick={submit} type="button" className="btn-toy flex-1 bg-sun !py-2 sm:flex-none">{t("➕ לתור")}</button>
            )}
            <button
              onClick={onCancel}
              type="button"
              className="btn-toy flex-1 bg-destructive text-white sm:min-w-[120px] sm:flex-none"
            >
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                {t("עצור")} <span className="tabular-nums text-xs opacity-90">{remaining > 0 ? `⏳ ${remaining}s` : t("מסיים עכשיו...")}</span>
              </span>
            </button>
          </div>
        ) : (
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="btn-toy w-full animate-gradient !py-2 text-white sm:w-auto sm:min-w-[120px] sm:!py-3"
            style={{ background: "var(--gradient-primary)" }}
          >
            {t("✨ צור")}
          </button>
        )}
      </div>

      <p className="mt-2 text-center text-[11px] text-muted-foreground" dir="ltr">Cravio is an AI and can make mistakes.</p>

      {confirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirm(null)}>
          <div className="card-toy w-full max-w-md p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl">💸</div>
            <h3 className="mt-2 font-display text-xl">{t("חריגה מהתקציב")}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{confirm.reason}. {t("להמשיך בכל זאת?")}</p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                className="btn-toy animate-gradient text-white"
                style={{ background: "var(--gradient-primary)" }}
                onClick={async () => { const c = confirm; setConfirm(null); await run(c.prompt, c.atts, c.tier); }}
              >{t("כן, המשך")}</button>
              <button
                className="btn-toy bg-cream"
                onClick={async () => { const c = confirm; setConfirm(null); setTier("fast"); toast(t("עברנו למודל המהיר ⚡")); await run(c.prompt, c.atts, "fast"); }}
              >{t("עבור למודל זול יותר ⚡")}</button>
              <button className="btn-toy bg-white" onClick={() => { setValue(confirm.prompt); setConfirm(null); }}>{t("ביטול")}</button>
            </div>
          </div>
        </div>
      )}

      {budgetOpen && <BudgetDialog onClose={() => setBudgetOpen(false)} onOpenPro={() => { setBudgetOpen(false); setProModal(true); }} />}
      {proModal && <ProDialog onClose={() => setProModal(false)} onUpgraded={() => { setTier("pro"); qc.invalidateQueries({ queryKey: ["my-credits"] }); }} />}
    </div>
  );
}
