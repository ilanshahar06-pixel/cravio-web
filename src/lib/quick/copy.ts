import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
// Quick wins: command palette, chat message actions, phone frame, prompt wand and project rules,
// in Cravio's five languages.

export type QLang = Lang;

export type QuickCopy = {
  palette: {
    open: string;
    placeholder: string;
    empty: string;
    projects: string;
    actions: string;
    pages: string;
    hint: string;
    newCreation: string;
    phoneFrame: string;
    exportCode: string;
    capabilities: string;
    settings: string;
    rules: string;
    timeMachine: string;
    canvas: string;
    home: string;
    myCreations: string;
    arcade: string;
    advisory: string;
    exported: string;
  };
  msg: {
    reply: string;
    like: string;
    dislike: string;
    copy: string;
    copied: string;
    details: string;
    edit: string;
    retry: string;
    duration: string;
    credits: string;
    free: string;
    unknown: string;
    copyLink: string;
    linkCopied: string;
    quoted: string;
    thanks: string;
  };
  frame: { rotate: string; portrait: string; landscape: string };
  wand: {
    button: string;
    working: string;
    undo: string;
    failed: string;
    tooShort: string;
    done: string;
  };
  rules: {
    button: string;
    title: string;
    body: string;
    placeholder: string;
    save: string;
    saved: string;
    savedLocal: string;
    clear: string;
    active: string;
    examples: string[];
  };
};

export const QUICK_COPY: Record<QLang, QuickCopy> = localized({
  he: {
    palette: {
      open: "חיפוש ופקודות",
      placeholder: "חפש יצירה או פקודה…",
      empty: "לא נמצא דבר",
      projects: "יצירות",
      actions: "פעולות",
      pages: "מעבר מהיר",
      hint: "↑↓ לבחירה · Enter לביצוע · Esc לסגירה",
      newCreation: "יצירה חדשה",
      phoneFrame: "מעבר למסגרת מובייל",
      exportCode: "ייצוא קוד",
      capabilities: "פתח מרכז יכולות",
      settings: "הגדרות",
      rules: "חוקי הפרויקט",
      timeMachine: "מכונת זמן",
      canvas: "קנבס מרובה מסכים",
      home: "דף הבית",
      myCreations: "היצירות שלי",
      arcade: "ארקייד",
      advisory: "ייעוץ",
      exported: "הקוד ירד למחשב ⬇️",
    },
    msg: {
      reply: "ציטוט",
      like: "אהבתי",
      dislike: "לא אהבתי",
      copy: "העתק",
      copied: "הועתק ✓",
      details: "פרטים",
      edit: "ערוך",
      retry: "שלח שוב",
      duration: "זמן עבודה",
      credits: "קרדיטים",
      free: "0 קרדיטים (חינם)",
      unknown: "—",
      copyLink: "העתק קישור",
      linkCopied: "הקישור הועתק 🔗",
      quoted: "הציטוט נוסף לתיבה ✍️",
      thanks: "תודה על המשוב 💜",
    },
    frame: { rotate: "סובב מכשיר", portrait: "לאורך", landscape: "לרוחב" },
    wand: {
      button: "מטה קסמים: שפר את הרעיון",
      working: "קרביו משדרג את הרעיון…",
      undo: "בטל שיפור",
      failed: "לא הצלחנו לשפר כרגע. נסה שוב.",
      tooShort: "כתוב קודם רעיון קצר, ואז לחץ על ✨",
      done: "הרעיון שודרג ✨",
    },
    rules: {
      button: "חוקים",
      title: "חוקי הפרויקט",
      body: "ההנחיות האלה מצורפות אוטומטית לכל בנייה ולכל שאלת ייעוץ ביצירה הזאת.",
      placeholder: "למשל: תמיד עברית יוקרתית, עיצוב כהה, כפתורים מעוגלים",
      save: "שמור חוקים",
      saved: "החוקים נשמרו ✓",
      savedLocal: "החוקים נשמרו במכשיר הזה (הסנכרון בענן ייפתח אחרי עדכון מסד הנתונים)",
      clear: "נקה",
      active: "חוקים פעילים",
      examples: [
        "תמיד עברית יוקרתית",
        "עיצוב כהה עם ניאון סגול",
        "כפתורים מעוגלים",
        "מותאם קודם לנייד",
      ],
    },
  },
  en: {
    palette: {
      open: "Search & commands",
      placeholder: "Search a creation or command…",
      empty: "Nothing found",
      projects: "Creations",
      actions: "Actions",
      pages: "Go to",
      hint: "↑↓ to select · Enter to run · Esc to close",
      newCreation: "New creation",
      phoneFrame: "Toggle phone frame",
      exportCode: "Export code",
      capabilities: "Open capabilities",
      settings: "Settings",
      rules: "Project rules",
      timeMachine: "Time machine",
      canvas: "Multi-screen canvas",
      home: "Home",
      myCreations: "My creations",
      arcade: "Arcade",
      advisory: "Advisory",
      exported: "Code downloaded ⬇️",
    },
    msg: {
      reply: "Reply",
      like: "Helpful",
      dislike: "Not helpful",
      copy: "Copy",
      copied: "Copied ✓",
      details: "Details",
      edit: "Edit",
      retry: "Retry",
      duration: "Build duration",
      credits: "Credits used",
      free: "0 credits (free)",
      unknown: "—",
      copyLink: "Copy message link",
      linkCopied: "Link copied 🔗",
      quoted: "Quote added to the prompt ✍️",
      thanks: "Thanks for the feedback 💜",
    },
    frame: { rotate: "Rotate device", portrait: "Portrait", landscape: "Landscape" },
    wand: {
      button: "Magic wand: enhance the idea",
      working: "Cravio is upgrading your idea…",
      undo: "Undo enhance",
      failed: "Couldn't enhance right now. Try again.",
      tooShort: "Type a short idea first, then tap ✨",
      done: "Idea enhanced ✨",
    },
    rules: {
      button: "Rules",
      title: "Project rules",
      body: "These instructions are added automatically to every build and advisory question in this creation.",
      placeholder: "e.g. Always luxury Hebrew, dark design, rounded buttons",
      save: "Save rules",
      saved: "Rules saved ✓",
      savedLocal: "Rules saved on this device (cloud sync opens after the database update)",
      clear: "Clear",
      active: "Rules on",
      examples: [
        "Always luxury English",
        "Dark design with purple neon",
        "Rounded buttons",
        "Mobile first",
      ],
    },
  },
  ar: {
    palette: {
      open: "البحث والأوامر",
      placeholder: "ابحث عن إبداع أو أمر…",
      empty: "لم يُعثر على شيء",
      projects: "الإبداعات",
      actions: "إجراءات",
      pages: "انتقال سريع",
      hint: "↑↓ للاختيار · Enter للتنفيذ · Esc للإغلاق",
      newCreation: "إبداع جديد",
      phoneFrame: "إطار الهاتف",
      exportCode: "تصدير الكود",
      capabilities: "فتح مركز القدرات",
      settings: "الإعدادات",
      rules: "قواعد المشروع",
      timeMachine: "آلة الزمن",
      canvas: "لوحة متعددة الشاشات",
      home: "الرئيسية",
      myCreations: "إبداعاتي",
      arcade: "الأركيد",
      advisory: "الاستشارة",
      exported: "تم تنزيل الكود ⬇️",
    },
    msg: {
      reply: "اقتباس",
      like: "مفيد",
      dislike: "غير مفيد",
      copy: "نسخ",
      copied: "تم النسخ ✓",
      details: "تفاصيل",
      edit: "تعديل",
      retry: "إعادة الإرسال",
      duration: "مدة العمل",
      credits: "الأرصدة المستخدمة",
      free: "0 أرصدة (مجاني)",
      unknown: "—",
      copyLink: "نسخ رابط الرسالة",
      linkCopied: "تم نسخ الرابط 🔗",
      quoted: "أُضيف الاقتباس إلى المربع ✍️",
      thanks: "شكرًا على ملاحظتك 💜",
    },
    frame: { rotate: "تدوير الجهاز", portrait: "عمودي", landscape: "أفقي" },
    wand: {
      button: "العصا السحرية: حسّن الفكرة",
      working: "كرافيو يطوّر فكرتك…",
      undo: "تراجع عن التحسين",
      failed: "تعذّر التحسين الآن. حاول مجددًا.",
      tooShort: "اكتب فكرة قصيرة أولًا ثم اضغط ✨",
      done: "تم تحسين الفكرة ✨",
    },
    rules: {
      button: "القواعد",
      title: "قواعد المشروع",
      body: "تُضاف هذه التعليمات تلقائيًا إلى كل بناء وكل سؤال استشاري في هذا الإبداع.",
      placeholder: "مثال: عربية فاخرة دائمًا، تصميم داكن، أزرار مستديرة",
      save: "حفظ القواعد",
      saved: "تم حفظ القواعد ✓",
      savedLocal: "حُفظت القواعد على هذا الجهاز (المزامنة السحابية بعد تحديث قاعدة البيانات)",
      clear: "مسح",
      active: "القواعد مفعّلة",
      examples: ["عربية فاخرة دائمًا", "تصميم داكن بنيون بنفسجي", "أزرار مستديرة", "الهاتف أولًا"],
    },
  },
  ru: {
    palette: {
      open: "Поиск и команды",
      placeholder: "Найдите проект или команду…",
      empty: "Ничего не найдено",
      projects: "Проекты",
      actions: "Действия",
      pages: "Перейти",
      hint: "↑↓ выбор · Enter выполнить · Esc закрыть",
      newCreation: "Новый проект",
      phoneFrame: "Рамка телефона",
      exportCode: "Экспорт кода",
      capabilities: "Открыть центр возможностей",
      settings: "Настройки",
      rules: "Правила проекта",
      timeMachine: "Машина времени",
      canvas: "Холст экранов",
      home: "Главная",
      myCreations: "Мои проекты",
      arcade: "Аркада",
      advisory: "Консультация",
      exported: "Код скачан ⬇️",
    },
    msg: {
      reply: "Цитировать",
      like: "Полезно",
      dislike: "Бесполезно",
      copy: "Копировать",
      copied: "Скопировано ✓",
      details: "Детали",
      edit: "Изменить",
      retry: "Повторить",
      duration: "Время работы",
      credits: "Кредиты",
      free: "0 кредитов (бесплатно)",
      unknown: "—",
      copyLink: "Копировать ссылку",
      linkCopied: "Ссылка скопирована 🔗",
      quoted: "Цитата добавлена в поле ✍️",
      thanks: "Спасибо за отзыв 💜",
    },
    frame: { rotate: "Повернуть", portrait: "Портрет", landscape: "Альбом" },
    wand: {
      button: "Волшебная палочка: улучшить идею",
      working: "Cravio улучшает вашу идею…",
      undo: "Отменить улучшение",
      failed: "Не удалось улучшить. Попробуйте снова.",
      tooShort: "Сначала напишите короткую идею, затем нажмите ✨",
      done: "Идея улучшена ✨",
    },
    rules: {
      button: "Правила",
      title: "Правила проекта",
      body: "Эти указания автоматически добавляются к каждой сборке и каждому вопросу в этом проекте.",
      placeholder: "Например: всегда изысканный русский, тёмный дизайн, скруглённые кнопки",
      save: "Сохранить",
      saved: "Правила сохранены ✓",
      savedLocal:
        "Правила сохранены на этом устройстве (облачная синхронизация после обновления базы)",
      clear: "Очистить",
      active: "Правила включены",
      examples: [
        "Всегда изысканный русский",
        "Тёмный дизайн с фиолетовым неоном",
        "Скруглённые кнопки",
        "Сначала мобильные",
      ],
    },
  },
  es: {
    palette: {
      open: "Búsqueda y comandos",
      placeholder: "Busca una creación o un comando…",
      empty: "No se encontró nada",
      projects: "Creaciones",
      actions: "Acciones",
      pages: "Ir a",
      hint: "↑↓ elegir · Enter ejecutar · Esc cerrar",
      newCreation: "Nueva creación",
      phoneFrame: "Marco de móvil",
      exportCode: "Exportar código",
      capabilities: "Abrir centro de capacidades",
      settings: "Ajustes",
      rules: "Reglas del proyecto",
      timeMachine: "Máquina del tiempo",
      canvas: "Lienzo multipantalla",
      home: "Inicio",
      myCreations: "Mis creaciones",
      arcade: "Arcade",
      advisory: "Asesoría",
      exported: "Código descargado ⬇️",
    },
    msg: {
      reply: "Citar",
      like: "Útil",
      dislike: "No útil",
      copy: "Copiar",
      copied: "Copiado ✓",
      details: "Detalles",
      edit: "Editar",
      retry: "Reintentar",
      duration: "Tiempo de trabajo",
      credits: "Créditos usados",
      free: "0 créditos (gratis)",
      unknown: "—",
      copyLink: "Copiar enlace del mensaje",
      linkCopied: "Enlace copiado 🔗",
      quoted: "Cita añadida al cuadro ✍️",
      thanks: "Gracias por tu opinión 💜",
    },
    frame: { rotate: "Girar dispositivo", portrait: "Vertical", landscape: "Horizontal" },
    wand: {
      button: "Varita mágica: mejorar la idea",
      working: "Cravio está mejorando tu idea…",
      undo: "Deshacer mejora",
      failed: "No se pudo mejorar ahora. Inténtalo de nuevo.",
      tooShort: "Escribe primero una idea corta y luego toca ✨",
      done: "Idea mejorada ✨",
    },
    rules: {
      button: "Reglas",
      title: "Reglas del proyecto",
      body: "Estas instrucciones se añaden automáticamente a cada creación y a cada consulta de este proyecto.",
      placeholder: "p. ej.: Siempre español elegante, diseño oscuro, botones redondeados",
      save: "Guardar reglas",
      saved: "Reglas guardadas ✓",
      savedLocal:
        "Reglas guardadas en este dispositivo (la sincronización en la nube llega tras actualizar la base de datos)",
      clear: "Borrar",
      active: "Reglas activas",
      examples: [
        "Siempre español elegante",
        "Diseño oscuro con neón morado",
        "Botones redondeados",
        "Primero móvil",
      ],
    },
  },
});

export function quickCopy(lang: string): QuickCopy {
  return QUICK_COPY[(lang in QUICK_COPY ? lang : "en") as QLang];
}
