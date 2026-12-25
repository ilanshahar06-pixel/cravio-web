/** General Advisory (/advisory) copy in Cravio's 5 languages. */

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export interface AdvisoryCopy {
  hello: (name: string) => string;
  guestName: string;
  openers: string[];
  placeholder: string;
  listening: string;
  send: string;
  mic: string;
  micStop: string;
  micUnsupported: string;
  attach: string;
  removeFile: string;
  fileTooBig: (name: string) => string;
  fileUnsupported: (name: string) => string;
  tooManyFiles: string;
  dropFiles: string;
  copy: string;
  copied: string;
  thinking: string;
  error: string;
  retry: string;
  newChat: string;
  projectTitle: string;
  projectWelcome: string;
  close: string;
  chats: string;
  openSidebar: string;
  closeSidebar: string;
  deleteChat: string;
  deleteConfirm: string;
  noChats: string;
  signInTitle: string;
  signInBody: string;
  signIn: string;
}

export const ADVISORY_COPY: Record<Lang, AdvisoryCopy> = localized({
  he: {
    hello: (name) => `היי ${name}`,
    guestName: "יוצר",
    openers: [
      "על מה בא לך לדבר היום?",
      "יש שאלה שמציקה לך? בוא נפתור אותה יחד.",
      "ספר לי מה עובר לך בראש.",
      "מה נלמד היום?",
      "יש לי זמן לכל שאלה. מה תרצה לדעת?",
    ],
    placeholder: "שאלו את היועץ של Cravio…",
    listening: "מקשיב…",
    send: "שליחה",
    mic: "הקלטה קולית",
    micStop: "עצירת הקלטה",
    micUnsupported: "הקלטה קולית לא נתמכת בדפדפן הזה",
    attach: "צירוף קובץ",
    removeFile: "הסרת הקובץ",
    fileTooBig: (name) => `הקובץ ${name} גדול מדי (עד 8MB)`,
    fileUnsupported: (name) => `אי אפשר לצרף את ${name}. אפשר תמונות, PDF וקובצי טקסט.`,
    tooManyFiles: "אפשר לצרף עד 4 קבצים להודעה",
    dropFiles: "שחררו כאן כדי לצרף",
    copy: "העתקה",
    copied: "הועתק",
    thinking: "חושב…",
    error: "משהו השתבש בקבלת התשובה.",
    retry: "נסו שוב",
    newChat: "שיחה חדשה",
    projectTitle: "ייעוץ",
    projectWelcome: "היי! אני העוזר האישי של Cravio. אפשר לשאול אותי כל דבר, גם על היצירה הזו.",
    close: "סגירה",
    chats: "השיחות שלך",
    openSidebar: "פתיחת רשימת השיחות",
    closeSidebar: "סגירת רשימת השיחות",
    deleteChat: "מחיקת שיחה",
    deleteConfirm: "למחוק את השיחה הזו?",
    noChats: "עוד אין שיחות. מה שתשאלו יישמר כאן.",
    signInTitle: "התחברו כדי להתייעץ",
    signInBody: "הייעוץ חינמי לגמרי — צריך רק חשבון Cravio.",
    signIn: "התחברות",
  },
  en: {
    hello: (name) => `Hey ${name}`,
    guestName: "creator",
    openers: [
      "What's on your mind today?",
      "Got a question that's bugging you? Let's crack it.",
      "Tell me what you're thinking about.",
      "What shall we learn today?",
      "Ask me anything. I've got time.",
    ],
    placeholder: "Ask the Cravio advisor…",
    listening: "Listening…",
    send: "Send",
    mic: "Voice input",
    micStop: "Stop recording",
    micUnsupported: "Voice input isn't supported in this browser",
    attach: "Attach a file",
    removeFile: "Remove file",
    fileTooBig: (name) => `${name} is too large (8MB max)`,
    fileUnsupported: (name) => `Can't attach ${name}. Images, PDFs and text files work.`,
    tooManyFiles: "You can attach up to 4 files per message",
    dropFiles: "Drop here to attach",
    copy: "Copy",
    copied: "Copied",
    thinking: "Thinking…",
    error: "Something went wrong getting the reply.",
    retry: "Try again",
    newChat: "New chat",
    projectTitle: "Advisory",
    projectWelcome:
      "Hi! I'm Cravio's personal assistant. Ask me anything, including about this creation.",
    close: "Close",
    chats: "Your chats",
    openSidebar: "Open chats list",
    closeSidebar: "Close chats list",
    deleteChat: "Delete chat",
    deleteConfirm: "Delete this chat?",
    noChats: "No chats yet. What you ask will be saved here.",
    signInTitle: "Sign in to get advice",
    signInBody: "Advisory is completely free — you just need a Cravio account.",
    signIn: "Sign in",
  },
  ar: {
    hello: (name) => `مرحبًا ${name}`,
    guestName: "مبدع",
    openers: [
      "بماذا تفكر اليوم؟",
      "هل لديك سؤال يشغلك؟ لنحله معًا.",
      "أخبرني بما يدور في ذهنك.",
      "ماذا سنتعلم اليوم؟",
      "اسألني أي شيء، لدي وقت لك.",
    ],
    placeholder: "اسأل مستشار Cravio…",
    listening: "أستمع…",
    send: "إرسال",
    mic: "إدخال صوتي",
    micStop: "إيقاف التسجيل",
    micUnsupported: "الإدخال الصوتي غير مدعوم في هذا المتصفح",
    attach: "إرفاق ملف",
    removeFile: "إزالة الملف",
    fileTooBig: (name) => `الملف ${name} كبير جدًا (الحد 8MB)`,
    fileUnsupported: (name) => `لا يمكن إرفاق ${name}. الصور وملفات PDF والملفات النصية مدعومة.`,
    tooManyFiles: "يمكنك إرفاق 4 ملفات كحد أقصى في الرسالة",
    dropFiles: "أفلت هنا للإرفاق",
    copy: "نسخ",
    copied: "تم النسخ",
    thinking: "يفكر…",
    error: "حدث خطأ أثناء تلقي الرد.",
    retry: "حاول مجددًا",
    newChat: "محادثة جديدة",
    projectTitle: "استشارة",
    projectWelcome: "مرحبًا! أنا المساعد الشخصي في Cravio. اسألني أي شيء، حتى عن هذا الإبداع.",
    close: "إغلاق",
    chats: "محادثاتك",
    openSidebar: "فتح قائمة المحادثات",
    closeSidebar: "إغلاق قائمة المحادثات",
    deleteChat: "حذف المحادثة",
    deleteConfirm: "حذف هذه المحادثة؟",
    noChats: "لا توجد محادثات بعد. ستُحفظ أسئلتك هنا.",
    signInTitle: "سجّل الدخول للحصول على استشارة",
    signInBody: "الاستشارة مجانية تمامًا — تحتاج فقط إلى حساب Cravio.",
    signIn: "تسجيل الدخول",
  },
  ru: {
    hello: (name) => `Привет, ${name}`,
    guestName: "автор",
    openers: [
      "О чём поговорим сегодня?",
      "Есть вопрос, который не даёт покоя? Разберёмся вместе.",
      "Расскажите, о чём вы думаете.",
      "Что узнаем сегодня?",
      "Спрашивайте что угодно, у меня есть время.",
    ],
    placeholder: "Спросите советника Cravio…",
    listening: "Слушаю…",
    send: "Отправить",
    mic: "Голосовой ввод",
    micStop: "Остановить запись",
    micUnsupported: "Голосовой ввод не поддерживается этим браузером",
    attach: "Прикрепить файл",
    removeFile: "Удалить файл",
    fileTooBig: (name) => `Файл ${name} слишком большой (до 8 МБ)`,
    fileUnsupported: (name) =>
      `Нельзя прикрепить ${name}. Подходят изображения, PDF и текстовые файлы.`,
    tooManyFiles: "К сообщению можно прикрепить до 4 файлов",
    dropFiles: "Отпустите, чтобы прикрепить",
    copy: "Копировать",
    copied: "Скопировано",
    thinking: "Думаю…",
    error: "Не удалось получить ответ.",
    retry: "Повторить",
    newChat: "Новый чат",
    projectTitle: "Советник",
    projectWelcome:
      "Привет! Я личный помощник Cravio. Спрашивайте что угодно, в том числе об этом проекте.",
    close: "Закрыть",
    chats: "Ваши чаты",
    openSidebar: "Открыть список чатов",
    closeSidebar: "Закрыть список чатов",
    deleteChat: "Удалить чат",
    deleteConfirm: "Удалить этот чат?",
    noChats: "Чатов пока нет. Ваши вопросы будут сохраняться здесь.",
    signInTitle: "Войдите, чтобы получить совет",
    signInBody: "Советник полностью бесплатен — нужен только аккаунт Cravio.",
    signIn: "Войти",
  },
  es: {
    hello: (name) => `Hola, ${name}`,
    guestName: "creador",
    openers: [
      "¿Qué tienes en mente hoy?",
      "¿Una pregunta que no te deja en paz? Resolvámosla.",
      "Cuéntame en qué estás pensando.",
      "¿Qué aprendemos hoy?",
      "Pregúntame lo que quieras, tengo tiempo.",
    ],
    placeholder: "Pregunta al asesor de Cravio…",
    listening: "Escuchando…",
    send: "Enviar",
    mic: "Entrada de voz",
    micStop: "Detener grabación",
    micUnsupported: "La entrada de voz no es compatible con este navegador",
    attach: "Adjuntar archivo",
    removeFile: "Quitar archivo",
    fileTooBig: (name) => `${name} es demasiado grande (máx. 8 MB)`,
    fileUnsupported: (name) =>
      `No se puede adjuntar ${name}. Se admiten imágenes, PDF y archivos de texto.`,
    tooManyFiles: "Puedes adjuntar hasta 4 archivos por mensaje",
    dropFiles: "Suelta aquí para adjuntar",
    copy: "Copiar",
    copied: "Copiado",
    thinking: "Pensando…",
    error: "Algo salió mal al obtener la respuesta.",
    retry: "Reintentar",
    newChat: "Nuevo chat",
    projectTitle: "Asesoría",
    projectWelcome:
      "¡Hola! Soy el asistente personal de Cravio. Pregúntame lo que quieras, también sobre esta creación.",
    close: "Cerrar",
    chats: "Tus chats",
    openSidebar: "Abrir lista de chats",
    closeSidebar: "Cerrar lista de chats",
    deleteChat: "Eliminar chat",
    deleteConfirm: "¿Eliminar este chat?",
    noChats: "Aún no hay chats. Lo que preguntes se guardará aquí.",
    signInTitle: "Inicia sesión para recibir asesoría",
    signInBody: "La asesoría es totalmente gratis — solo necesitas una cuenta de Cravio.",
    signIn: "Iniciar sesión",
  },
});
