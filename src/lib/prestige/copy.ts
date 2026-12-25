import type { Lang } from "../i18n";
import type { BadgeId } from "./hall";
import { localized } from "@/lib/langs";

export type PrestigeCopy = {
  hallTitle: string;
  hallSub: string;
  resetIn: (d: number, h: number, m: number) => string;
  resetNote: string;
  champion: string;
  velocity: string;
  plays: string;
  likes: string;
  like: string;
  liked: string;
  likeSignIn: string;
  growth: string;
  newEntry: string;
  peakRank: string;
  weeksTop5: string;
  lines: (n: string) => string;
  created: string;
  published: string;
  creator: string;
  viewProfile: string;
  remix: string;
  remixing: string;
  protectedTip: string;
  specs: string;
  badgesTitle: string;
  badges: Record<BadgeId, string>;
  close: string;
  play: string;
  thisWeek: string;
};

const he: PrestigeCopy = {
  hallTitle: "היכל התהילה · Top 5 השבועי",
  hallSub: "מדורג לפי התנופה השבועית: משחקים חדשים + לייקים חדשים השבוע",
  resetIn: (d, h, m) => `הכתרה בעוד ${d ? `${d}י ` : ""}${h}ש ${m}ד`,
  resetNote: "הדירוג מתאפס בכל יום ראשון ב-00:00 UTC",
  champion: "👑 אלוף השבוע שעבר",
  velocity: "תנופה",
  plays: "משחקים",
  likes: "לייקים",
  like: "אהבתי",
  liked: "אהבת את זה",
  likeSignIn: "התחברו כדי לתת לייק",
  growth: "צמיחה שבועית",
  newEntry: "חדש השבוע",
  peakRank: "דירוג שיא",
  weeksTop5: "שבועות בטופ 5",
  lines: (n) => `${n} שורות קוד`,
  created: "נוצר",
  published: "פורסם",
  creator: "היוצר",
  viewProfile: "לפרופיל",
  remix: "רמיקס בלחיצה",
  remixing: "יוצר רמיקס…",
  protectedTip: "היוצר הגן על היצירה מפני רמיקס",
  specs: "מפרט מלא",
  badgesTitle: "תגי תהילה",
  badges: {
    finalist: "🏆 גמר טופ 5",
    twoWeeks: "🔥 שבועיים ברצף",
    threeWeeks: "⚡ 3 שבועות ברצף",
    legend: "👑 אגדת טופ 5",
  },
  close: "סגירה",
  play: "שחק",
  thisWeek: "השבוע",
};

const en: PrestigeCopy = {
  hallTitle: "Hall of Fame · Weekly Top 5",
  hallSub: "Ranked by weekly velocity: new plays + new likes this week",
  resetIn: (d, h, m) => `Coronation in ${d ? `${d}d ` : ""}${h}h ${m}m`,
  resetNote: "Rankings reset every Sunday at 00:00 UTC",
  champion: "👑 Last week's champion",
  velocity: "Velocity",
  plays: "Plays",
  likes: "Likes",
  like: "Like",
  liked: "Liked",
  likeSignIn: "Sign in to like",
  growth: "Weekly growth",
  newEntry: "New this week",
  peakRank: "Peak rank",
  weeksTop5: "Weeks in Top 5",
  lines: (n) => `${n} lines of code`,
  created: "Created",
  published: "Published",
  creator: "Creator",
  viewProfile: "View profile",
  remix: "One-click remix",
  remixing: "Remixing…",
  protectedTip: "The creator protected this creation from remixing",
  specs: "Deep specs",
  badgesTitle: "Fame badges",
  badges: {
    finalist: "🏆 Top 5 Finalist",
    twoWeeks: "🔥 2 weeks in a row",
    threeWeeks: "⚡ 3 weeks in a row",
    legend: "👑 Top 5 Legend",
  },
  close: "Close",
  play: "Play",
  thisWeek: "this week",
};

const ar: PrestigeCopy = {
  hallTitle: "قاعة المشاهير · أفضل 5 أسبوعيًا",
  hallSub: "مرتّب حسب الزخم الأسبوعي: مرات لعب جديدة + إعجابات جديدة هذا الأسبوع",
  resetIn: (d, h, m) => `التتويج بعد ${d ? `${d}ي ` : ""}${h}س ${m}د`,
  resetNote: "يُعاد الترتيب كل أحد عند 00:00 UTC",
  champion: "👑 بطل الأسبوع الماضي",
  velocity: "الزخم",
  plays: "مرات اللعب",
  likes: "الإعجابات",
  like: "إعجاب",
  liked: "أعجبك",
  likeSignIn: "سجّل الدخول للإعجاب",
  growth: "النمو الأسبوعي",
  newEntry: "جديد هذا الأسبوع",
  peakRank: "أعلى ترتيب",
  weeksTop5: "أسابيع في أفضل 5",
  lines: (n) => `${n} سطر كود`,
  created: "أُنشئ",
  published: "نُشر",
  creator: "المبدع",
  viewProfile: "الملف الشخصي",
  remix: "ريمكس بنقرة",
  remixing: "جارٍ الريمكس…",
  protectedTip: "قام المبدع بحماية هذا العمل من الريمكس",
  specs: "المواصفات الكاملة",
  badgesTitle: "شارات الشهرة",
  badges: {
    finalist: "🏆 نهائي أفضل 5",
    twoWeeks: "🔥 أسبوعان متتاليان",
    threeWeeks: "⚡ 3 أسابيع متتالية",
    legend: "👑 أسطورة أفضل 5",
  },
  close: "إغلاق",
  play: "العب",
  thisWeek: "هذا الأسبوع",
};

const ru: PrestigeCopy = {
  hallTitle: "Зал славы · Топ-5 недели",
  hallSub: "Рейтинг по недельному импульсу: новые запуски + новые лайки за неделю",
  resetIn: (d, h, m) => `Коронация через ${d ? `${d}д ` : ""}${h}ч ${m}м`,
  resetNote: "Рейтинг обнуляется каждое воскресенье в 00:00 UTC",
  champion: "👑 Чемпион прошлой недели",
  velocity: "Импульс",
  plays: "Запуски",
  likes: "Лайки",
  like: "Нравится",
  liked: "Вам нравится",
  likeSignIn: "Войдите, чтобы поставить лайк",
  growth: "Рост за неделю",
  newEntry: "Новинка недели",
  peakRank: "Лучшее место",
  weeksTop5: "Недель в топ-5",
  lines: (n) => `${n} строк кода`,
  created: "Создано",
  published: "Опубликовано",
  creator: "Автор",
  viewProfile: "Профиль",
  remix: "Ремикс в один клик",
  remixing: "Создаём ремикс…",
  protectedTip: "Автор защитил работу от ремикса",
  specs: "Полные характеристики",
  badgesTitle: "Значки славы",
  badges: {
    finalist: "🏆 Финалист топ-5",
    twoWeeks: "🔥 2 недели подряд",
    threeWeeks: "⚡ 3 недели подряд",
    legend: "👑 Легенда топ-5",
  },
  close: "Закрыть",
  play: "Играть",
  thisWeek: "за неделю",
};

const es: PrestigeCopy = {
  hallTitle: "Salón de la fama · Top 5 semanal",
  hallSub: "Clasificado por impulso semanal: nuevas partidas + nuevos me gusta esta semana",
  resetIn: (d, h, m) => `Coronación en ${d ? `${d}d ` : ""}${h}h ${m}m`,
  resetNote: "El ranking se reinicia cada domingo a las 00:00 UTC",
  champion: "👑 Campeón de la semana pasada",
  velocity: "Impulso",
  plays: "Partidas",
  likes: "Me gusta",
  like: "Me gusta",
  liked: "Te gusta",
  likeSignIn: "Inicia sesión para dar me gusta",
  growth: "Crecimiento semanal",
  newEntry: "Nuevo esta semana",
  peakRank: "Mejor puesto",
  weeksTop5: "Semanas en el Top 5",
  lines: (n) => `${n} líneas de código`,
  created: "Creado",
  published: "Publicado",
  creator: "Creador",
  viewProfile: "Ver perfil",
  remix: "Remix en un clic",
  remixing: "Haciendo remix…",
  protectedTip: "El creador protegió esta creación contra remix",
  specs: "Ficha completa",
  badgesTitle: "Insignias de fama",
  badges: {
    finalist: "🏆 Finalista Top 5",
    twoWeeks: "🔥 2 semanas seguidas",
    threeWeeks: "⚡ 3 semanas seguidas",
    legend: "👑 Leyenda Top 5",
  },
  close: "Cerrar",
  play: "Jugar",
  thisWeek: "esta semana",
};

export const PRESTIGE_COPY: Record<Lang, PrestigeCopy> = localized({ he, en, ar, ru, es });
export const prestigeCopy = (lang: Lang): PrestigeCopy => PRESTIGE_COPY[lang] ?? en;
