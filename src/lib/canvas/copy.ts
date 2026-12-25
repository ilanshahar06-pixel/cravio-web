import type { Lang } from "../i18n";
import { localized } from "@/lib/langs";

export type CanvasCopy = {
  single: string;
  multi: string;
  select: string;
  selecting: string;
  pickHint: string;
  dropHint: string;
  linked: (from: string, to: string) => string;
  linkFailed: string;
  sameScreen: string;
  newScreen: string;
  newScreenTitle: string;
  newScreenPlaceholder: string;
  newScreenGo: string;
  newScreenPrompt: (desc: string, screens: string[]) => string;
  fit: string;
  zoomIn: string;
  zoomOut: string;
  noScreens: string;
  noScreensBody: string;
  splitPrompt: string;
  convertButton: string;
  sharedState: string;
  panHint: string;
  screens: (n: number) => string;
  links: (n: number) => string;
  cancel: string;
};

const he: CanvasCopy = {
  single: "📱 מסך בודד",
  multi: "🗺️ קנבס מרובה מסכים",
  select: "בחר אלמנט",
  selecting: "בוחרים אלמנט…",
  pickHint: "לחצו על כפתור זוהר באחד המסכים",
  dropHint: "עכשיו לחצו על המסך שאליו הכפתור יוביל",
  linked: (a, b) => `🔗 "${a}" מוביל עכשיו אל ${b}`,
  linkFailed: "לא הצלחנו לחבר את הכפתור. נסו שוב",
  sameScreen: "בחרו מסך אחר מזה שבו הכפתור נמצא",
  newScreen: "+ מסך חדש",
  newScreenTitle: "מסך חדש",
  newScreenPlaceholder: "למשל: מסך הגדרות עם מצב כהה ובחירת שפה",
  newScreenGo: "✨ צור מסך",
  newScreenPrompt: (d, s) =>
    `הוסף מסך חדש לאפליקציה: ${d}\nסמן אותו ב-data-screen עם מזהה באנגלית, הוסף כפתור ניווט אליו (data-go) מהמסך הראשי${s.length ? ` (המסכים הקיימים: ${s.join(", ")})` : ""}, ושמור את כל המסכים הקיימים כמו שהם.`,
  fit: "התאם למסך",
  zoomIn: "התקרב",
  zoomOut: "התרחק",
  noScreens: "עוד לא זיהינו מסכים נפרדים",
  noScreensBody: "אפשר לבקש מקרביו לפצל את היצירה למסכים, והם יופיעו כאן כקלפים מחוברים.",
  splitPrompt:
    "פצל את האפליקציה לכמה מסכים נפרדים (למשל בית, פרטים, הגדרות). סמן כל מסך ב-data-screen עם מזהה באנגלית, וכל כפתור ניווט ב-data-go עם מזהה המסך שאליו הוא מוביל.",
  convertButton: "🪄 פצל למסכים",
  sharedState: "המצב משותף בין כל המסכים",
  panHint: "גררו את הרקע או רווח+גרירה כדי לזוז · גלגלת לזום",
  screens: (n) => (n === 1 ? "מסך אחד" : `${n} מסכים`),
  links: (n) => (n === 1 ? "חיבור אחד" : `${n} חיבורים`),
  cancel: "ביטול",
};

const en: CanvasCopy = {
  single: "📱 Single View",
  multi: "🗺️ Multi-Screen Canvas",
  select: "Select Element",
  selecting: "Selecting…",
  pickHint: "Press a glowing button on any screen",
  dropHint: "Now click the screen this button should open",
  linked: (a, b) => `🔗 "${a}" now opens ${b}`,
  linkFailed: "Couldn't link that button. Try again",
  sameScreen: "Pick a different screen from the one the button is on",
  newScreen: "+ New screen",
  newScreenTitle: "New screen",
  newScreenPlaceholder: "e.g. A settings screen with dark mode and language picker",
  newScreenGo: "✨ Create screen",
  newScreenPrompt: (d, s) =>
    `Add a new screen to the app: ${d}\nMark it with data-screen and an English id, add a navigation button to it (data-go) from the main screen${s.length ? ` (existing screens: ${s.join(", ")})` : ""}, and keep every existing screen as it is.`,
  fit: "Fit to view",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  noScreens: "No separate screens found yet",
  noScreensBody:
    "Ask Cravio to split your creation into screens and they will show up here as linked cards.",
  splitPrompt:
    "Split the app into several separate screens (e.g. home, details, settings). Mark each screen with data-screen and an English id, and every navigation button with data-go set to the screen it opens.",
  convertButton: "🪄 Split into screens",
  sharedState: "State is shared across all screens",
  panHint: "Drag the background or Space+drag to move · wheel to zoom",
  screens: (n) => (n === 1 ? "1 screen" : `${n} screens`),
  links: (n) => (n === 1 ? "1 link" : `${n} links`),
  cancel: "Cancel",
};

const ar: CanvasCopy = {
  single: "📱 شاشة واحدة",
  multi: "🗺️ لوحة متعددة الشاشات",
  select: "اختر عنصرًا",
  selecting: "جارٍ الاختيار…",
  pickHint: "اضغط على زر متوهج في أي شاشة",
  dropHint: "الآن انقر على الشاشة التي سيفتحها هذا الزر",
  linked: (a, b) => `🔗 "${a}" يفتح الآن ${b}`,
  linkFailed: "تعذّر ربط الزر. حاول مرة أخرى",
  sameScreen: "اختر شاشة غير التي يوجد فيها الزر",
  newScreen: "+ شاشة جديدة",
  newScreenTitle: "شاشة جديدة",
  newScreenPlaceholder: "مثال: شاشة إعدادات مع الوضع الداكن واختيار اللغة",
  newScreenGo: "✨ أنشئ الشاشة",
  newScreenPrompt: (d, s) =>
    `أضف شاشة جديدة إلى التطبيق: ${d}\nعلّمها بـ data-screen ومعرّف بالإنجليزية، وأضف زر تنقل إليها (data-go) من الشاشة الرئيسية${s.length ? ` (الشاشات الحالية: ${s.join(", ")})` : ""}، واحتفظ بكل الشاشات الحالية كما هي.`,
  fit: "ملاءمة العرض",
  zoomIn: "تكبير",
  zoomOut: "تصغير",
  noScreens: "لم نعثر بعد على شاشات منفصلة",
  noScreensBody: "اطلب من Cravio تقسيم إبداعك إلى شاشات وستظهر هنا كبطاقات مترابطة.",
  splitPrompt:
    "قسّم التطبيق إلى عدة شاشات منفصلة (مثل الرئيسية والتفاصيل والإعدادات). علّم كل شاشة بـ data-screen ومعرّف بالإنجليزية، وكل زر تنقل بـ data-go باسم الشاشة التي يفتحها.",
  convertButton: "🪄 قسّم إلى شاشات",
  sharedState: "الحالة مشتركة بين كل الشاشات",
  panHint: "اسحب الخلفية أو مسافة+سحب للتحرك · العجلة للتكبير",
  screens: (n) => (n === 1 ? "شاشة واحدة" : `${n} شاشات`),
  links: (n) => (n === 1 ? "رابط واحد" : `${n} روابط`),
  cancel: "إلغاء",
};

const ru: CanvasCopy = {
  single: "📱 Один экран",
  multi: "🗺️ Холст экранов",
  select: "Выбрать элемент",
  selecting: "Выбор…",
  pickHint: "Нажмите светящуюся кнопку на любом экране",
  dropHint: "Теперь нажмите на экран, который откроет эта кнопка",
  linked: (a, b) => `🔗 «${a}» теперь открывает ${b}`,
  linkFailed: "Не удалось связать кнопку. Попробуйте ещё раз",
  sameScreen: "Выберите другой экран, не тот, где кнопка",
  newScreen: "+ Новый экран",
  newScreenTitle: "Новый экран",
  newScreenPlaceholder: "Например: экран настроек с тёмной темой и выбором языка",
  newScreenGo: "✨ Создать экран",
  newScreenPrompt: (d, s) =>
    `Добавь в приложение новый экран: ${d}\nОтметь его data-screen с английским id, добавь на него кнопку перехода (data-go) с главного экрана${s.length ? ` (текущие экраны: ${s.join(", ")})` : ""} и сохрани все существующие экраны как есть.`,
  fit: "Вписать",
  zoomIn: "Приблизить",
  zoomOut: "Отдалить",
  noScreens: "Отдельные экраны пока не найдены",
  noScreensBody:
    "Попросите Cravio разделить проект на экраны, и они появятся здесь связанными карточками.",
  splitPrompt:
    "Раздели приложение на несколько отдельных экранов (например, главный, детали, настройки). Отметь каждый экран data-screen с английским id, а каждую кнопку перехода — data-go с id экрана, который она открывает.",
  convertButton: "🪄 Разделить на экраны",
  sharedState: "Состояние общее для всех экранов",
  panHint: "Тяните фон или Пробел+перетаскивание · колесо для масштаба",
  screens: (n) => `экранов: ${n}`,
  links: (n) => `связей: ${n}`,
  cancel: "Отмена",
};

const es: CanvasCopy = {
  single: "📱 Vista única",
  multi: "🗺️ Lienzo multipantalla",
  select: "Seleccionar elemento",
  selecting: "Seleccionando…",
  pickHint: "Pulsa un botón brillante en cualquier pantalla",
  dropHint: "Ahora haz clic en la pantalla que abrirá este botón",
  linked: (a, b) => `🔗 "${a}" ahora abre ${b}`,
  linkFailed: "No se pudo enlazar el botón. Inténtalo de nuevo",
  sameScreen: "Elige una pantalla distinta a la del botón",
  newScreen: "+ Nueva pantalla",
  newScreenTitle: "Nueva pantalla",
  newScreenPlaceholder: "p. ej. Una pantalla de ajustes con modo oscuro y selector de idioma",
  newScreenGo: "✨ Crear pantalla",
  newScreenPrompt: (d, s) =>
    `Añade una nueva pantalla a la app: ${d}\nMárcala con data-screen y un id en inglés, añade un botón de navegación hacia ella (data-go) desde la pantalla principal${s.length ? ` (pantallas actuales: ${s.join(", ")})` : ""} y conserva todas las pantallas existentes tal como están.`,
  fit: "Ajustar a la vista",
  zoomIn: "Acercar",
  zoomOut: "Alejar",
  noScreens: "Aún no hay pantallas separadas",
  noScreensBody:
    "Pide a Cravio que divida tu creación en pantallas y aparecerán aquí como tarjetas enlazadas.",
  splitPrompt:
    "Divide la app en varias pantallas separadas (p. ej. inicio, detalles, ajustes). Marca cada pantalla con data-screen y un id en inglés, y cada botón de navegación con data-go con la pantalla que abre.",
  convertButton: "🪄 Dividir en pantallas",
  sharedState: "El estado se comparte entre todas las pantallas",
  panHint: "Arrastra el fondo o Espacio+arrastrar para moverte · rueda para zoom",
  screens: (n) => (n === 1 ? "1 pantalla" : `${n} pantallas`),
  links: (n) => (n === 1 ? "1 enlace" : `${n} enlaces`),
  cancel: "Cancelar",
};

export const CANVAS_COPY: Record<Lang, CanvasCopy> = localized({ he, en, ar, ru, es });
export const canvasCopy = (lang: Lang): CanvasCopy => CANVAS_COPY[lang] ?? en;
