import { useState } from "react";
import { toast } from "sonner";
import {
  DEFAULT_BUDGET,
  TIER_COST,
  getSpend,
  isPro,
  loadBudget,
  resetSpend,
  saveBudget,
  setPro,
  type BudgetSettings,
} from "@/lib/budget";

export function BudgetDialog({ onClose, onOpenPro }: { onClose: () => void; onOpenPro: () => void }) {
  const [b, setB] = useState<BudgetSettings>(() => loadBudget());
  const [spent, setSpent] = useState(() => getSpend());
  const pct = Math.min(100, (spent / Math.max(1, b.monthlyLimit)) * 100);

  function patch(p: Partial<BudgetSettings>) {
    const next = { ...b, ...p };
    setB(next);
    saveBudget(next);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="card-toy w-full max-w-lg overflow-auto p-6 max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl">💸 מגבלת עלות</h3>
          <button onClick={onClose} className="text-xl">✕</button>
        </div>

        {isPro() ? (
          <div className="mt-4 rounded-2xl border-2 border-foreground/80 bg-cream p-4 text-center">
            <div className="text-3xl">👑</div>
            <p className="mt-1 font-display">אתה במנוי פרו — קרדיטים ללא הגבלה</p>
            <button onClick={() => { setPro(false); toast("מנוי פרו בוטל"); onClose(); }} className="btn-toy mt-3 bg-white !py-1 !px-3 text-xs">בטל פרו</button>
          </div>
        ) : (
          <>
            <div className="mt-4">
              <div className="flex justify-between text-sm">
                <span>שימוש החודש</span>
                <span className="font-bold">{spent.toFixed(1)} / {b.monthlyLimit} קרדיטים</span>
              </div>
              <div className="mt-1 h-3 w-full overflow-hidden rounded-full border-2 border-foreground/70 bg-white">
                <div className="h-full animate-gradient" style={{ width: `${pct}%`, background: "var(--gradient-primary)" }} />
              </div>
              <button onClick={() => { resetSpend(); setSpent(0); toast("המונה אופס"); }} className="mt-2 text-xs underline text-muted-foreground">אפס מונה</button>
            </div>

            <label className="mt-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-foreground/70 bg-white p-3">
              <span className="font-semibold">הפעל מגבלות</span>
              <input type="checkbox" checked={b.enabled} onChange={(e) => patch({ enabled: e.target.checked })} className="h-5 w-5" />
            </label>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border-2 border-foreground/70 bg-white p-3">
                <div className="text-sm font-semibold">מגבלה חודשית</div>
                <input type="number" min={1} value={b.monthlyLimit}
                  onChange={(e) => patch({ monthlyLimit: Number(e.target.value) || 1 })}
                  className="mt-1 w-full rounded-lg border-2 border-foreground/40 px-2 py-1" />
                <div className="mt-1 text-[11px] text-muted-foreground">קרדיטים לחודש</div>
              </div>
              <div className="rounded-2xl border-2 border-foreground/70 bg-white p-3">
                <div className="text-sm font-semibold">מגבלה ליצירה</div>
                <input type="number" min={0.1} step={0.1} value={b.perGenLimit}
                  onChange={(e) => patch({ perGenLimit: Number(e.target.value) || 0.1 })}
                  className="mt-1 w-full rounded-lg border-2 border-foreground/40 px-2 py-1" />
                <div className="mt-1 text-[11px] text-muted-foreground">קרדיטים ליצירה בודדת</div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border-2 border-foreground/70 bg-white p-3">
              <div className="text-sm font-semibold">כשעוברים את המגבלה</div>
              <div className="mt-2 flex flex-col gap-2">
                {([
                  { id: "ask", label: "🙋 בקש ממני אישור", desc: "אשאל אותך לפני שממשיכים" },
                  { id: "downgrade", label: "🔻 עבור אוטומטית למודל זול יותר", desc: "נמשיך בלי לעצור, במודל חסכוני" },
                ] as const).map((o) => (
                  <button key={o.id} type="button" onClick={() => patch({ onExceed: o.id })}
                    className={`rounded-xl border-2 border-foreground/60 p-2 text-right transition ${b.onExceed === o.id ? "bg-cream" : "bg-white hover:bg-cream/60"}`}>
                    <div className="font-semibold text-sm">{o.label}</div>
                    <div className="text-xs text-muted-foreground">{o.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 rounded-2xl bg-cream p-3 text-xs">
              עלות משוערת: ⚡ מהיר {TIER_COST.fast} · 🧠 חכם {TIER_COST.smart} · 👑 פרו {TIER_COST.pro} קרדיטים ליצירה.
            </div>

            <button onClick={() => { patch(DEFAULT_BUDGET); toast("אופס לברירת מחדל"); }} className="mt-3 text-xs underline text-muted-foreground">שחזר ברירת מחדל</button>

            <button onClick={onOpenPro} className="btn-toy mt-4 w-full animate-gradient text-white" style={{ background: "var(--gradient-primary)" }}>
              👑 שדרג לפרו — ללא מגבלות
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function ProDialog({ onClose, onUpgraded }: { onClose: () => void; onUpgraded?: () => void }) {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("yearly");

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="card-toy w-full max-w-md p-6 text-center max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
        <div className="text-5xl animate-floaty">👑</div>
        <h3 className="mt-3 font-display text-2xl">Cravio פרו</h3>
        <div className="mt-2 inline-block rounded-full border-2 border-foreground/80 bg-cream px-3 py-1 text-xs font-bold">
          🎁 3 החודשים הראשונים חינם
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {([
            { id: "monthly", title: "חודשי", price: "$5", ils: "≈ ₪15.08 לחודש", note: "" },
            { id: "yearly", title: "שנתי", price: "$52.50", ils: "≈ ₪158.32 לשנה", note: "חיסכון של $7.50 (≈ ₪22.62)" },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setCycle(p.id)}
              className={`rounded-2xl border-2 border-foreground/70 p-3 text-right transition ${cycle === p.id ? "bg-cream" : "bg-white hover:bg-cream/60"}`}
            >
              <div className="font-display text-sm">{p.title}</div>
              <div className="font-display text-xl">{p.price}</div>
              <div className="text-[11px] text-muted-foreground">{p.ils}</div>
              {p.note && <div className="mt-1 text-[11px] font-bold text-emerald">{p.note}</div>}
            </button>
          ))}
        </div>

        <ul className="mt-4 space-y-2 text-right text-sm">
          <li className="rounded-xl bg-cream p-2">♾️ הודעות וקרדיטים ללא הגבלה (בחינם: 4 ליום)</li>
          <li className="rounded-xl bg-cream p-2">🧠 ה-AI הכי מפותח לפרויקטים מורכבים</li>
          <li className="rounded-xl bg-cream p-2">🖼 יצירת תמונות ללא הגבלה</li>
          <li className="rounded-xl bg-cream p-2">⚡ עדיפות בתור ויצירה מהירה יותר</li>
        </ul>

        <div className="mt-5 flex flex-col gap-2">
          <button
            onClick={() => { setPro(true); toast.success("מנוי פרו הופעל! 👑"); onUpgraded?.(); onClose(); }}
            className="btn-toy animate-gradient text-white"
            style={{ background: "var(--gradient-primary)" }}
          >התחל 3 חודשים חינם — {cycle === "yearly" ? "$52.50 לשנה" : "$5 לחודש"}</button>
          <button onClick={onClose} className="btn-toy bg-cream">אולי אחר כך</button>
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          התשלום בפועל עדיין לא מחובר — צריך להפעיל ספק תשלומים כדי לגבות באמת.
        </p>
      </div>
    </div>
  );
}

