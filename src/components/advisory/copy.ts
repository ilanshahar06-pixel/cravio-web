/** General Advisory (/advisory) copy in Cravio's 5 languages. */

import type { Lang } from "@/lib/i18n";

export type SuggestionIcon = "game" | "app" | "bug" | "design";

export interface Suggestion {
  icon: SuggestionIcon;
  title: string;
  prompt: string;
}

export interface AdvisoryCopy {
  greeting: (name: string) => string;
  guestName: string;
  subtitle: string;
  freeBadge: string;
  suggestions: Suggestion[];
  placeholder: string;
  listening: string;
  send: string;
  mic: string;
  micStop: string;
  micUnsupported: string;
  copy: string;
  copied: string;
  thinking: string;
  buildTitle: string;
  buildSub: string;
  building: string;
  buildFailed: string;
  error: string;
  retry: string;
  newChat: string;
  disclaimer: string;
  signInTitle: string;
  signInBody: string;
  signIn: string;
}

export const ADVISORY_COPY: Record<Lang, AdvisoryCopy> = {
  he: {
    greeting: (name) => `מה נתכנן היום, ${name}?`,
    guestName: "יוצר",
    subtitle: "ייעוץ, תכנון וסיעור מוחות ללא עלות קרדיטים.",
    freeBadge: "חינם",
    suggestions: [
      {
        icon: "game",
        title: "משחק ארקייד רטרו עם שלבים ובוסים",
        prompt: "תכנן לי משחק ארקייד רטרו עם שלבים, בוסים, ניקוד ומערכת חיים.",
      },
      {
        icon: "app",
        title: "אפליקציית ניהול משימות ודשבורד מעוצב",
        prompt: "תכנן אפליקציית ניהול משימות עם דשבורד מעוצב, סטטיסטיקות ותזכורות.",
      },
      {
        icon: "bug",
        title: "מציאת באגים ושיפור ארכיטקטורת קוד",
        prompt: "עזור לי למצוא באגים ולשפר את ארכיטקטורת הקוד של אפליקציית React.",
      },
      {
        icon: "design",
        title: "רעיונות לעיצוב דף נחיתה יוקרתי וממיר",
        prompt: "תן לי רעיונות לעיצוב דף נחיתה יוקרתי וממיר למוצר דיגיטלי.",
      },
    ],
    placeholder: "שאלו את היועץ של Cravio…",
    listening: "מקשיב…",
    send: "שליחה",
    mic: "הקלטה קולית",
    micStop: "עצירת הקלטה",
    micUnsupported: "הקלטה קולית לא נתמכת בדפדפן הזה",
    copy: "העתקה",
    copied: "הועתק",
    thinking: "חושב…",
    buildTitle: "הפוך לפרויקט ובנה עכשיו",
    buildSub: "נעביר את התוכנית ישר למסך הבנייה עם פרומפט מוכן",
    building: "פותח את מסך הבנייה…",
    buildFailed: "לא הצלחנו ליצור את הפרויקט",
    error: "משהו השתבש בקבלת התשובה.",
    retry: "נסו שוב",
    newChat: "שיחה חדשה",
    disclaimer: "הייעוץ חינמי ואינו צורך קרדיטים. כדאי לבדוק המלצות חשובות.",
    signInTitle: "התחברו כדי להתייעץ",
    signInBody: "הייעוץ חינמי לגמרי — צריך רק חשבון Cravio.",
    signIn: "התחברות",
  },
  en: {
    greeting: (name) => `What shall we plan today, ${name}?`,
    guestName: "creator",
    subtitle: "Advice, planning and brainstorming at zero credit cost.",
    freeBadge: "Free",
    suggestions: [
      {
        icon: "game",
        title: "A retro arcade game with levels and bosses",
        prompt: "Plan a retro arcade game with levels, bosses, scoring and a lives system.",
      },
      {
        icon: "app",
        title: "A task manager app with a polished dashboard",
        prompt: "Plan a task management app with a polished dashboard, stats and reminders.",
      },
      {
        icon: "bug",
        title: "Find bugs and improve code architecture",
        prompt: "Help me find bugs and improve the architecture of a React app.",
      },
      {
        icon: "design",
        title: "Ideas for a premium, high-converting landing page",
        prompt:
          "Give me design ideas for a premium, high-converting landing page for a digital product.",
      },
    ],
    placeholder: "Ask the Cravio advisor…",
    listening: "Listening…",
    send: "Send",
    mic: "Voice input",
    micStop: "Stop recording",
    micUnsupported: "Voice input isn't supported in this browser",
    copy: "Copy",
    copied: "Copied",
    thinking: "Thinking…",
    buildTitle: "Turn into a project and build now",
    buildSub: "We'll send this plan straight to the Builder with a ready prompt",
    building: "Opening the Builder…",
    buildFailed: "Couldn't create the project",
    error: "Something went wrong getting the reply.",
    retry: "Try again",
    newChat: "New chat",
    disclaimer: "Advisory is free and uses no credits. Double-check important advice.",
    signInTitle: "Sign in to get advice",
    signInBody: "Advisory is completely free — you just need a Cravio account.",
    signIn: "Sign in",
  },
  ar: {
    greeting: (name) => `ماذا سنخطط اليوم يا ${name}؟`,
    guestName: "مبدع",
    subtitle: "استشارة وتخطيط وعصف ذهني دون أي تكلفة من الأرصدة.",
    freeBadge: "مجاني",
    suggestions: [
      {
        icon: "game",
        title: "لعبة أركيد كلاسيكية بمراحل وزعماء",
        prompt: "خطط لي لعبة أركيد كلاسيكية بمراحل وزعماء ونقاط ونظام أرواح.",
      },
      {
        icon: "app",
        title: "تطبيق لإدارة المهام مع لوحة تحكم أنيقة",
        prompt: "خطط لتطبيق إدارة مهام مع لوحة تحكم أنيقة وإحصائيات وتذكيرات.",
      },
      {
        icon: "bug",
        title: "إيجاد الأخطاء وتحسين بنية الكود",
        prompt: "ساعدني في إيجاد الأخطاء وتحسين بنية تطبيق React.",
      },
      {
        icon: "design",
        title: "أفكار لصفحة هبوط فاخرة وعالية التحويل",
        prompt: "أعطني أفكارًا لتصميم صفحة هبوط فاخرة وعالية التحويل لمنتج رقمي.",
      },
    ],
    placeholder: "اسأل مستشار Cravio…",
    listening: "أستمع…",
    send: "إرسال",
    mic: "إدخال صوتي",
    micStop: "إيقاف التسجيل",
    micUnsupported: "الإدخال الصوتي غير مدعوم في هذا المتصفح",
    copy: "نسخ",
    copied: "تم النسخ",
    thinking: "يفكر…",
    buildTitle: "حوّله إلى مشروع وابنِه الآن",
    buildSub: "سننقل الخطة مباشرة إلى شاشة البناء مع وصف جاهز",
    building: "جارٍ فتح شاشة البناء…",
    buildFailed: "تعذّر إنشاء المشروع",
    error: "حدث خطأ أثناء تلقي الرد.",
    retry: "حاول مجددًا",
    newChat: "محادثة جديدة",
    disclaimer: "الاستشارة مجانية ولا تستهلك أرصدة. تحقق من النصائح المهمة.",
    signInTitle: "سجّل الدخول للحصول على استشارة",
    signInBody: "الاستشارة مجانية تمامًا — تحتاج فقط إلى حساب Cravio.",
    signIn: "تسجيل الدخول",
  },
  ru: {
    greeting: (name) => `Что спланируем сегодня, ${name}?`,
    guestName: "автор",
    subtitle: "Советы, планирование и мозговой штурм — без списания кредитов.",
    freeBadge: "Бесплатно",
    suggestions: [
      {
        icon: "game",
        title: "Ретро-аркада с уровнями и боссами",
        prompt: "Спланируй ретро-аркаду с уровнями, боссами, очками и системой жизней.",
      },
      {
        icon: "app",
        title: "Менеджер задач со стильным дашбордом",
        prompt:
          "Спланируй приложение для задач со стильным дашбордом, статистикой и напоминаниями.",
      },
      {
        icon: "bug",
        title: "Поиск багов и улучшение архитектуры",
        prompt: "Помоги найти баги и улучшить архитектуру React-приложения.",
      },
      {
        icon: "design",
        title: "Идеи для премиального лендинга",
        prompt:
          "Дай идеи дизайна премиального лендинга с высокой конверсией для цифрового продукта.",
      },
    ],
    placeholder: "Спросите советника Cravio…",
    listening: "Слушаю…",
    send: "Отправить",
    mic: "Голосовой ввод",
    micStop: "Остановить запись",
    micUnsupported: "Голосовой ввод не поддерживается этим браузером",
    copy: "Копировать",
    copied: "Скопировано",
    thinking: "Думаю…",
    buildTitle: "Превратить в проект и собрать",
    buildSub: "План сразу попадёт в конструктор с готовым запросом",
    building: "Открываем конструктор…",
    buildFailed: "Не удалось создать проект",
    error: "Не удалось получить ответ.",
    retry: "Повторить",
    newChat: "Новый чат",
    disclaimer: "Советы бесплатны и не тратят кредиты. Проверяйте важные рекомендации.",
    signInTitle: "Войдите, чтобы получить совет",
    signInBody: "Советник полностью бесплатен — нужен только аккаунт Cravio.",
    signIn: "Войти",
  },
  es: {
    greeting: (name) => `¿Qué planeamos hoy, ${name}?`,
    guestName: "creador",
    subtitle: "Asesoría, planificación y lluvia de ideas sin gastar créditos.",
    freeBadge: "Gratis",
    suggestions: [
      {
        icon: "game",
        title: "Un arcade retro con niveles y jefes",
        prompt: "Planea un juego arcade retro con niveles, jefes, puntuación y sistema de vidas.",
      },
      {
        icon: "app",
        title: "App de tareas con un dashboard elegante",
        prompt:
          "Planea una app de gestión de tareas con un dashboard elegante, estadísticas y recordatorios.",
      },
      {
        icon: "bug",
        title: "Encontrar bugs y mejorar la arquitectura",
        prompt: "Ayúdame a encontrar bugs y mejorar la arquitectura de una app React.",
      },
      {
        icon: "design",
        title: "Ideas para una landing premium que convierta",
        prompt:
          "Dame ideas de diseño para una landing premium y de alta conversión para un producto digital.",
      },
    ],
    placeholder: "Pregunta al asesor de Cravio…",
    listening: "Escuchando…",
    send: "Enviar",
    mic: "Entrada de voz",
    micStop: "Detener grabación",
    micUnsupported: "La entrada de voz no es compatible con este navegador",
    copy: "Copiar",
    copied: "Copiado",
    thinking: "Pensando…",
    buildTitle: "Convertir en proyecto y construir",
    buildSub: "Enviaremos el plan directo al Builder con un prompt listo",
    building: "Abriendo el Builder…",
    buildFailed: "No se pudo crear el proyecto",
    error: "Algo salió mal al obtener la respuesta.",
    retry: "Reintentar",
    newChat: "Nuevo chat",
    disclaimer: "La asesoría es gratis y no usa créditos. Verifica los consejos importantes.",
    signInTitle: "Inicia sesión para recibir asesoría",
    signInBody: "La asesoría es totalmente gratis — solo necesitas una cuenta de Cravio.",
    signIn: "Iniciar sesión",
  },
};
