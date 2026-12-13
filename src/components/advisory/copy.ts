/** General Advisory (/advisory) copy in Cravio's 5 languages. */

import type { Lang } from "@/lib/i18n";

export interface AdvisoryCopy {
  placeholder: string;
  listening: string;
  send: string;
  mic: string;
  micStop: string;
  micUnsupported: string;
  copy: string;
  copied: string;
  thinking: string;
  error: string;
  retry: string;
  newChat: string;
  signInTitle: string;
  signInBody: string;
  signIn: string;
}

export const ADVISORY_COPY: Record<Lang, AdvisoryCopy> = {
  he: {
    placeholder: "שאלו את היועץ של Cravio…",
    listening: "מקשיב…",
    send: "שליחה",
    mic: "הקלטה קולית",
    micStop: "עצירת הקלטה",
    micUnsupported: "הקלטה קולית לא נתמכת בדפדפן הזה",
    copy: "העתקה",
    copied: "הועתק",
    thinking: "חושב…",
    error: "משהו השתבש בקבלת התשובה.",
    retry: "נסו שוב",
    newChat: "שיחה חדשה",
    signInTitle: "התחברו כדי להתייעץ",
    signInBody: "הייעוץ חינמי לגמרי — צריך רק חשבון Cravio.",
    signIn: "התחברות",
  },
  en: {
    placeholder: "Ask the Cravio advisor…",
    listening: "Listening…",
    send: "Send",
    mic: "Voice input",
    micStop: "Stop recording",
    micUnsupported: "Voice input isn't supported in this browser",
    copy: "Copy",
    copied: "Copied",
    thinking: "Thinking…",
    error: "Something went wrong getting the reply.",
    retry: "Try again",
    newChat: "New chat",
    signInTitle: "Sign in to get advice",
    signInBody: "Advisory is completely free — you just need a Cravio account.",
    signIn: "Sign in",
  },
  ar: {
    placeholder: "اسأل مستشار Cravio…",
    listening: "أستمع…",
    send: "إرسال",
    mic: "إدخال صوتي",
    micStop: "إيقاف التسجيل",
    micUnsupported: "الإدخال الصوتي غير مدعوم في هذا المتصفح",
    copy: "نسخ",
    copied: "تم النسخ",
    thinking: "يفكر…",
    error: "حدث خطأ أثناء تلقي الرد.",
    retry: "حاول مجددًا",
    newChat: "محادثة جديدة",
    signInTitle: "سجّل الدخول للحصول على استشارة",
    signInBody: "الاستشارة مجانية تمامًا — تحتاج فقط إلى حساب Cravio.",
    signIn: "تسجيل الدخول",
  },
  ru: {
    placeholder: "Спросите советника Cravio…",
    listening: "Слушаю…",
    send: "Отправить",
    mic: "Голосовой ввод",
    micStop: "Остановить запись",
    micUnsupported: "Голосовой ввод не поддерживается этим браузером",
    copy: "Копировать",
    copied: "Скопировано",
    thinking: "Думаю…",
    error: "Не удалось получить ответ.",
    retry: "Повторить",
    newChat: "Новый чат",
    signInTitle: "Войдите, чтобы получить совет",
    signInBody: "Советник полностью бесплатен — нужен только аккаунт Cravio.",
    signIn: "Войти",
  },
  es: {
    placeholder: "Pregunta al asesor de Cravio…",
    listening: "Escuchando…",
    send: "Enviar",
    mic: "Entrada de voz",
    micStop: "Detener grabación",
    micUnsupported: "La entrada de voz no es compatible con este navegador",
    copy: "Copiar",
    copied: "Copiado",
    thinking: "Pensando…",
    error: "Algo salió mal al obtener la respuesta.",
    retry: "Reintentar",
    newChat: "Nuevo chat",
    signInTitle: "Inicia sesión para recibir asesoría",
    signInBody: "La asesoría es totalmente gratis — solo necesitas una cuenta de Cravio.",
    signIn: "Iniciar sesión",
  },
};
