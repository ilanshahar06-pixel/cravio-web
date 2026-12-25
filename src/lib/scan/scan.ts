// Paper to App & Screenshot to App: a quick look at the picture on the device (sketch on paper or a
// screenshot?), the instructions sent with it, and the scanner's copy. Pure and tested.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type ScanKind = "sketch" | "screenshot";

/** Attachment names that mark a picture as a scan, so the builder can show it before/after. */
export const SCAN_FILE = { sketch: "cravio-scan-sketch.jpg", screenshot: "cravio-scan-screenshot.jpg" } as const;
export const isScanFile = (name: string) => name === SCAN_FILE.sketch || name === SCAN_FILE.screenshot;

export type PixelStats = { kind: ScanKind; colorful: number; light: number; ink: number };

/**
 * Reads RGBA pixels: pen or pencil on paper is mostly light, grey and has little ink; a screenshot
 * has colour or large dark areas. `step` skips pixels for speed.
 */
export function classifyPixels(data: ArrayLike<number>, step = 4): PixelStats {
  let n = 0, colorful = 0, light = 0, ink = 0;
  for (let i = 0; i + 3 < data.length; i += 4 * step) {
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = max === 0 ? 0 : (max - min) / max;
    n++;
    if (sat > 0.35 && max > 60) colorful++;
    if (lum > 170) light++;
    else if (lum < 110) ink++;
  }
  const f = (x: number) => (n ? x / n : 0);
  const stats = { colorful: f(colorful), light: f(light), ink: f(ink) };
  const sketch = stats.light > 0.55 && stats.colorful < 0.12 && stats.ink < 0.3;
  return { kind: sketch ? "sketch" : "screenshot", ...stats };
}

/** What the builder is told alongside the picture (English, for the model). */
export function scanInstructions(kind: ScanKind): string {
  const common = `First decide what the person wants from the picture: a game, a dashboard, a store, a calculator, a form, a landing page, a tool or something else, and build exactly that kind of app. Make every button, input, tab and menu really work (real state, real logic, no dead links). Mobile-first, fast, accessible (labels, contrast, 44px touch targets). One complete HTML file.`;
  return kind === "sketch"
    ? `PAPER TO APP: the attached image is a hand-drawn sketch (pen or pencil on paper). Read its boxes as cards or images, lines as text, rectangles with words as buttons, empty boxes as inputs, and hamburger or list marks as menus. Keep the sketched structure, order and every written word, and turn it into a polished design: luxurious dark glass with purple/cyan neon, unless the sketch clearly shows another style. ${common}`
    : `SCREENSHOT TO APP: the attached image is a screenshot of an existing site or app. Rebuild it faithfully: same layout, colours (as CSS variables), typography, spacing and all visible text, as a live working app. ${common}`;
}

export type ScanCopy = {
  button: string;
  title: string;
  sketchTab: string;
  screenTab: string;
  sketchHint: string;
  screenHint: string;
  snap: string;
  upload: string;
  flip: string;
  noCamera: string;
  retake: string;
  build: string;
  detected: Record<ScanKind, string>;
  steps: string[];
  prompt: Record<ScanKind, string>;
  compare: string;
  before: string;
  after: string;
  close: string;
};

export const SCAN_COPY: Record<Lang, ScanCopy> = localized({
  he: {
    button: "סרוק שרטוט 📸",
    title: "מנייר ומסך לאפליקציה חיה",
    sketchTab: "שרטוט מנייר 📸",
    screenTab: "צילום מסך 🖥️",
    sketchHint: "ציירו את המסך בעט על דף – כפתורים, שדות, תמונות – וצלמו מלמעלה באור טוב.",
    screenHint: "העלו או הדביקו צילום מסך של אתר או אפליקציה – נבנה גרסה חיה ועובדת.",
    snap: "צלם",
    upload: "העלה תמונה",
    flip: "החלף מצלמה",
    noCamera: "אין גישה למצלמה – אפשר להעלות תמונה.",
    retake: "צלם שוב",
    build: "בנה את האפליקציה ⚡",
    detected: { sketch: "זוהה: שרטוט ידני ✏️", screenshot: "זוהה: צילום מסך 🖥️" },
    steps: ["סורק את התמונה…", "מזהה כפתורים ושדות…", "מזהה תמונות, טקסטים ותפריטים…", "מבין את סוג האפליקציה…", "מרכיב קוד אינטראקטיבי…"],
    prompt: {
      sketch: "הפוך את השרטוט המצורף לאפליקציה חיה ועובדת: שמור על המבנה, הכפתורים והטקסטים שבציור, ועצב אותה בסגנון Dark Glass יוקרתי.",
      screenshot: "בנה מחדש את צילום המסך המצורף כאפליקציה חיה ועובדת – אותו מבנה, צבעים וטקסטים, עם כל הכפתורים פעילים.",
    },
    compare: "לפני / אחרי",
    before: "המקור",
    after: "האפליקציה החיה",
    close: "סגור",
  },
  en: {
    button: "Scan a sketch 📸",
    title: "From paper and screens to a live app",
    sketchTab: "Paper sketch 📸",
    screenTab: "Screenshot 🖥️",
    sketchHint: "Draw the screen with a pen on paper – buttons, fields, pictures – and shoot from above in good light.",
    screenHint: "Upload or paste a screenshot of a site or app – we'll build a live, working version.",
    snap: "Capture",
    upload: "Upload picture",
    flip: "Switch camera",
    noCamera: "No camera access – you can upload a picture.",
    retake: "Retake",
    build: "Build the app ⚡",
    detected: { sketch: "Detected: hand-drawn sketch ✏️", screenshot: "Detected: screenshot 🖥️" },
    steps: ["Scanning the picture…", "Finding buttons and fields…", "Finding images, text and menus…", "Working out the kind of app…", "Assembling interactive code…"],
    prompt: {
      sketch: "Turn the attached sketch into a live, working app: keep the structure, buttons and text from the drawing, and style it in luxurious dark glass.",
      screenshot: "Rebuild the attached screenshot as a live, working app – same layout, colours and text, with every button working.",
    },
    compare: "Before / After",
    before: "Original",
    after: "Live app",
    close: "Close",
  },
  ar: {
    button: "امسح رسمًا 📸",
    title: "من الورق والشاشة إلى تطبيق حي",
    sketchTab: "رسم على الورق 📸",
    screenTab: "لقطة شاشة 🖥️",
    sketchHint: "ارسم الشاشة بالقلم على ورقة – أزرار وحقول وصور – والتقط الصورة من الأعلى بإضاءة جيدة.",
    screenHint: "ارفع أو الصق لقطة شاشة لموقع أو تطبيق – سنبني نسخة حية تعمل.",
    snap: "التقاط",
    upload: "رفع صورة",
    flip: "تبديل الكاميرا",
    noCamera: "لا يوجد وصول إلى الكاميرا – يمكنك رفع صورة.",
    retake: "إعادة الالتقاط",
    build: "ابنِ التطبيق ⚡",
    detected: { sketch: "تم التعرف: رسم يدوي ✏️", screenshot: "تم التعرف: لقطة شاشة 🖥️" },
    steps: ["جارٍ مسح الصورة…", "التعرف على الأزرار والحقول…", "التعرف على الصور والنصوص والقوائم…", "فهم نوع التطبيق…", "تجميع كود تفاعلي…"],
    prompt: {
      sketch: "حوّل الرسم المرفق إلى تطبيق حي يعمل: حافظ على البنية والأزرار والنصوص الموجودة في الرسم، وصمّمه بأسلوب زجاجي داكن فاخر.",
      screenshot: "أعد بناء لقطة الشاشة المرفقة كتطبيق حي يعمل – بنفس البنية والألوان والنصوص، مع كل الأزرار فعّالة.",
    },
    compare: "قبل / بعد",
    before: "الأصل",
    after: "التطبيق الحي",
    close: "إغلاق",
  },
  ru: {
    button: "Сканировать эскиз 📸",
    title: "С бумаги и экрана — в живое приложение",
    sketchTab: "Эскиз на бумаге 📸",
    screenTab: "Скриншот 🖥️",
    sketchHint: "Нарисуйте экран ручкой на бумаге — кнопки, поля, картинки — и снимите сверху при хорошем свете.",
    screenHint: "Загрузите или вставьте скриншот сайта или приложения — мы соберём живую рабочую версию.",
    snap: "Снять",
    upload: "Загрузить фото",
    flip: "Сменить камеру",
    noCamera: "Нет доступа к камере — можно загрузить фото.",
    retake: "Переснять",
    build: "Собрать приложение ⚡",
    detected: { sketch: "Распознано: рисунок от руки ✏️", screenshot: "Распознано: скриншот 🖥️" },
    steps: ["Сканирую изображение…", "Нахожу кнопки и поля…", "Нахожу картинки, тексты и меню…", "Определяю тип приложения…", "Собираю интерактивный код…"],
    prompt: {
      sketch: "Преврати приложенный эскиз в живое рабочее приложение: сохрани структуру, кнопки и тексты с рисунка и оформи в роскошном тёмном стекле.",
      screenshot: "Воссоздай приложенный скриншот как живое рабочее приложение — та же структура, цвета и тексты, все кнопки работают.",
    },
    compare: "До / После",
    before: "Оригинал",
    after: "Живое приложение",
    close: "Закрыть",
  },
  es: {
    button: "Escanear boceto 📸",
    title: "Del papel y la pantalla a una app viva",
    sketchTab: "Boceto en papel 📸",
    screenTab: "Captura de pantalla 🖥️",
    sketchHint: "Dibuja la pantalla con bolígrafo en papel – botones, campos, imágenes – y fotografíala desde arriba con buena luz.",
    screenHint: "Sube o pega una captura de una web o app – construiremos una versión viva y funcional.",
    snap: "Capturar",
    upload: "Subir imagen",
    flip: "Cambiar cámara",
    noCamera: "Sin acceso a la cámara – puedes subir una imagen.",
    retake: "Repetir",
    build: "Construir la app ⚡",
    detected: { sketch: "Detectado: boceto a mano ✏️", screenshot: "Detectado: captura de pantalla 🖥️" },
    steps: ["Escaneando la imagen…", "Detectando botones y campos…", "Detectando imágenes, textos y menús…", "Entendiendo el tipo de app…", "Montando código interactivo…"],
    prompt: {
      sketch: "Convierte el boceto adjunto en una app viva y funcional: conserva la estructura, los botones y los textos del dibujo, con un estilo de cristal oscuro de lujo.",
      screenshot: "Reconstruye la captura adjunta como una app viva y funcional: misma estructura, colores y textos, con todos los botones activos.",
    },
    compare: "Antes / Después",
    before: "Original",
    after: "App viva",
    close: "Cerrar",
  },
});
export const scanCopy = (lang: string): ScanCopy => SCAN_COPY[lang as Lang] ?? SCAN_COPY.en;
