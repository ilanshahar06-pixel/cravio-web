import type { Lang, StudioId } from "@/lib/studios";
import { localized } from "@/lib/langs";

export type StudioCopy = {
  studio: string;
  convert: string;
  convertTitle: string;
  convertPrompt: string;
  current: string;
  canvas: string;
  // Video
  timeline: string;
  play: string;
  pause: string;
  split: string;
  trimStart: string;
  trimEnd: string;
  scenes: string;
  audio: string;
  noAudio: string;
  videoWaiting: string;
  splitPrompt: string;
  trimStartPrompt: string;
  trimEndPrompt: string;
  scene: string;
  // Slides
  slides: string;
  prev: string;
  next: string;
  present: string;
  timer: string;
  reset: string;
  notes: string;
  noNotes: string;
  addSlide: string;
  addSlidePrompt: string;
  slidesWaiting: string;
  slideOf: string;
  // Empty states
  empty: Record<StudioId, { title: string; body: string }>;
};

export const STUDIO_COPY: Record<Lang, StudioCopy> = localized({
  he: {
    studio: "סטודיו",
    convert: "המר לסוג אחר",
    convertTitle: "המר את היצירה ל…",
    convertPrompt: "הפוך את היצירה הזו ל{type}. שמור על הרעיון, התוכן והסגנון: ",
    current: "נוכחי",
    canvas: "קנבס",
    timeline: "ציר זמן",
    play: "נגן",
    pause: "השהה",
    split: "פצל",
    trimStart: "קצץ התחלה",
    trimEnd: "קצץ סוף",
    scenes: "סצנות",
    audio: "שמע",
    noAudio: "אין שמע",
    videoWaiting:
      "ציר הזמן יופיע כשהסרטון ידווח על הסצנות שלו. אם הוא לא מופיע, בקשו מקרביו לבנות אותו מחדש כסרטון.",
    splitPrompt: 'פצל את הסצנה "{scene}" בנקודה {time} לשתי סצנות נפרדות',
    trimStartPrompt: 'קצץ את תחילת הסצנה "{scene}" כך שתתחיל מ-{time}',
    trimEndPrompt: 'קצץ את סוף הסצנה "{scene}" כך שתסתיים ב-{time}',
    scene: "סצנה {n}",
    slides: "שקפים",
    prev: "הקודם",
    next: "הבא",
    present: "הצג",
    timer: "טיימר",
    reset: "איפוס",
    notes: "הערות דובר",
    noNotes: "אין הערות לשקף הזה.",
    addSlide: "שקף חדש",
    addSlidePrompt: "הוסף שקף חדש אחרי שקף {n}: ",
    slidesWaiting:
      "רצועת השקפים תופיע כשהמצגת תדווח על השקפים שלה. אם היא לא מופיעה, בקשו מקרביו לבנות אותה מחדש כמצגת.",
    slideOf: "שקף {i} מתוך {n}",
    empty: {
      apps: {
        title: "מה נבנה היום?",
        body: "תארו אפליקציה או משחק בבר למטה. אפשר לצרף תמונות או קבצים.",
      },
      music: {
        title: "איזה שיר נלחין?",
        body: "תארו סגנון, מצב רוח או נושא, וקרביו יכתוב, ילחין וינגן.",
      },
      video: {
        title: "איזה סרטון ניצור?",
        body: "תארו את הסיפור, הסצנות והסגנון. תקבלו סרטון מונפש עם ציר זמן והורדה.",
      },
      slides: {
        title: "על מה המצגת?",
        body: "כתבו נושא וקהל יעד. קרביו יבנה שקפים, הערות דובר ומצב הצגה.",
      },
      "3d": { title: "מה נעצב בתלת-ממד?", body: "תארו את האובייקט או הסצנה. אפשר לייצא להדפסה." },
      podcast: {
        title: "על מה הפרק?",
        body: "תארו נושא ומנחים. קרביו יכתוב תסריט, עטיפה וקריינות.",
      },
    },
  },
  en: {
    studio: "Studio",
    convert: "Convert to another type",
    convertTitle: "Convert this creation to…",
    convertPrompt: "Convert this creation to {type}. Keep the idea, content and style: ",
    current: "Current",
    canvas: "Canvas",
    timeline: "Timeline",
    play: "Play",
    pause: "Pause",
    split: "Split",
    trimStart: "Trim start",
    trimEnd: "Trim end",
    scenes: "Scenes",
    audio: "Audio",
    noAudio: "No audio",
    videoWaiting:
      "The timeline appears once the video reports its scenes. If it doesn't, ask Cravio to rebuild it as a video.",
    splitPrompt: 'Split the scene "{scene}" at {time} into two separate scenes',
    trimStartPrompt: 'Trim the start of the scene "{scene}" so it begins at {time}',
    trimEndPrompt: 'Trim the end of the scene "{scene}" so it ends at {time}',
    scene: "Scene {n}",
    slides: "Slides",
    prev: "Previous",
    next: "Next",
    present: "Present",
    timer: "Timer",
    reset: "Reset",
    notes: "Speaker notes",
    noNotes: "No notes for this slide.",
    addSlide: "New slide",
    addSlidePrompt: "Add a new slide after slide {n}: ",
    slidesWaiting:
      "The filmstrip appears once the deck reports its slides. If it doesn't, ask Cravio to rebuild it as a presentation.",
    slideOf: "Slide {i} of {n}",
    empty: {
      apps: {
        title: "What are we building today?",
        body: "Describe an app or game in the bar below. You can attach images or files.",
      },
      music: {
        title: "What song shall we make?",
        body: "Describe a style, mood or topic, and Cravio writes, composes and plays it.",
      },
      video: {
        title: "What video shall we make?",
        body: "Describe the story, scenes and style. You'll get an animated video with a timeline and download.",
      },
      slides: {
        title: "What's the presentation about?",
        body: "Write a topic and audience. Cravio builds slides, speaker notes and a present mode.",
      },
      "3d": {
        title: "What shall we design in 3D?",
        body: "Describe the object or scene. You can export it for printing.",
      },
      podcast: {
        title: "What's the episode about?",
        body: "Describe a topic and hosts. Cravio writes the script, cover and narration.",
      },
    },
  },
  ar: {
    studio: "الاستوديو",
    convert: "تحويل إلى نوع آخر",
    convertTitle: "تحويل هذا الإبداع إلى…",
    convertPrompt: "حوّل هذا الإبداع إلى {type}. حافظ على الفكرة والمحتوى والأسلوب: ",
    current: "الحالي",
    canvas: "اللوحة",
    timeline: "الخط الزمني",
    play: "تشغيل",
    pause: "إيقاف مؤقت",
    split: "تقسيم",
    trimStart: "قص البداية",
    trimEnd: "قص النهاية",
    scenes: "المشاهد",
    audio: "الصوت",
    noAudio: "بلا صوت",
    videoWaiting:
      "يظهر الخط الزمني عندما يرسل الفيديو مشاهده. إن لم يظهر، اطلب من كرافيو إعادة بنائه كفيديو.",
    splitPrompt: 'قسّم المشهد "{scene}" عند {time} إلى مشهدين منفصلين',
    trimStartPrompt: 'قص بداية المشهد "{scene}" ليبدأ عند {time}',
    trimEndPrompt: 'قص نهاية المشهد "{scene}" لينتهي عند {time}',
    scene: "مشهد {n}",
    slides: "الشرائح",
    prev: "السابق",
    next: "التالي",
    present: "عرض",
    timer: "المؤقت",
    reset: "إعادة",
    notes: "ملاحظات المتحدث",
    noNotes: "لا ملاحظات لهذه الشريحة.",
    addSlide: "شريحة جديدة",
    addSlidePrompt: "أضف شريحة جديدة بعد الشريحة {n}: ",
    slidesWaiting:
      "يظهر شريط الشرائح عندما يرسل العرض شرائحه. إن لم يظهر، اطلب من كرافيو إعادة بنائه كعرض تقديمي.",
    slideOf: "شريحة {i} من {n}",
    empty: {
      apps: {
        title: "ماذا نبني اليوم؟",
        body: "صف تطبيقًا أو لعبة في الشريط أدناه. يمكنك إرفاق صور أو ملفات.",
      },
      music: {
        title: "أي أغنية نصنع؟",
        body: "صف أسلوبًا أو مزاجًا أو موضوعًا، وسيكتب كرافيو ويلحّن ويعزف.",
      },
      video: {
        title: "أي فيديو نصنع؟",
        body: "صف القصة والمشاهد والأسلوب. ستحصل على فيديو متحرك مع خط زمني وتنزيل.",
      },
      slides: {
        title: "عن ماذا العرض؟",
        body: "اكتب الموضوع والجمهور. يبني كرافيو الشرائح وملاحظات المتحدث ووضع العرض.",
      },
      "3d": {
        title: "ماذا نصمم بالأبعاد الثلاثة؟",
        body: "صف الجسم أو المشهد. يمكنك تصديره للطباعة.",
      },
      podcast: {
        title: "عن ماذا الحلقة؟",
        body: "صف الموضوع والمقدمين. يكتب كرافيو النص والغلاف والسرد.",
      },
    },
  },
  ru: {
    studio: "Студия",
    convert: "Преобразовать в другой тип",
    convertTitle: "Преобразовать проект в…",
    convertPrompt: "Преврати этот проект в {type}. Сохрани идею, содержание и стиль: ",
    current: "Сейчас",
    canvas: "Холст",
    timeline: "Таймлайн",
    play: "Играть",
    pause: "Пауза",
    split: "Разрезать",
    trimStart: "Обрезать начало",
    trimEnd: "Обрезать конец",
    scenes: "Сцены",
    audio: "Звук",
    noAudio: "Без звука",
    videoWaiting:
      "Таймлайн появится, когда видео сообщит о своих сценах. Если его нет, попросите Cravio пересобрать проект как видео.",
    splitPrompt: "Раздели сцену «{scene}» в точке {time} на две отдельные сцены",
    trimStartPrompt: "Обрежь начало сцены «{scene}», чтобы она начиналась с {time}",
    trimEndPrompt: "Обрежь конец сцены «{scene}», чтобы она заканчивалась на {time}",
    scene: "Сцена {n}",
    slides: "Слайды",
    prev: "Назад",
    next: "Далее",
    present: "Показ",
    timer: "Таймер",
    reset: "Сброс",
    notes: "Заметки докладчика",
    noNotes: "Для этого слайда нет заметок.",
    addSlide: "Новый слайд",
    addSlidePrompt: "Добавь новый слайд после слайда {n}: ",
    slidesWaiting:
      "Лента слайдов появится, когда презентация сообщит о слайдах. Если её нет, попросите Cravio пересобрать проект как презентацию.",
    slideOf: "Слайд {i} из {n}",
    empty: {
      apps: {
        title: "Что создадим сегодня?",
        body: "Опишите приложение или игру в строке ниже. Можно прикрепить картинки или файлы.",
      },
      music: {
        title: "Какую песню сделаем?",
        body: "Опишите стиль, настроение или тему — Cravio напишет, сочинит и сыграет.",
      },
      video: {
        title: "Какое видео сделаем?",
        body: "Опишите сюжет, сцены и стиль. Вы получите анимированное видео с таймлайном и скачиванием.",
      },
      slides: {
        title: "О чём презентация?",
        body: "Напишите тему и аудиторию. Cravio сделает слайды, заметки и режим показа.",
      },
      "3d": {
        title: "Что смоделируем в 3D?",
        body: "Опишите объект или сцену. Можно экспортировать для печати.",
      },
      podcast: {
        title: "О чём выпуск?",
        body: "Опишите тему и ведущих. Cravio напишет сценарий, обложку и озвучку.",
      },
    },
  },
  es: {
    studio: "Estudio",
    convert: "Convertir a otro tipo",
    convertTitle: "Convertir esta creación en…",
    convertPrompt: "Convierte esta creación en {type}. Mantén la idea, el contenido y el estilo: ",
    current: "Actual",
    canvas: "Lienzo",
    timeline: "Línea de tiempo",
    play: "Reproducir",
    pause: "Pausa",
    split: "Dividir",
    trimStart: "Recortar inicio",
    trimEnd: "Recortar final",
    scenes: "Escenas",
    audio: "Audio",
    noAudio: "Sin audio",
    videoWaiting:
      "La línea de tiempo aparece cuando el vídeo informa de sus escenas. Si no aparece, pide a Cravio que lo reconstruya como vídeo.",
    splitPrompt: 'Divide la escena "{scene}" en {time} en dos escenas separadas',
    trimStartPrompt: 'Recorta el inicio de la escena "{scene}" para que empiece en {time}',
    trimEndPrompt: 'Recorta el final de la escena "{scene}" para que termine en {time}',
    scene: "Escena {n}",
    slides: "Diapositivas",
    prev: "Anterior",
    next: "Siguiente",
    present: "Presentar",
    timer: "Temporizador",
    reset: "Reiniciar",
    notes: "Notas del orador",
    noNotes: "No hay notas para esta diapositiva.",
    addSlide: "Nueva diapositiva",
    addSlidePrompt: "Añade una diapositiva nueva después de la diapositiva {n}: ",
    slidesWaiting:
      "La tira de diapositivas aparece cuando la presentación informa de sus diapositivas. Si no aparece, pide a Cravio que la reconstruya como presentación.",
    slideOf: "Diapositiva {i} de {n}",
    empty: {
      apps: {
        title: "¿Qué construimos hoy?",
        body: "Describe una app o un juego en la barra de abajo. Puedes adjuntar imágenes o archivos.",
      },
      music: {
        title: "¿Qué canción hacemos?",
        body: "Describe un estilo, ánimo o tema, y Cravio la escribe, compone y toca.",
      },
      video: {
        title: "¿Qué vídeo hacemos?",
        body: "Describe la historia, las escenas y el estilo. Tendrás un vídeo animado con línea de tiempo y descarga.",
      },
      slides: {
        title: "¿De qué trata la presentación?",
        body: "Escribe el tema y el público. Cravio crea las diapositivas, notas y modo presentación.",
      },
      "3d": {
        title: "¿Qué diseñamos en 3D?",
        body: "Describe el objeto o la escena. Puedes exportarlo para imprimir.",
      },
      podcast: {
        title: "¿De qué trata el episodio?",
        body: "Describe el tema y los presentadores. Cravio escribe el guion, la portada y la narración.",
      },
    },
  },
});

export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));
}

export function studioCopy(lang: string): StudioCopy {
  return STUDIO_COPY[(lang in STUDIO_COPY ? lang : "en") as Lang];
}
