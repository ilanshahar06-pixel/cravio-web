import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createProject } from "@/lib/projects.functions";
import { useI18n } from "@/lib/i18n";
import { CanvasSize } from "@/components/studio/CanvasSize";
import {
  RECOMMENDED_PRESETS,
  presetById,
  rememberPreset,
  saveLocalStudio,
  saveSeed,
  type Lang,
  type Preset,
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
  const { busy, run, createFn } = useStartCreation(() => onOpenChange(false));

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

  const recommended = RECOMMENDED_PRESETS.map(presetById).filter((p): p is Preset => !!p);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-2xl data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          dir={dir}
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

          <div className="min-h-[260px] flex-1 overflow-y-auto pe-1">
            <Section title={c.recommended}>{recommended.map(card)}</Section>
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
