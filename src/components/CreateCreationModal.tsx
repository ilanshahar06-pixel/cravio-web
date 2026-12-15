import { useEffect, useMemo, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createProject } from "@/lib/projects.functions";
import { browserCreationStorage, saveCreationHandoff } from "@/lib/creation-handoff";
import { useI18n } from "@/lib/i18n";
import { CanvasSize } from "@/components/studio/CanvasSize";
import {
  CANVAS_MAX,
  CANVAS_MIN,
  CATEGORIES,
  PRESETS,
  RECOMMENDED_PRESETS,
  STUDIO_LABELS,
  cleanCanvas,
  presetById,
  recentPresets,
  rememberPreset,
  saveLocalStudio,
  saveSeed,
  searchPresets,
  type CategoryId,
  type Lang,
  type Preset,
  type StudioId,
} from "@/lib/studios";

const COPY: Record<
  Lang,
  {
    title: string;
    close: string;
    search: string;
    recent: string;
    recommended: string;
    noResults: string;
    aiCard: string;
    aiSub: string;
    width: string;
    height: string;
    kind: string;
    createCustom: string;
    creating: string;
    failed: string;
    customName: string;
    customHint: string;
  }
> = {
  he: {
    title: "צור יצירה חדשה",
    close: "סגירה",
    search: "מה תרצה ליצור?",
    recent: "השתמשת לאחרונה",
    recommended: "מומלץ בשבילך",
    noResults: "לא מצאנו תבנית מתאימה, אבל ה-AI יבנה את זה בשבילך:",
    aiCard: 'צור "{q}" עם AI',
    aiSub: "קרביו יתחיל לבנות מיד",
    width: "רוחב",
    height: "גובה",
    kind: "סוג יצירה",
    createCustom: "צור עיצוב",
    creating: "יוצר...",
    failed: "היצירה נכשלה",
    customName: "מידה מותאמת {w}×{h}",
    customHint: "בין {min} ל-{max} פיקסלים",
  },
  en: {
    title: "Create design",
    close: "Close",
    search: "What would you like to create?",
    recent: "Recently used",
    recommended: "Recommended for you",
    noResults: "No template matches, but the AI will build it for you:",
    aiCard: 'Create "{q}" with AI',
    aiSub: "Cravio starts building right away",
    width: "Width",
    height: "Height",
    kind: "Creation type",
    createCustom: "Create design",
    creating: "Creating...",
    failed: "Couldn't create it",
    customName: "Custom {w}×{h}",
    customHint: "Between {min} and {max} px",
  },
  ar: {
    title: "إنشاء تصميم جديد",
    close: "إغلاق",
    search: "ماذا تريد أن تنشئ؟",
    recent: "المستخدمة مؤخرًا",
    recommended: "مقترح لك",
    noResults: "لا يوجد قالب مطابق، لكن الذكاء الاصطناعي سيبنيه لك:",
    aiCard: 'أنشئ "{q}" بالذكاء الاصطناعي',
    aiSub: "يبدأ كرافيو البناء فورًا",
    width: "العرض",
    height: "الارتفاع",
    kind: "نوع الإبداع",
    createCustom: "إنشاء تصميم",
    creating: "جارٍ الإنشاء...",
    failed: "تعذّر الإنشاء",
    customName: "مقاس مخصص {w}×{h}",
    customHint: "بين {min} و{max} بكسل",
  },
  ru: {
    title: "Создать дизайн",
    close: "Закрыть",
    search: "Что вы хотите создать?",
    recent: "Недавние",
    recommended: "Рекомендуем",
    noResults: "Подходящего шаблона нет, но ИИ соберёт это для вас:",
    aiCard: "Создать «{q}» с ИИ",
    aiSub: "Cravio сразу начнёт сборку",
    width: "Ширина",
    height: "Высота",
    kind: "Тип проекта",
    createCustom: "Создать дизайн",
    creating: "Создаём...",
    failed: "Не удалось создать",
    customName: "Свой размер {w}×{h}",
    customHint: "От {min} до {max} пикс.",
  },
  es: {
    title: "Crear diseño",
    close: "Cerrar",
    search: "¿Qué te gustaría crear?",
    recent: "Usados recientemente",
    recommended: "Recomendado para ti",
    noResults: "Ninguna plantilla coincide, pero la IA lo creará por ti:",
    aiCard: "Crear «{q}» con IA",
    aiSub: "Cravio empieza a construir enseguida",
    width: "Ancho",
    height: "Alto",
    kind: "Tipo de creación",
    createCustom: "Crear diseño",
    creating: "Creando...",
    failed: "No se pudo crear",
    customName: "Personalizado {w}×{h}",
    customHint: "Entre {min} y {max} px",
  },
};

const fill = (s: string, vars: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

const CUSTOM_STUDIOS: StudioId[] = ["apps", "video", "slides", "podcast"];

/** Starts a creation from a preset, a custom size or a free-text idea. Guests are sent to sign in. */
function useStartCreation(onDone: () => void) {
  const navigate = useNavigate();
  const createFn = useServerFn(createProject);
  const [busy, setBusy] = useState<string | null>(null);

  async function signedIn(): Promise<boolean> {
    const { data } = await supabase.auth.getSession();
    if (data.session) return true;
    onDone();
    await navigate({ to: "/auth" });
    return false;
  }

  async function run(key: string, make: () => Promise<string>, failed: string) {
    if (busy) return;
    setBusy(key);
    try {
      if (!(await signedIn())) return;
      const id = await make();
      onDone();
      await navigate({ to: "/build/$projectId", params: { projectId: id } });
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : failed);
    } finally {
      setBusy(null);
    }
  }

  return { busy, run, createFn };
}

export function CreateCreationModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang, dir } = useI18n();
  const L = (lang in COPY ? lang : "he") as Lang;
  const c = COPY[L];
  const [category, setCategory] = useState<CategoryId>("foryou");
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [w, setW] = useState("1920");
  const [h, setH] = useState("1080");
  const [customStudio, setCustomStudio] = useState<StudioId>("apps");
  const searchRef = useRef<HTMLInputElement>(null);
  const { busy, run, createFn } = useStartCreation(() => onOpenChange(false));

  useEffect(() => {
    if (!open) return;
    setRecent(recentPresets());
    setQuery("");
  }, [open]);

  const results = useMemo(() => searchPresets(query), [query]);

  function startPreset(p: Preset) {
    const name = p.name[L];
    void run(
      p.id,
      async () => {
        const row = await createFn({ data: { name, studio: p.studio, canvas: p.canvas ?? null } });
        saveLocalStudio(row.id, { studio: p.studio, canvas: p.canvas ?? null });
        saveSeed(row.id, `${name}: `);
        rememberPreset(p.id);
        return row.id;
      },
      c.failed,
    );
  }

  function startIdea(idea: string) {
    void run(
      "ai",
      async () => {
        const row = await createFn({ data: { name: idea.slice(0, 80) } });
        saveCreationHandoff(
          row.id,
          { prompt: idea, attachments: [], tier: "fast", engine: "auto" },
          browserCreationStorage(),
        );
        return row.id;
      },
      c.failed,
    );
  }

  const canvas = cleanCanvas({ w: Number(w), h: Number(h) });
  function startCustom() {
    if (!canvas) return;
    const name = fill(c.customName, canvas);
    void run(
      "custom",
      async () => {
        const row = await createFn({ data: { name, studio: customStudio, canvas } });
        saveLocalStudio(row.id, { studio: customStudio, canvas });
        saveSeed(row.id, `${STUDIO_LABELS[customStudio][L]} ${canvas.w}×${canvas.h}: `);
        return row.id;
      },
      c.failed,
    );
  }

  const card = (p: Preset) => (
    <PresetCard
      key={p.id}
      preset={p}
      lang={L}
      busy={busy === p.id}
      disabled={!!busy}
      onPick={() => startPreset(p)}
    />
  );

  let body: React.ReactNode;
  if (query.trim()) {
    body = (
      <div className="space-y-4">
        {results.length === 0 && <p className="text-sm text-white/60">{c.noResults}</p>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {results.map(card)}
          <button
            type="button"
            disabled={!!busy}
            onClick={() => startIdea(query.trim())}
            className="group flex min-h-[132px] flex-col items-start justify-between rounded-2xl border border-purple-400/40 bg-gradient-to-br from-purple-600/25 to-fuchsia-600/10 p-4 text-start transition hover:border-purple-300/70 hover:shadow-[0_0_28px_rgba(168,85,247,0.45)] disabled:opacity-60"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-fuchsia-500 shadow-[0_0_18px_rgba(217,70,239,0.6)]">
              {busy === "ai" ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Sparkles className="h-5 w-5" />
              )}
            </span>
            <span>
              <span className="line-clamp-2 block text-sm font-bold text-white" dir="auto">
                {fill(c.aiCard, { q: query.trim().slice(0, 60) })}
              </span>
              <span className="mt-0.5 block text-xs text-white/55">{c.aiSub}</span>
            </span>
          </button>
        </div>
      </div>
    );
  } else if (category === "foryou") {
    const recentList = recent.map(presetById).filter((p): p is Preset => !!p);
    const recommended = RECOMMENDED_PRESETS.map(presetById).filter(
      (p): p is Preset => !!p && !recent.includes(p.id),
    );
    body = (
      <div className="space-y-6">
        {recentList.length > 0 && <Section title={c.recent}>{recentList.map(card)}</Section>}
        <Section title={c.recommended}>{recommended.map(card)}</Section>
      </div>
    );
  } else if (category === "custom") {
    body = (
      <form
        className="max-w-md space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          startCustom();
        }}
      >
        <div className="flex items-end gap-3">
          <SizeInput label={c.width} value={w} onChange={setW} />
          <span className="pb-3 text-white/40">×</span>
          <SizeInput label={c.height} value={h} onChange={setH} />
        </div>
        <p className={`text-xs ${canvas ? "text-white/45" : "text-rose-300"}`}>
          {fill(c.customHint, { min: CANVAS_MIN, max: CANVAS_MAX })}
        </p>
        <div>
          <div className="mb-2 text-xs font-semibold text-white/60">{c.kind}</div>
          <div className="flex flex-wrap gap-2">
            {CUSTOM_STUDIOS.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={customStudio === s}
                onClick={() => setCustomStudio(s)}
                className={`rounded-full border px-3 py-1.5 text-sm transition ${customStudio === s ? "border-purple-400 bg-purple-500/25 text-white shadow-[0_0_14px_rgba(168,85,247,0.45)]" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10"}`}
              >
                {STUDIO_LABELS[s].emoji} {STUDIO_LABELS[s][L]}
              </button>
            ))}
          </div>
        </div>
        <button
          type="submit"
          disabled={!canvas || !!busy}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 via-fuchsia-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white shadow-[0_0_24px_rgba(168,85,247,0.4)] transition hover:opacity-95 disabled:opacity-50"
        >
          {busy === "custom" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {busy === "custom" ? c.creating : c.createCustom}
          {canvas && (
            <span className="text-white/70" dir="ltr">
              · <CanvasSize canvas={canvas} lang={L} />
            </span>
          )}
        </button>
      </form>
    );
  } else {
    body = (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {PRESETS.filter((p) => p.category === category).map(card)}
      </div>
    );
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            searchRef.current?.focus();
          }}
          className="fixed left-1/2 top-1/2 z-[81] flex max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-3xl border border-white/10 bg-[#0e0919]/90 p-5 text-white shadow-[0_20px_70px_rgba(168,85,247,0.25)] outline-none md:p-8"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <Dialog.Title className="text-xl font-extrabold md:text-2xl">{c.title}</Dialog.Title>
            <Dialog.Description className="sr-only">{c.search}</Dialog.Description>
            <Dialog.Close
              aria-label={c.close}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="relative mb-4">
            <Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-purple-300" />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.search}
              aria-label={c.search}
              maxLength={200}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim()) {
                  e.preventDefault();
                  const only = results.length === 1 ? results[0] : null;
                  if (only) startPreset(only);
                  else startIdea(query.trim());
                }
              }}
              className="w-full rounded-2xl border border-purple-400/30 bg-white/[0.04] py-3.5 pe-4 ps-12 text-base text-white placeholder:text-white/40 shadow-[0_0_24px_rgba(168,85,247,0.18)] outline-none transition focus:border-purple-400/70 focus:shadow-[0_0_32px_rgba(168,85,247,0.4)]"
            />
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-4 md:flex-row md:gap-6">
            <nav
              aria-label={c.title}
              className="-mx-1 flex shrink-0 gap-2 overflow-x-auto px-1 pb-1 md:mx-0 md:w-52 md:flex-col md:gap-1 md:overflow-visible md:px-0"
            >
              {CATEGORIES.map((cat) => {
                const active = !query.trim() && category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-current={active ? "true" : undefined}
                    onClick={() => {
                      setCategory(cat.id);
                      setQuery("");
                    }}
                    className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition md:rounded-xl md:border-transparent md:px-3 md:py-2.5 md:text-start ${active ? "border-purple-400/60 bg-purple-500/20 text-white md:border-purple-400/30 md:shadow-[0_0_18px_rgba(168,85,247,0.25)]" : "border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white md:bg-transparent"}`}
                  >
                    <span aria-hidden>{cat.emoji}</span>
                    {cat.label[L]}
                  </button>
                );
              })}
            </nav>
            <div className="min-h-[260px] flex-1 overflow-y-auto pe-1">{body}</div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 text-sm font-bold text-white/70">{title}</h3>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{children}</div>
    </section>
  );
}

function SizeInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex-1">
      <span className="mb-1.5 block text-xs font-semibold text-white/60">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={CANVAS_MIN}
        max={CANVAS_MAX}
        dir="ltr"
        value={value}
        onChange={(e) => onChange(e.target.value.slice(0, 5))}
        className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-white outline-none focus:border-purple-400/60"
      />
    </label>
  );
}

function PresetCard({
  preset,
  lang,
  busy,
  disabled,
  onPick,
}: {
  preset: Preset;
  lang: Lang;
  busy: boolean;
  disabled: boolean;
  onPick: () => void;
}) {
  const ratio = preset.canvas
    ? Math.min(1.6, Math.max(0.55, preset.canvas.w / preset.canvas.h))
    : 1.2;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onPick}
      className="group flex min-h-[132px] flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-start backdrop-blur transition hover:-translate-y-0.5 hover:border-purple-400/50 hover:bg-white/[0.07] hover:shadow-[0_0_28px_rgba(168,85,247,0.35)] disabled:pointer-events-none disabled:opacity-60"
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br ${preset.accent} text-xl shadow-[0_0_18px_rgba(168,85,247,0.45)] transition group-hover:scale-105`}
          aria-hidden
        >
          {busy ? <Loader2 className="h-5 w-5 animate-spin text-white" /> : preset.emoji}
        </span>
        {/* A tiny frame in the creation's shape. */}
        <span
          className="mt-1 h-7 rounded-[4px] border border-white/25 bg-white/5"
          style={{ width: `${Math.round(28 * ratio)}px` }}
          aria-hidden
        />
      </div>
      <span>
        <span className="block text-sm font-bold text-white">{preset.name[lang]}</span>
        <span className="mt-0.5 block text-xs text-white/50" dir="auto">
          {preset.canvas ? <CanvasSize canvas={preset.canvas} lang={lang} /> : preset.tag?.[lang]}
        </span>
      </span>
    </button>
  );
}
