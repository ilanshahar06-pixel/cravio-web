// "Build & Learn": an optional card after each build that explains, in plain words, what was just
// built (layout, interaction, logic) and one tweak to try next. Off by default; the choice is kept
// on this device and read only after hydration. The card is worked out from the code itself, so it
// costs nothing and never waits for the AI. Pure, browser- and Node-safe.

import { localized, type Lang } from "@/lib/langs";

export const BUILD_LEARN_KEY = "cravio_build_learn";
export const BUILD_LEARN_EVENT = "cravio:build-learn";

type Store = Pick<Storage, "getItem" | "setItem"> | null | undefined;

function browserStore(): Store {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Whether Build & Learn is on (false on the server, before hydration, and by default). */
export function readBuildLearn(storage: Store = browserStore()): boolean {
  try {
    return storage?.getItem(BUILD_LEARN_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeBuildLearn(on: boolean, storage: Store = browserStore()): void {
  try {
    storage?.setItem(BUILD_LEARN_KEY, on ? "1" : "0");
  } catch {
    /* private mode */
  }
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(BUILD_LEARN_EVENT, { detail: on }));
}

/** What the code does, found by simple patterns (no parsing, no AI). */
export type LearnTraits = {
  canvas: boolean;
  loop: boolean;
  keys: boolean;
  touch: boolean;
  clicks: boolean;
  forms: boolean;
  saves: boolean;
  grid: boolean;
  flex: boolean;
  timer: boolean;
  sound: boolean;
  random: boolean;
  score: boolean;
};

export function learnTraits(code: string): LearnTraits {
  const c = code.slice(0, 200_000);
  return {
    canvas: /<canvas[\s>]/i.test(c),
    loop: /requestAnimationFrame\s*\(/.test(c),
    keys: /addEventListener\(\s*['"]key(down|up)['"]|onkey(down|up)\s*=/i.test(c),
    touch: /touch(start|move|end)|pointer(down|move|up)/i.test(c),
    clicks: /addEventListener\(\s*['"]click['"]|onclick\s*=/i.test(c),
    forms: /<(input|textarea|select)[\s>]/i.test(c),
    saves: /localStorage\.(setItem|getItem)/.test(c),
    grid: /display\s*:\s*grid|grid-template/i.test(c),
    flex: /display\s*:\s*flex/i.test(c),
    timer: /set(Interval|Timeout)\s*\(/.test(c),
    sound: /AudioContext|new Audio\(|<audio[\s>]/.test(c),
    random: /Math\.random\(\)/.test(c),
    score: /\bscore\b|\bpoints?\b/i.test(c),
  };
}

type LearnCopy = {
  title: string;
  toggle: string;
  hint: string;
  tryIt: string;
  layout: { canvas: string; grid: string; flex: string; plain: string };
  interaction: { keysTouch: string; keys: string; touch: string; clicks: string; forms: string; none: string };
  logic: { loop: string; timer: string; saves: string; random: string; plain: string };
  tweak: { score: string; sound: string; saves: string; theme: string };
};

export const LEARN_COPY = localized<LearnCopy>({
  he: {
    title: "בנה ולמד",
    toggle: "בנה ולמד",
    hint: "אחרי כל בנייה, כרטיס קצר שמסביר במילים פשוטות מה נבנה ומה כדאי לנסות.",
    tryIt: "נסה את זה",
    layout: {
      canvas: "🎨 מבנה: הכל מצויר על \"קנבס\" — משטח ציור שהקוד מצייר עליו שוב ושוב.",
      grid: "🧱 מבנה: רשת (Grid) שמסדרת את החלקים בשורות ועמודות.",
      flex: "🧱 מבנה: שורות וטורים גמישים (Flexbox) שמסתדרים לבד לפי גודל המסך.",
      plain: "🧱 מבנה: עמוד אחד עם כותרת, תוכן וכפתורים מסודרים מלמעלה למטה.",
    },
    interaction: {
      keysTouch: "🎮 אינטראקציה: אפשר לשחק עם המקלדת וגם עם מגע בטלפון.",
      keys: "⌨️ אינטראקציה: המקשים במקלדת שולטים במה שקורה.",
      touch: "👆 אינטראקציה: נגיעות וגרירות על המסך מפעילות את היצירה.",
      clicks: "👆 אינטראקציה: לחיצה על כפתורים מפעילה פעולות.",
      forms: "✍️ אינטראקציה: שדות שבהם המשתמש מקליד או בוחר.",
      none: "👀 אינטראקציה: בעיקר לצפייה — אין עדיין כפתורים או שליטה.",
    },
    logic: {
      loop: "⚙️ לוגיקה: \"לולאת משחק\" שרצה כ־60 פעמים בשנייה ומעדכנת את התמונה.",
      timer: "⏱️ לוגיקה: טיימר שמפעיל משהו כל כמה זמן.",
      saves: "💾 לוגיקה: הנתונים נשמרים במכשיר, כך שהם נשארים גם אחרי רענון.",
      random: "🎲 לוגיקה: מקריות שמשנה את התוצאה בכל פעם.",
      plain: "⚙️ לוגיקה: הקוד מגיב לפעולות של המשתמש ומעדכן את המסך.",
    },
    tweak: {
      score: "הוסף טבלת שיאים שנשמרת במכשיר",
      sound: "הוסף צלילים קצרים לכל פעולה",
      saves: "שמור את ההתקדמות של המשתמש גם אחרי רענון",
      theme: "החלף את ערכת הצבעים למצב ניאון כהה",
    },
  },
  en: {
    title: "Build & Learn",
    toggle: "Build & Learn",
    hint: "After each build, a short plain-language card on what was built and one thing to try.",
    tryIt: "Try this",
    layout: {
      canvas: "🎨 Layout: everything is drawn on a canvas — a drawing surface the code repaints again and again.",
      grid: "🧱 Layout: a grid that lines the pieces up in rows and columns.",
      flex: "🧱 Layout: flexible rows and columns (Flexbox) that rearrange themselves for any screen.",
      plain: "🧱 Layout: one page with a title, content and buttons from top to bottom.",
    },
    interaction: {
      keysTouch: "🎮 Interaction: play with the keyboard or by touch on a phone.",
      keys: "⌨️ Interaction: keyboard keys control what happens.",
      touch: "👆 Interaction: taps and drags on the screen drive it.",
      clicks: "👆 Interaction: clicking buttons triggers actions.",
      forms: "✍️ Interaction: fields where people type or choose.",
      none: "👀 Interaction: mostly for viewing — no buttons or controls yet.",
    },
    logic: {
      loop: "⚙️ Logic: a game loop runs about 60 times a second and updates the picture.",
      timer: "⏱️ Logic: a timer runs something every so often.",
      saves: "💾 Logic: data is saved on the device, so it stays after a refresh.",
      random: "🎲 Logic: randomness changes the outcome every time.",
      plain: "⚙️ Logic: the code reacts to what people do and updates the screen.",
    },
    tweak: {
      score: "Add a high-score table saved on the device",
      sound: "Add short sound effects to every action",
      saves: "Keep people's progress after a refresh",
      theme: "Switch the colors to a dark neon theme",
    },
  },
  ar: {
    title: "ابنِ وتعلّم",
    toggle: "ابنِ وتعلّم",
    hint: "بعد كل بناء، بطاقة قصيرة بلغة بسيطة عمّا بُني وشيء واحد لتجربته.",
    tryIt: "جرّب هذا",
    layout: {
      canvas: "🎨 التخطيط: كل شيء مرسوم على لوحة (canvas) يعيد الكود رسمها مرارًا.",
      grid: "🧱 التخطيط: شبكة ترتّب الأجزاء في صفوف وأعمدة.",
      flex: "🧱 التخطيط: صفوف وأعمدة مرنة (Flexbox) تتكيّف مع أي شاشة.",
      plain: "🧱 التخطيط: صفحة واحدة فيها عنوان ومحتوى وأزرار من الأعلى إلى الأسفل.",
    },
    interaction: {
      keysTouch: "🎮 التفاعل: العب بلوحة المفاتيح أو باللمس على الهاتف.",
      keys: "⌨️ التفاعل: مفاتيح لوحة المفاتيح تتحكم بما يحدث.",
      touch: "👆 التفاعل: اللمس والسحب على الشاشة يشغّلانه.",
      clicks: "👆 التفاعل: الضغط على الأزرار يشغّل الإجراءات.",
      forms: "✍️ التفاعل: حقول يكتب فيها المستخدم أو يختار.",
      none: "👀 التفاعل: للمشاهدة غالبًا — لا أزرار أو تحكم بعد.",
    },
    logic: {
      loop: "⚙️ المنطق: حلقة لعب تعمل نحو 60 مرة في الثانية وتحدّث الصورة.",
      timer: "⏱️ المنطق: مؤقّت يشغّل شيئًا كل فترة.",
      saves: "💾 المنطق: البيانات تُحفظ على الجهاز فتبقى بعد التحديث.",
      random: "🎲 المنطق: العشوائية تغيّر النتيجة في كل مرة.",
      plain: "⚙️ المنطق: الكود يستجيب لما يفعله المستخدم ويحدّث الشاشة.",
    },
    tweak: {
      score: "أضف جدول أعلى النتائج محفوظًا على الجهاز",
      sound: "أضف مؤثرات صوتية قصيرة لكل إجراء",
      saves: "احفظ تقدّم المستخدم بعد التحديث",
      theme: "غيّر الألوان إلى نمط نيون داكن",
    },
  },
  ru: {
    title: "Создавай и учись",
    toggle: "Создавай и учись",
    hint: "После каждой сборки — короткая карточка простыми словами: что получилось и что попробовать.",
    tryIt: "Попробовать",
    layout: {
      canvas: "🎨 Макет: всё рисуется на холсте (canvas), который код перерисовывает снова и снова.",
      grid: "🧱 Макет: сетка, которая выстраивает части по строкам и столбцам.",
      flex: "🧱 Макет: гибкие строки и столбцы (Flexbox), подстраивающиеся под экран.",
      plain: "🧱 Макет: одна страница — заголовок, содержимое и кнопки сверху вниз.",
    },
    interaction: {
      keysTouch: "🎮 Управление: клавиатура или касания на телефоне.",
      keys: "⌨️ Управление: клавиши клавиатуры управляют происходящим.",
      touch: "👆 Управление: касания и перетаскивания на экране.",
      clicks: "👆 Управление: нажатия на кнопки запускают действия.",
      forms: "✍️ Управление: поля, где пользователь вводит или выбирает.",
      none: "👀 Управление: в основном для просмотра — кнопок пока нет.",
    },
    logic: {
      loop: "⚙️ Логика: игровой цикл ~60 раз в секунду обновляет картинку.",
      timer: "⏱️ Логика: таймер что-то запускает время от времени.",
      saves: "💾 Логика: данные сохраняются на устройстве и не пропадают после обновления.",
      random: "🎲 Логика: случайность меняет результат каждый раз.",
      plain: "⚙️ Логика: код реагирует на действия и обновляет экран.",
    },
    tweak: {
      score: "Добавь таблицу рекордов, сохраняемую на устройстве",
      sound: "Добавь короткие звуки к каждому действию",
      saves: "Сохраняй прогресс после обновления страницы",
      theme: "Смени цвета на тёмную неоновую тему",
    },
  },
  es: {
    title: "Construye y aprende",
    toggle: "Construye y aprende",
    hint: "Tras cada construcción, una tarjeta breve y sencilla sobre lo creado y algo para probar.",
    tryIt: "Probar esto",
    layout: {
      canvas: "🎨 Diseño: todo se dibuja en un lienzo (canvas) que el código repinta una y otra vez.",
      grid: "🧱 Diseño: una cuadrícula que ordena las piezas en filas y columnas.",
      flex: "🧱 Diseño: filas y columnas flexibles (Flexbox) que se adaptan a cualquier pantalla.",
      plain: "🧱 Diseño: una página con título, contenido y botones de arriba abajo.",
    },
    interaction: {
      keysTouch: "🎮 Interacción: juega con el teclado o tocando la pantalla del móvil.",
      keys: "⌨️ Interacción: las teclas controlan lo que pasa.",
      touch: "👆 Interacción: toques y arrastres en la pantalla lo manejan.",
      clicks: "👆 Interacción: pulsar botones activa acciones.",
      forms: "✍️ Interacción: campos donde la gente escribe o elige.",
      none: "👀 Interacción: sobre todo para ver — aún sin botones ni controles.",
    },
    logic: {
      loop: "⚙️ Lógica: un bucle de juego corre unas 60 veces por segundo y actualiza la imagen.",
      timer: "⏱️ Lógica: un temporizador ejecuta algo cada cierto tiempo.",
      saves: "💾 Lógica: los datos se guardan en el dispositivo y siguen tras recargar.",
      random: "🎲 Lógica: el azar cambia el resultado cada vez.",
      plain: "⚙️ Lógica: el código reacciona a lo que hace la gente y actualiza la pantalla.",
    },
    tweak: {
      score: "Añade una tabla de récords guardada en el dispositivo",
      sound: "Añade efectos de sonido cortos a cada acción",
      saves: "Guarda el progreso tras recargar",
      theme: "Cambia los colores a un tema neón oscuro",
    },
  },
});

/** The card: 3 plain-language bullets (layout, interaction, logic) and one tweak to try. */
export function learnCard(code: string, lang: Lang, summary = ""): { bullets: string[]; tweak: string } {
  const t = learnTraits(code);
  const c = LEARN_COPY[lang];
  const layout = t.canvas ? c.layout.canvas : t.grid ? c.layout.grid : t.flex ? c.layout.flex : c.layout.plain;
  const interaction =
    t.keys && t.touch ? c.interaction.keysTouch
    : t.keys ? c.interaction.keys
    : t.touch ? c.interaction.touch
    : t.clicks ? c.interaction.clicks
    : t.forms ? c.interaction.forms
    : c.interaction.none;
  const logic = t.loop ? c.logic.loop : t.saves ? c.logic.saves : t.timer ? c.logic.timer : t.random ? c.logic.random : c.logic.plain;
  // The build summary's own idea, when it has one ("💡 ..."), is the best next step.
  const idea = /💡\s*([^\n]{4,140})/.exec(summary)?.[1]?.replace(/^[^:：]{0,20}[:：]\s*/, "").trim();
  const tweak = idea || (t.score && !t.saves ? c.tweak.score : !t.sound ? c.tweak.sound : !t.saves ? c.tweak.saves : c.tweak.theme);
  return { bullets: [layout, interaction, logic], tweak };
}

/** A build summary as saved in the creation's chat: it starts with the build's emoji. */
export function isBuildSummary(content: string): boolean {
  return /^(🛠️|🎵|📊|🎙️|🖨️|🎬|🎨)\s/u.test(content.trimStart());
}
