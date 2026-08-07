import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyCredits } from "@/lib/credits.functions";
import { toast } from "sonner";
import { BudgetDialog, ProDialog } from "@/components/BudgetPanel";
import { TIER_COST, addSpend, checkBudget, getSpend, isPro, loadBudget } from "@/lib/budget";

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
  { id: "fast", emoji: "⚡", label: "מהיר", desc: "יצירה מהירה למשחקים ואפליקציות פשוטות", time: "~15-30 שנ׳", cost: "זול 💚" },
  { id: "smart", emoji: "🧠", label: "חכם", desc: "מודל חזק יותר, תוצאה מדויקת ומפורטת", time: "~45-90 שנ׳", cost: "בינוני 💛" },
  { id: "pro", emoji: "👑", label: "פרו", desc: "המודל הכי מתקדם — לפרויקטים מורכבים", time: "~2-4 דק׳", cost: "יקר ❤️", premium: true },
];

export function PromptBar({
  onSubmit,
  loading,
  onCancel,
  placeholder = "מה בא לך ליצור? למשל: משחק סנייק צבעוני עם ניקוד…",
}: {
  onSubmit: (prompt: string, atts: Attachment[], tier: ModelTier) => Promise<void> | void;
  loading?: boolean;
  onCancel?: () => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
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

  async function run(prompt: string, currentAtts: Attachment[], useTier: ModelTier) {
    setValue(""); setAtts([]);
    addSpend(TIER_COST[useTier]);
    try {
      await onSubmit(prompt, currentAtts, useTier);
    } finally {
      qc.invalidateQueries({ queryKey: ["my-credits"] });
    }
  }

  async function submit() {
    const v = value.trim();
    if (!v || loading) return;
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
      const to = TIERS.find((t) => t.id === decision.tier)!;
      toast(`חריגה מהתקציב — עברנו אוטומטית ל${to.emoji} ${to.label}`);
      await run(v, currentAtts, decision.tier);
      return;
    }
    await run(v, currentAtts, decision.tier);
  }

  const activeTier = TIERS.find((t) => t.id === tier)!;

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
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(); }}
        placeholder={placeholder}
        rows={3}
        className="w-full resize-none rounded-2xl bg-transparent px-3 py-2 text-base outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center justify-between gap-2 px-2 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-2 border-foreground/70 bg-cream px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            type="button"
          >📎 קבצים</button>
          <input ref={fileRef} type="file" multiple hidden onChange={(e) => handleFiles(e.target.files)}
            accept="image/*,.txt,.md,.json,.csv,.html,.css,.js,.ts,.tsx" />

          {/* Model tier picker */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setTierOpen((v) => !v)}
              className="rounded-xl border-2 border-foreground/70 bg-white px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
              title={`זמן: ${activeTier.time} · עלות: ${activeTier.cost}`}
            >
              {activeTier.emoji} {activeTier.label} <span className="text-[10px] font-normal text-muted-foreground">{activeTier.time}</span> ▾
            </button>
            {tierOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setTierOpen(false)} />
                <div className="absolute bottom-full z-50 mb-2 w-64 rounded-2xl border-2 border-foreground/80 bg-white p-2 shadow-[6px_6px_0_0_rgba(34,20,60,.9)]">
                  {TIERS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTierOpen(false);
                        if (t.premium && !isPro()) { setProModal(true); return; }
                        setTier(t.id);
                      }}
                      className={`flex w-full flex-col items-start gap-0.5 rounded-xl p-2 text-right transition hover:bg-cream ${tier === t.id ? "bg-cream" : ""}`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="font-display text-sm">{t.emoji} {t.label}</span>
                        {t.premium && <span className="rounded-full bg-purple px-2 py-0.5 text-[10px] font-bold text-white">PRO</span>}
                      </div>
                      <span className="text-xs text-muted-foreground">{t.desc}</span>
                      <div className="mt-1 flex w-full items-center gap-2 text-[11px]">
                        <span className="rounded-full bg-cream px-2 py-0.5">⏱ {t.time}</span>
                        <span className="rounded-full bg-cream px-2 py-0.5">💰 {t.cost} · {TIER_COST[t.id]} קרדיט</span>
                      </div>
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
            title="מגבלת עלות"
          >💸 תקציב</button>

          <button
            type="button"
            onClick={() => setProModal(true)}
            className="rounded-xl border-2 border-foreground/70 bg-cream px-3 py-1.5 text-sm font-semibold hover:-translate-y-0.5 transition"
            title={credits?.isPro ? "מנוי פרו — ללא הגבלה" : "4 קרדיטים ליום, מתאפס בחצות"}
          >
            {credits?.isPro ? "👑 ללא הגבלה" : `🎟 ${credits ? credits.remaining : "–"}/${credits?.limit ?? 4} היום`}
          </button>
        </div>
        {loading ? (
          <button
            onClick={onCancel}
            type="button"
            className="btn-toy min-w-[120px] bg-destructive text-white"
          >
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              עצור
            </span>
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={!value.trim()}
            className="btn-toy animate-gradient text-white min-w-[120px]"
            style={{ background: "var(--gradient-primary)" }}
          >
            ✨ צור
          </button>
        )}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={() => setConfirm(null)}>
          <div className="card-toy w-full max-w-md p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl">💸</div>
            <h3 className="mt-2 font-display text-xl">חריגה מהתקציב</h3>
            <p className="mt-2 text-sm text-muted-foreground">{confirm.reason}. להמשיך בכל זאת?</p>
            <div className="mt-4 flex flex-col gap-2">
              <button
                className="btn-toy animate-gradient text-white"
                style={{ background: "var(--gradient-primary)" }}
                onClick={async () => { const c = confirm; setConfirm(null); await run(c.prompt, c.atts, c.tier); }}
              >כן, המשך</button>
              <button
                className="btn-toy bg-cream"
                onClick={async () => { const c = confirm; setConfirm(null); setTier("fast"); toast("עברנו למודל המהיר ⚡"); await run(c.prompt, c.atts, "fast"); }}
              >עבור למודל זול יותר ⚡</button>
              <button className="btn-toy bg-white" onClick={() => { setValue(confirm.prompt); setConfirm(null); }}>ביטול</button>
            </div>
          </div>
        </div>
      )}

      {budgetOpen && <BudgetDialog onClose={() => setBudgetOpen(false)} onOpenPro={() => { setBudgetOpen(false); setProModal(true); }} />}
      {proModal && <ProDialog onClose={() => setProModal(false)} onUpgraded={() => setTier("pro")} />}
    </div>
  );
}
