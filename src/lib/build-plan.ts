/**
 * A build's own task list, read from what the person asked for: 2 to 5 steps that name the
 * actual parts of this creation ("Build the leaderboard", "Save scores on the device"...),
 * in the person's language whatever language the prompt is in.
 */
import type { Lang } from "@/lib/i18n";

/** A string in every core language (the others fall back to English when read with `pick`). */
import type { Localized } from "@/lib/langs";
import { tx } from "@/lib/langs";
import { localized } from "@/lib/langs";
type Text = Localized<string>;
type Topic = { id: string; re: RegExp; name: Text; step: Text };

const TOPICS: Topic[] = [
  {
    id: "score",
    re: /score|leaderboard|high.?score|ניקוד|שיאים|טבלת שיא|נקודות|نقاط|نتيج|متصدر|сч[её]т|очк|рекорд|лидер|puntuaci|marcador|récord|clasificaci/i,
    name: {
      he: "מנגנון הניקוד",
      en: "the scoring system",
      ar: "نظام النقاط",
      ru: "систему очков",
      es: "el sistema de puntos",
    },
    step: {
      he: "בניית הניקוד וטבלת השיאים",
      en: "Build scoring and the leaderboard",
      ar: "بناء النقاط ولوحة المتصدرين",
      ru: "Собрать очки и таблицу рекордов",
      es: "Crear la puntuación y la tabla de récords",
    },
  },
  {
    id: "save",
    re: /\bsave|saving|storage|persist|remember|שמיר|שמור|תזכור|לזכור|حفظ|احفظ|сохран|запомин|guardar|guarda|almacen|recordar/i,
    name: {
      he: "שמירת הנתונים",
      en: "saving data",
      ar: "حفظ البيانات",
      ru: "сохранение данных",
      es: "el guardado de datos",
    },
    step: {
      he: "שמירה מקומית במכשיר",
      en: "Save on the device",
      ar: "الحفظ على الجهاز",
      ru: "Сохранение на устройстве",
      es: "Guardar en el dispositivo",
    },
  },
  {
    id: "levels",
    re: /level|stage|difficult|שלב|רמות|קושי|مستو|مرحل|صعوب|уров|этап|сложн|nivel|etapa|dificultad/i,
    name: {
      he: "השלבים והקושי",
      en: "levels and difficulty",
      ar: "المراحل والصعوبة",
      ru: "уровни и сложность",
      es: "los niveles y la dificultad",
    },
    step: {
      he: "תכנון השלבים ועליית הקושי",
      en: "Design levels and rising difficulty",
      ar: "تصميم المراحل وتدرج الصعوبة",
      ru: "Продумать уровни и рост сложности",
      es: "Diseñar niveles y dificultad creciente",
    },
  },
  {
    id: "enemies",
    re: /enem|boss|collision|physics|gravity|jump|shoot|אויב|בוס|התנגש|פיזיק|כבידה|קפיצ|ירי|عدو|أعداء|تصادم|فيزياء|قفز|враг|босс|столкн|физик|прыж|стрел|enemig|jefe|colisi|física|salt|dispar/i,
    name: {
      he: "המכניקה והפיזיקה",
      en: "the mechanics and physics",
      ar: "الآليات والفيزياء",
      ru: "механику и физику",
      es: "la mecánica y la física",
    },
    step: {
      he: "אויבים, התנגשויות ופיזיקה",
      en: "Enemies, collisions and physics",
      ar: "الأعداء والتصادمات والفيزياء",
      ru: "Враги, столкновения и физика",
      es: "Enemigos, colisiones y física",
    },
  },
  {
    id: "sound",
    re: /sound|music|audio|sfx|צליל|סאונד|מוזיק|שמע|صوت|أصوات|موسيق|звук|музык|sonido|música|audio/i,
    name: { he: "הצלילים", en: "the sound", ar: "الأصوات", ru: "звук", es: "el sonido" },
    step: {
      he: "שילוב צלילים ומוזיקה",
      en: "Add sound effects and music",
      ar: "إضافة المؤثرات والموسيقى",
      ru: "Добавить звуки и музыку",
      es: "Añadir efectos y música",
    },
  },
  {
    id: "timer",
    re: /timer|countdown|stopwatch|clock|טיימר|שעון|ספירה לאחור|זמן קצוב|مؤقت|عد تنازلي|ساعة|таймер|обратн|секундомер|temporizador|cuenta atrás|cronómetro|reloj/i,
    name: { he: "ניהול הזמן", en: "timing", ar: "التوقيت", ru: "время", es: "el tiempo" },
    step: {
      he: "טיימר וספירה לאחור",
      en: "Timer and countdown",
      ar: "المؤقت والعد التنازلي",
      ru: "Таймер и обратный отсчёт",
      es: "Temporizador y cuenta atrás",
    },
  },
  {
    id: "multiplayer",
    re: /multiplayer|two players|2 players|pvp|versus|מרובה משתתפים|שני שחקנים|2 שחקנים|متعدد اللاعبين|لاعبين|мультиплеер|два игрока|multijugador|dos jugadores/i,
    name: {
      he: "מצב מרובה שחקנים",
      en: "multiplayer",
      ar: "اللعب الجماعي",
      ru: "мультиплеер",
      es: "el multijugador",
    },
    step: {
      he: "מצב שני שחקנים ותורות",
      en: "Two-player mode and turns",
      ar: "وضع لاعبين والأدوار",
      ru: "Режим на двоих и ходы",
      es: "Modo de dos jugadores y turnos",
    },
  },
  {
    id: "auth",
    re: /login|log in|sign.?in|sign.?up|account|register|התחבר|כניסה|הרשמ|חשבון|تسجيل|حساب|دخول|вход|регистрац|аккаунт|iniciar sesi|registr|cuenta/i,
    name: {
      he: "החשבונות והכניסה",
      en: "accounts and sign-in",
      ar: "الحسابات والدخول",
      ru: "аккаунты и вход",
      es: "las cuentas y el acceso",
    },
    step: {
      he: "מסך כניסה וחשבונות",
      en: "Sign-in screen and accounts",
      ar: "شاشة الدخول والحسابات",
      ru: "Экран входа и аккаунты",
      es: "Pantalla de acceso y cuentas",
    },
  },
  {
    id: "form",
    re: /\bform\b|contact|survey|questionnaire|טופס|צור קשר|סקר|שאלון|نموذج|اتصل|استبيان|форм|контакт|опрос|formulario|contacto|encuesta/i,
    name: { he: "הטופס", en: "the form", ar: "النموذج", ru: "форму", es: "el formulario" },
    step: {
      he: "טופס עם בדיקת שדות",
      en: "Form with field checks",
      ar: "نموذج مع التحقق من الحقول",
      ru: "Форма с проверкой полей",
      es: "Formulario con validación",
    },
  },
  {
    id: "list",
    re: /todo|to-do|task|checklist|reminder|משימ|רשימ|תזכורת|مهام|مهمة|قائمة|تذكير|задач|список|напомин|tarea|lista|recordatorio/i,
    name: {
      he: "ניהול המשימות",
      en: "task management",
      ar: "إدارة المهام",
      ru: "управление задачами",
      es: "la gestión de tareas",
    },
    step: {
      he: "הוספה, עריכה וסימון פריטים",
      en: "Add, edit and check off items",
      ar: "إضافة العناصر وتعديلها وتحديدها",
      ru: "Добавление, правка и отметка пунктов",
      es: "Añadir, editar y marcar elementos",
    },
  },
  {
    id: "chart",
    re: /chart|graph|dashboard|statistic|analytics|report|גרף|תרשים|דשבורד|לוח בקרה|סטטיסטיק|דוח|رسم بياني|لوحة|إحصاء|تقرير|график|диаграм|дашборд|статист|отч[её]т|gráfic|panel|estadístic|informe/i,
    name: {
      he: "הנתונים והגרפים",
      en: "the data and charts",
      ar: "البيانات والرسوم",
      ru: "данные и графики",
      es: "los datos y gráficos",
    },
    step: {
      he: "גרפים ולוח נתונים",
      en: "Charts and a data dashboard",
      ar: "رسوم بيانية ولوحة بيانات",
      ru: "Графики и панель данных",
      es: "Gráficos y panel de datos",
    },
  },
  {
    id: "shop",
    re: /shop|store|cart|checkout|product|price|ecommerce|חנות|עגלה|מוצר|מחיר|קנייה|متجر|سلة|منتج|سعر|магазин|корзин|товар|цен|tienda|carrito|producto|precio/i,
    name: { he: "החנות", en: "the store", ar: "المتجر", ru: "магазин", es: "la tienda" },
    step: {
      he: "קטלוג מוצרים ועגלת קניות",
      en: "Product catalog and cart",
      ar: "كتالوج المنتجات والسلة",
      ru: "Каталог товаров и корзина",
      es: "Catálogo y carrito",
    },
  },
  {
    id: "search",
    re: /search|filter|sort|חיפוש|סינון|מיון|بحث|تصفية|ترتيب|поиск|фильтр|сортир|buscar|búsqueda|filtr|ordenar/i,
    name: {
      he: "החיפוש והסינון",
      en: "search and filters",
      ar: "البحث والتصفية",
      ru: "поиск и фильтры",
      es: "la búsqueda y los filtros",
    },
    step: {
      he: "חיפוש, סינון ומיון",
      en: "Search, filters and sorting",
      ar: "البحث والتصفية والترتيب",
      ru: "Поиск, фильтры и сортировка",
      es: "Búsqueda, filtros y orden",
    },
  },
  {
    id: "gallery",
    re: /gallery|photo|image|portfolio|גלרי|תמונ|תיק עבודות|معرض|صور|صورة|галере|фото|изображ|портфолио|galer|foto|imagen|portafolio/i,
    name: { he: "התמונות", en: "the images", ar: "الصور", ru: "изображения", es: "las imágenes" },
    step: {
      he: "גלריית תמונות",
      en: "Image gallery",
      ar: "معرض الصور",
      ru: "Галерея изображений",
      es: "Galería de imágenes",
    },
  },
  {
    id: "calendar",
    re: /calendar|schedule|booking|appointment|reservation|יומן|לוח שנה|הזמנ|פגיש|תיאום|تقويم|حجز|موعد|جدول|календар|расписан|бронир|запис|calendario|reserva|cita|agenda/i,
    name: {
      he: "היומן וההזמנות",
      en: "the calendar and bookings",
      ar: "التقويم والحجوزات",
      ru: "календарь и записи",
      es: "el calendario y las reservas",
    },
    step: {
      he: "יומן וקביעת תורים",
      en: "Calendar and bookings",
      ar: "التقويم والحجوزات",
      ru: "Календарь и запись",
      es: "Calendario y reservas",
    },
  },
  {
    id: "quiz",
    re: /quiz|trivia|questions|חידון|טריוויה|שאלות|اختبار|مسابقة|أسئلة|викторин|вопрос|cuestionario|preguntas|trivia/i,
    name: {
      he: "השאלות והתשובות",
      en: "the questions",
      ar: "الأسئلة",
      ru: "вопросы",
      es: "las preguntas",
    },
    step: {
      he: "שאלות, תשובות ומשוב",
      en: "Questions, answers and feedback",
      ar: "الأسئلة والإجابات والتقييم",
      ru: "Вопросы, ответы и разбор",
      es: "Preguntas, respuestas y feedback",
    },
  },
  {
    id: "touch",
    re: /mobile|touch|swipe|responsive|phone|נייד|מגע|החלק|טלפון|מובייל|جوال|لمس|سحب|هاتف|мобил|сенсор|свайп|телефон|móvil|táctil|deslizar|teléfono/i,
    name: {
      he: "השליטה במגע",
      en: "touch controls",
      ar: "التحكم باللمس",
      ru: "сенсорное управление",
      es: "el control táctil",
    },
    step: {
      he: "התאמה למגע ולמסכים קטנים",
      en: "Fit touch and small screens",
      ar: "التوافق مع اللمس والشاشات الصغيرة",
      ru: "Адаптация под касания и малые экраны",
      es: "Adaptar a táctil y pantallas pequeñas",
    },
  },
  {
    id: "design",
    re: /animat|neon|theme|dark mode|colou?r|design|style|font|אנימצי|ניאון|עיצוב|צבע|ערכת נושא|מצב כהה|פונט|حرك|نيون|تصميم|لون|ألوان|анимац|неон|дизайн|цвет|тем[аы]|animaci|diseño|colore?s?|tema/i,
    name: { he: "העיצוב", en: "the design", ar: "التصميم", ru: "дизайн", es: "el diseño" },
    step: {
      he: "עיצוב ואנימציות",
      en: "Design and animation",
      ar: "التصميم والحركة",
      ru: "Дизайн и анимация",
      es: "Diseño y animación",
    },
  },
];

const ANALYZE: Record<Lang, (name: string) => string> = localized({
  he: (n) => `ניתוח ${n}`,
  en: (n) => `Analyze ${n}`,
  ar: (n) => `تحليل ${n}`,
  ru: (n) => `Разбор: ${n}`,
  es: (n) => `Analizar ${n}`,
});

const FINISH: Record<Lang, { polish: string; check: string; code: string }> = localized({
  he: { polish: "עיצוב ובדיקה", check: "בדיקה ושמירה", code: "כתיבת הקוד" },
  en: { polish: "Polish and test", check: "Check and save", code: "Write the code" },
  ar: { polish: "التصميم والفحص", check: "الفحص والحفظ", code: "كتابة الكود" },
  ru: { polish: "Оформление и проверка", check: "Проверить и сохранить", code: "Написать код" },
  es: { polish: "Pulir y probar", check: "Revisar y guardar", code: "Escribir el código" },
});

type Kind = "game" | "site" | "app";
const KIND_RE: Record<Exclude<Kind, "app">, RegExp> = {
  game: /game|play|arcade|puzzle|platformer|shooter|משחק|ארקייד|פאזל|لعبة|ألعاب|игр|аркад|головолом|juego|arcade|rompecabezas/i,
  site: /website|landing|homepage|portfolio|blog|אתר|דף נחיתה|בלוג|موقع|صفحة هبوط|مدونة|сайт|лендинг|блог|sitio|web|página de aterrizaje|blog/i,
};
const GENERIC: Record<Kind, Record<Lang, [string, string]>> = {
  game: localized({
    he: ["תכנון מכניקת המשחק", "בניית השליטה והעולם"],
    en: ["Plan the game mechanics", "Build controls and the world"],
    ar: ["تخطيط آليات اللعبة", "بناء التحكم والعالم"],
    ru: ["Продумать механику игры", "Собрать управление и мир"],
    es: ["Planear la mecánica del juego", "Crear controles y el mundo"],
  }),
  site: localized({
    he: ["תכנון המבנה והתוכן", "בניית העמודים והניווט"],
    en: ["Plan the structure and content", "Build the pages and navigation"],
    ar: ["تخطيط البنية والمحتوى", "بناء الصفحات والتنقل"],
    ru: ["Спланировать структуру и контент", "Собрать страницы и навигацию"],
    es: ["Planear la estructura y el contenido", "Crear las páginas y la navegación"],
  }),
  app: localized({
    he: ["הבנת הבקשה", "תכנון המסכים והזרימה"],
    en: ["Understand the request", "Plan the screens and flow"],
    ar: ["فهم الطلب", "تخطيط الشاشات والتدفق"],
    ru: ["Понять запрос", "Спланировать экраны и сценарий"],
    es: ["Entender la petición", "Planear las pantallas y el flujo"],
  }),
};

/** The parts of the creation the prompt asks for, most specific first (at most 3). */
export function detectTopics(prompt: string): Topic[] {
  const text = prompt.slice(0, 4000);
  return TOPICS.filter((t) => t.re.test(text))
    .sort((a, b) => (a.id === "design" ? 1 : 0) - (b.id === "design" ? 1 : 0))
    .slice(0, 3);
}

export function creationKind(prompt: string): Kind {
  if (KIND_RE.game.test(prompt)) return "game";
  if (KIND_RE.site.test(prompt)) return "site";
  return "app";
}

/** 2 to 5 steps that describe this build, in `lang`. */
export function planSteps(prompt: string, lang: Lang): string[] {
  const f = FINISH[lang] ?? FINISH.en;
  const topics = detectTopics(prompt);
  if (!topics.length) {
    const [a, b] = GENERIC[creationKind(prompt)][lang] ?? GENERIC.app.en;
    return [a, b, f.code, f.check];
  }
  const steps = [ANALYZE[lang](tx(topics[0].name, lang)), ...topics.map((t) => tx(t.step, lang))];
  steps.push(topics.some((t) => t.id === "design") ? f.check : f.polish);
  return steps.slice(0, 5);
}

/** What Cravio understood from the prompt, for the Thinking block. */
export function understood(prompt: string, lang: Lang): string[] {
  return detectTopics(prompt).map((t) => tx(t.name, lang));
}

/**
 * The step in progress for a plan of `count` steps. A build is one request that answers at the
 * end, so steps follow the expected time; the last one stays in progress until the real answer.
 */
export function planActiveStep(count: number, elapsedMs: number, expectedMs: number): number {
  if (count <= 1) return 0;
  const share = expectedMs > 0 ? Math.max(0, elapsedMs) / expectedMs : 0;
  // The first step is quick, the last one starts near the end; the middle ones share the rest.
  const starts = Array.from({ length: count }, (_, i) =>
    i === 0 ? 0 : i === count - 1 ? 0.85 : 0.1 + ((0.75 - 0.1) * (i - 1)) / Math.max(1, count - 2),
  );
  let index = 0;
  for (let i = 0; i < count; i++) if (share >= starts[i]) index = i;
  return index;
}
