import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const STORE_LANGS: Lang[] = ["he", "en", "ar", "ru", "es"];

export type StoreListing = {
  lang: Lang;
  name: string;
  /** App Store subtitle / slogan, at most 30 characters. */
  subtitle: string;
  /** Google Play short description, at most 80 characters. */
  tagline: string;
  description: string;
  keywords: string[];
  privacy: string;
};

type Source = { name: string; tagline?: string; category?: string; url?: string; creator?: string };

const T: Record<
  Lang,
  {
    tagline: (n: string) => string;
    slogan: string;
    body: (n: string, t: string) => string;
    features: string[];
    made: string;
    kw: string[];
    cat: Record<string, string>;
    privacy: (n: string, c: string) => string;
  }
> = localized({
  he: {
    slogan: "מהיר, יפה ומהנה",
    tagline: (n) => `${n} – חוויה מהירה ומהנה בכיס שלכם`,
    body: (n, t) => `${t}\n\n${n} נבנתה כדי להיות פשוטה, מהירה ויפה על כל מסך.`,
    features: [
      "עובדת גם בלי אינטרנט",
      "עיצוב כהה ונוח לעיניים",
      "ללא פרסומות וללא הרשמה",
      "נטענת בשנייה",
    ],
    made: "נוצר עם Cravio",
    kw: ["אפליקציה", "חינם", "מהיר", "בלי פרסומות"],
    cat: {
      space: "חלל",
      racing: "מרוצים",
      action: "אקשן",
      arcade: "ארקייד",
      puzzle: "פאזל",
      versus: "שני שחקנים",
    },
    privacy: (n, c) =>
      `מדיניות פרטיות – ${n}\n\n${n} אינה אוספת מידע אישי ואינה משתפת מידע עם צדדים שלישיים. נתוני משחק (כמו שיאים) נשמרים במכשיר שלכם בלבד.\n\nאם האפליקציה מבקשת גישה למצלמה או למיקרופון, הגישה משמשת רק לפעולה שביקשתם ואינה נשמרת.\n\nשאלות? פנו אל ${c}.\n\nעודכן לאחרונה: ${new Date().getFullYear()}`,
  },
  en: {
    slogan: "Fast, beautiful and fun",
    tagline: (n) => `${n} – a fast, delightful experience in your pocket`,
    body: (n, t) => `${t}\n\n${n} is built to be simple, fast and beautiful on every screen.`,
    features: [
      "Works offline",
      "Easy-on-the-eyes dark design",
      "No ads, no sign-up",
      "Loads in a second",
    ],
    made: "Made with Cravio",
    kw: ["app", "free", "fast", "no ads"],
    cat: {
      space: "space",
      racing: "racing",
      action: "action",
      arcade: "arcade",
      puzzle: "puzzle",
      versus: "two player",
    },
    privacy: (n, c) =>
      `Privacy Policy – ${n}\n\n${n} does not collect personal data and does not share data with third parties. Game data (such as high scores) is stored on your device only.\n\nIf the app asks for camera or microphone access, it is used only for the action you requested and is not stored.\n\nQuestions? Contact ${c}.\n\nLast updated: ${new Date().getFullYear()}`,
  },
  ar: {
    slogan: "سريع وجميل وممتع",
    tagline: (n) => `${n} – تجربة سريعة وممتعة في جيبك`,
    body: (n, t) => `${t}\n\nصُمّم ${n} ليكون بسيطًا وسريعًا وجميلًا على كل شاشة.`,
    features: [
      "يعمل دون إنترنت",
      "تصميم داكن مريح للعين",
      "بلا إعلانات وبلا تسجيل",
      "يُحمَّل في ثانية",
    ],
    made: "صُنع باستخدام Cravio",
    kw: ["تطبيق", "مجاني", "سريع", "بلا إعلانات"],
    cat: {
      space: "فضاء",
      racing: "سباق",
      action: "أكشن",
      arcade: "أركيد",
      puzzle: "ألغاز",
      versus: "لاعبان",
    },
    privacy: (n, c) =>
      `سياسة الخصوصية – ${n}\n\nلا يجمع ${n} بيانات شخصية ولا يشارك البيانات مع أطراف ثالثة. تُحفظ بيانات اللعب (مثل أعلى النتائج) على جهازك فقط.\n\nإذا طلب التطبيق الوصول إلى الكاميرا أو الميكروفون فيُستخدم ذلك فقط للإجراء الذي طلبته ولا يُحفظ.\n\nأسئلة؟ تواصل مع ${c}.\n\nآخر تحديث: ${new Date().getFullYear()}`,
  },
  ru: {
    slogan: "Быстро, красиво, весело",
    tagline: (n) => `${n} – быстро и увлекательно, прямо в кармане`,
    body: (n, t) => `${t}\n\n${n} создано простым, быстрым и красивым на любом экране.`,
    features: [
      "Работает офлайн",
      "Тёмный дизайн, бережный к глазам",
      "Без рекламы и регистрации",
      "Загружается за секунду",
    ],
    made: "Сделано в Cravio",
    kw: ["приложение", "бесплатно", "быстро", "без рекламы"],
    cat: {
      space: "космос",
      racing: "гонки",
      action: "экшен",
      arcade: "аркада",
      puzzle: "головоломка",
      versus: "для двоих",
    },
    privacy: (n, c) =>
      `Политика конфиденциальности – ${n}\n\n${n} не собирает персональные данные и не передаёт данные третьим лицам. Игровые данные (например, рекорды) хранятся только на вашем устройстве.\n\nЕсли приложение запрашивает доступ к камере или микрофону, он используется только для выбранного вами действия и не сохраняется.\n\nВопросы? Пишите: ${c}.\n\nОбновлено: ${new Date().getFullYear()}`,
  },
  es: {
    slogan: "Rápida, bonita y divertida",
    tagline: (n) => `${n}: una experiencia rápida y divertida en tu bolsillo`,
    body: (n, t) =>
      `${t}\n\n${n} está hecha para ser simple, rápida y bonita en cualquier pantalla.`,
    features: [
      "Funciona sin conexión",
      "Diseño oscuro y cómodo",
      "Sin anuncios ni registro",
      "Carga en un segundo",
    ],
    made: "Hecho con Cravio",
    kw: ["app", "gratis", "rápida", "sin anuncios"],
    cat: {
      space: "espacio",
      racing: "carreras",
      action: "acción",
      arcade: "arcade",
      puzzle: "puzle",
      versus: "dos jugadores",
    },
    privacy: (n, c) =>
      `Política de privacidad – ${n}\n\n${n} no recopila datos personales ni comparte datos con terceros. Los datos de juego (como récords) se guardan solo en tu dispositivo.\n\nSi la app pide acceso a la cámara o al micrófono, se usa solo para la acción que pediste y no se guarda.\n\n¿Preguntas? Escribe a ${c}.\n\nÚltima actualización: ${new Date().getFullYear()}`,
  },
});

/** Cuts text to at most max characters on a word boundary. */
export function clip(text: string, max: number): string {
  const s = text.replace(/\s+/g, " ").trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).trim() + "…";
}

/** Store listing text in one language: name ≤30, tagline ≤80, description ≤4000 (store limits). */
export function storeListing(lang: Lang, src: Source): StoreListing {
  const t = T[lang];
  const name = clip(src.name || "Cravio App", 30);
  const tagline = clip(src.tagline?.trim() || t.tagline(name), 80);
  const own = src.tagline?.trim();
  const subtitle = own && own.length <= 30 ? own : t.slogan;
  const lines = [
    t.body(name, tagline),
    "",
    ...t.features.map((f) => `• ${f}`),
    "",
    t.made + (src.url ? ` · ${src.url}` : ""),
  ];
  const cat = src.category && t.cat[src.category];
  const words = name
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .map((w) => w.toLowerCase());
  const keywords = [...new Set([...words, ...(cat ? [cat] : []), ...t.kw])].slice(0, 10);
  return {
    lang,
    name,
    subtitle,
    tagline,
    description: lines.join("\n").slice(0, 4000),
    keywords,
    privacy: t.privacy(name, src.creator || "the developer"),
  };
}

export function allListings(src: Source): StoreListing[] {
  return STORE_LANGS.map((l) => storeListing(l, src));
}
