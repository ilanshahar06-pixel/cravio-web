import { useEffect, useState } from "react";
import { useEscape } from "@/hooks/useEscape";
import { supabase } from "@/integrations/supabase/client";
import { markOnboardedOnAccount } from "@/lib/account-sync";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/i18n/LanguagePicker";

type Answers = {
  goal: string;
  types: string[];
  style: string;
  experience: string;
  firstIdea: string;
};

const GOALS = [
  { id: "fun", emoji: "🎮", label: "בשביל כיף" },
  { id: "learn", emoji: "📚", label: "ללמוד ליצור" },
  { id: "share", emoji: "🎁", label: "לשתף עם חברים" },
  { id: "work", emoji: "💼", label: "לפרויקט אמיתי" },
];
const TYPES = [
  { id: "games", emoji: "🕹", label: "משחקים" },
  { id: "apps", emoji: "📱", label: "אפליקציות" },
  { id: "sites", emoji: "🌐", label: "אתרים" },
  { id: "art", emoji: "🎨", label: "אמנות אינטראקטיבית" },
  { id: "tools", emoji: "🛠", label: "כלים שימושיים" },
];
const STYLES = [
  { id: "playful", emoji: "🌈", label: "צבעוני ומשחקי" },
  { id: "clean", emoji: "✨", label: "מינימלי ונקי" },
  { id: "dark", emoji: "🌙", label: "כהה וקול" },
  { id: "retro", emoji: "👾", label: "רטרו / פיקסלים" },
  { id: "surprise", emoji: "🎲", label: "תפתיע אותי" },
];
const LEVELS = [
  { id: "new", emoji: "🌱", label: "מתחיל לגמרי" },
  { id: "some", emoji: "🌿", label: "יש לי קצת ניסיון" },
  { id: "pro", emoji: "🌳", label: "יודע קוד היטב" },
];

export function WelcomeOnboarding({ userId, onDone }: { userId: string; onDone: (a: Answers | null) => void }) {
  const { t } = useI18n();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({
    goal: "", types: [], style: "", experience: "", firstIdea: "",
  });

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  useEscape(true, () => finish(true));
  function finish(skip = false) {
    const payload = skip ? null : answers;
    localStorage.setItem(`cravio_onboarded_${userId}`, "1");
    markOnboardedOnAccount();
    if (payload) {
      supabase.auth.updateUser({ data: { cravio_onboarding: payload } }).catch(() => {});
    }
    onDone(payload);
  }

  const canNext =
    (step === 0) ||
    (step === 1 && !!answers.goal) ||
    (step === 2 && answers.types.length > 0) ||
    (step === 3 && !!answers.style) ||
    (step === 4 && !!answers.experience) ||
    (step === 5);

  function toggleType(id: string) {
    setAnswers((a) => ({
      ...a,
      types: a.types.includes(id) ? a.types.filter((t) => t !== id) : [...a.types, id],
    }));
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
      <div className="card-toy relative w-full max-w-lg p-6">
        <button
          onClick={() => finish(true)}
          className="absolute left-3 top-3 text-xs text-muted-foreground hover:underline"
        >{t("דלג")}</button>

        {/* Progress dots */}
        <div className="mb-4 flex justify-center gap-1.5">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className={`h-2 rounded-full transition-all ${i === step ? "w-6 animate-gradient" : i < step ? "w-2 bg-mint" : "w-2 bg-cream"}`}
              style={i === step ? { background: "var(--gradient-primary)" } : {}} />
          ))}
        </div>

        {step === 0 && (
          <div className="text-center">
            <div className="text-6xl animate-floaty">🎉</div>
            <h2 className="mt-3 font-display text-3xl">{t("ברוך הבא ל‑Cravio!")}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {t("נשאל אותך כמה שאלות קטנות כדי להתאים לך את החוויה. ייקח דקה 🙂")}
            </p>
            <div className="mt-4 flex justify-center">
              <LanguageSwitcher />
            </div>
          </div>
        )}

        {step === 1 && (
          <div>
            <h3 className="font-display text-xl">{t("למה אתה כאן?")}</h3>
            <p className="text-xs text-muted-foreground">{t("בשביל מה אתה רוצה להשתמש ב‑Cravio?")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {GOALS.map((g) => (
                <button key={g.id} onClick={() => setAnswers((a) => ({ ...a, goal: g.id }))}
                  className={`lux-btn !justify-start !whitespace-normal !rounded-2xl !py-3 text-start ${answers.goal === g.id ? "lux-accent" : ""}`}
                  style={answers.goal === g.id ? { background: "var(--gradient-primary)" } : {}}>
                  <div className="text-2xl">{g.emoji}</div>
                  <div className="text-sm">{t(g.label)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <h3 className="font-display text-xl">{t("מה תרצה ליצור?")}</h3>
            <p className="text-xs text-muted-foreground">{t("אפשר לבחור כמה 👇")}</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {TYPES.map((ty) => (
                <button key={ty.id} onClick={() => toggleType(ty.id)}
                  className={`lux-btn !justify-start !whitespace-normal !rounded-2xl !py-3 text-start ${answers.types.includes(ty.id) ? "lux-accent" : ""}`}
                  style={answers.types.includes(ty.id) ? { background: "var(--gradient-primary)" } : {}}>
                  <div className="text-2xl">{ty.emoji}</div>
                  <div className="text-sm">{t(ty.label)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h3 className="font-display text-xl">{t("איזה סגנון אתה אוהב?")}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {STYLES.map((s) => (
                <button key={s.id} onClick={() => setAnswers((a) => ({ ...a, style: s.id }))}
                  className={`lux-btn !justify-start !whitespace-normal !rounded-2xl !py-3 text-start ${answers.style === s.id ? "lux-accent" : ""}`}
                  style={answers.style === s.id ? { background: "var(--gradient-primary)" } : {}}>
                  <div className="text-2xl">{s.emoji}</div>
                  <div className="text-sm">{t(s.label)}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div>
            <h3 className="font-display text-xl">{t("מה רמת הניסיון שלך?")}</h3>
            <p className="text-xs text-muted-foreground">{t("כדי שנדע איך להסביר לך דברים")}</p>
            <div className="mt-3 grid gap-2">
              {LEVELS.map((l) => (
                <button key={l.id} onClick={() => setAnswers((a) => ({ ...a, experience: l.id }))}
                  className={`lux-btn !justify-start !whitespace-normal !rounded-2xl !py-3 flex items-center gap-3 text-start ${answers.experience === l.id ? "lux-accent" : ""}`}
                  style={answers.experience === l.id ? { background: "var(--gradient-primary)" } : {}}>
                  <span className="text-2xl">{l.emoji}</span>
                  <span className="text-sm">{t(l.label)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div>
            <h3 className="font-display text-xl">{t("רעיון ראשון? (לא חובה)")}</h3>
            <p className="text-xs text-muted-foreground">{t("אם יש לך משהו בראש — כתוב, ואפתח לך את זה מיד.")}</p>
            <textarea
              value={answers.firstIdea}
              onChange={(e) => setAnswers((a) => ({ ...a, firstIdea: e.target.value }))}
              rows={4}
              placeholder={t("למשל: משחק סנייק צבעוני עם ניקוד…")}
              className="mt-3 w-full resize-none rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-2">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="lux-btn !py-1.5 !px-3 text-sm disabled:opacity-40"
          >{t("חזרה")}</button>
          {step < 5 ? (
            <button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canNext}
              className="lux-btn lux-accent disabled:opacity-40"
              style={{ background: "var(--gradient-primary)" }}
            >{t("המשך ←")}</button>
          ) : (
            <button
              onClick={() => finish(false)}
              className="lux-btn lux-accent"
              style={{ background: "var(--gradient-primary)" }}
            >{t("סיים ✨")}</button>
          )}
        </div>
      </div>
    </div>
  );
}
