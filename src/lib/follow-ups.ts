// "What next?" ideas shown after a build (Settings → Build & AI → follow-up suggestions).
// Tapping one puts it in the prompt box to edit or send; nothing is sent on its own.
import { localized, type Lang } from "@/lib/langs";
import { looksLikeGame } from "@/lib/project-card";

type FollowCopy = { title: string; game: [string, string, string]; app: [string, string, string] };

export const FOLLOW_UP_COPY: Record<Lang, FollowCopy> = localized<FollowCopy>({
  he: {
    title: "מה עכשיו?",
    game: ["הוסף צלילים ומוזיקת רקע", "הוסף מסך פתיחה ושיא אישי", "הפוך את המשחק קשה יותר ככל שמתקדמים"],
    app: ["התאם את העיצוב לטלפון", "הוסף מצב כהה ובהיר", "הוסף מסך הסבר קצר בפתיחה"],
  },
  en: {
    title: "What next?",
    game: ["Add sound effects and background music", "Add a start screen and a high score", "Make it harder as the player progresses"],
    app: ["Make it look great on phones", "Add a dark and light mode", "Add a short welcome screen"],
  },
  ar: {
    title: "ماذا بعد؟",
    game: ["أضف مؤثرات صوتية وموسيقى خلفية", "أضف شاشة بداية وأعلى نتيجة", "اجعل اللعبة أصعب مع التقدم"],
    app: ["اجعل التصميم مناسبًا للهاتف", "أضف وضعًا داكنًا وفاتحًا", "أضف شاشة ترحيب قصيرة"],
  },
  ru: {
    title: "Что дальше?",
    game: ["Добавь звуки и фоновую музыку", "Добавь стартовый экран и рекорд", "Пусть игра усложняется по ходу"],
    app: ["Адаптируй дизайн под телефон", "Добавь тёмную и светлую тему", "Добавь короткий экран приветствия"],
  },
  es: {
    title: "¿Y ahora qué?",
    game: ["Añade efectos de sonido y música de fondo", "Añade una pantalla de inicio y un récord", "Haz que sea más difícil al avanzar"],
    app: ["Adáptalo bien a los móviles", "Añade modo oscuro y claro", "Añade una breve pantalla de bienvenida"],
  },
});

/** Three ideas that fit the creation: game ideas for games, app ideas for everything else. */
export function followUpIdeas(code: string | null | undefined, lang: Lang): readonly string[] {
  const c = FOLLOW_UP_COPY[lang] ?? FOLLOW_UP_COPY.en;
  return looksLikeGame(code ?? null) ? c.game : c.app;
}
