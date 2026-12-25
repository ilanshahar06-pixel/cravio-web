import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type ThinkingCopy = {
  thinking: string;
  thought: (s: number) => string;
  reading: string;
  noticed: string;
  now: string;
  showMore: string;
  showLess: string;
  expand: string;
  collapse: string;
};

export const THINKING_COPY: Record<Lang, ThinkingCopy> = localized({
  he: {
    thinking: "חושב…",
    thought: (s) => `חשב ${s} שניות`,
    reading: "קורא את הבקשה",
    noticed: "מה זיהיתי",
    now: "עכשיו",
    showMore: "הצג עוד",
    showLess: "הצג פחות",
    expand: "הצגת המחשבות",
    collapse: "הסתרת המחשבות",
  },
  en: {
    thinking: "Thinking…",
    thought: (s) => `Thought for ${s}s`,
    reading: "Reading the request",
    noticed: "What I noticed",
    now: "Now",
    showMore: "Show more",
    showLess: "Show less",
    expand: "Show thinking",
    collapse: "Hide thinking",
  },
  ar: {
    thinking: "يفكّر…",
    thought: (s) => `فكّر ${s} ث`,
    reading: "قراءة الطلب",
    noticed: "ما لاحظته",
    now: "الآن",
    showMore: "عرض المزيد",
    showLess: "عرض أقل",
    expand: "إظهار التفكير",
    collapse: "إخفاء التفكير",
  },
  ru: {
    thinking: "Думаю…",
    thought: (s) => `Думал ${s} с`,
    reading: "Читаю запрос",
    noticed: "Что я заметил",
    now: "Сейчас",
    showMore: "Показать ещё",
    showLess: "Свернуть",
    expand: "Показать размышления",
    collapse: "Скрыть размышления",
  },
  es: {
    thinking: "Pensando…",
    thought: (s) => `Pensó ${s} s`,
    reading: "Leyendo la petición",
    noticed: "Lo que noté",
    now: "Ahora",
    showMore: "Ver más",
    showLess: "Ver menos",
    expand: "Mostrar razonamiento",
    collapse: "Ocultar razonamiento",
  },
});

export const thinkingCopy = (lang: Lang): ThinkingCopy => THINKING_COPY[lang] ?? THINKING_COPY.en;
