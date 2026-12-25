import type { Lang } from "@/lib/i18n";
import type { PersonaId, VoiceState } from "./live";
import { localized } from "@/lib/langs";

export type VoiceCopy = {
  button: string;
  title: string;
  subtitle: string;
  close: string;
  states: Record<VoiceState, string>;
  tapToTalk: string;
  stop: string;
  you: string;
  cravio: string;
  persona: string;
  personas: Record<PersonaId, string>;
  bargeIn: string;
  bargeInTip: string;
  micDenied: string;
  micMissing: string;
  retry: string;
  unsupported: string;
  recording: string;
  sendRecording: string;
  failed: string;
  buildTitle: string;
  buildIn: (n: number) => string;
  buildNow: string;
  cancel: string;
  buildSent: string;
  buildBusy: string;
  hint: string;
  mute: string;
  unmute: string;
};

export const VOICE_COPY: Record<Lang, VoiceCopy> = localized({
  he: {
    button: "קול חי",
    title: "Cravio Live",
    subtitle: "דברו עם Cravio, והוא יבנה בשבילכם",
    close: "סגירה",
    states: { idle: "מוכן", listening: "מקשיב…", thinking: "חושב…", speaking: "מדבר…" },
    tapToTalk: "הקישו כדי לדבר",
    stop: "עצירה",
    you: "אתם",
    cravio: "Cravio",
    persona: "אישיות",
    personas: { warm: "חם וידידותי", energetic: "אנרגטי ויצירתי", executive: "מקצועי וממוקד" },
    bargeIn: "קטיעת תשובות חיות",
    bargeInTip: "כשמתחילים לדבר, Cravio מפסיק לדבר ומקשיב",
    micDenied: "אין גישה למיקרופון. אפשרו אותה בהגדרות הדפדפן.",
    micMissing: "לא נמצא מיקרופון. חברו מיקרופון ונסו שוב.",
    retry: "נסה שוב",
    unsupported: "הדפדפן לא תומך בזיהוי דיבור חי. מקליטים ושולחים במקום.",
    recording: "מקליט…",
    sendRecording: "שליחת ההקלטה",
    failed: "משהו השתבש. נסו שוב.",
    buildTitle: "פעולת בנייה",
    buildIn: (n) => `נשלח לבנייה בעוד ${n}…`,
    buildNow: "בנה עכשיו",
    cancel: "ביטול",
    buildSent: "נשלח לבונה ✨",
    buildBusy: "בנייה אחרת רצה. ההוראה הוכנסה לבר.",
    hint: 'נסו: "הוסף שמירת ניקוד" או "איך לשפר את המשחק?"',
    mute: "השתקת הקול",
    unmute: "הפעלת הקול",
  },
  en: {
    button: "Live Voice",
    title: "Cravio Live",
    subtitle: "Talk to Cravio and it builds for you",
    close: "Close",
    states: {
      idle: "Ready",
      listening: "Listening…",
      thinking: "Thinking…",
      speaking: "Speaking…",
    },
    tapToTalk: "Tap to talk",
    stop: "Stop",
    you: "You",
    cravio: "Cravio",
    persona: "Persona",
    personas: {
      warm: "Warm & Friendly",
      energetic: "Energetic & Creative",
      executive: "Executive & Focused",
    },
    bargeIn: "Interrupt Live Responses",
    bargeInTip: "When you start talking, Cravio stops and listens",
    micDenied: "No microphone access. Allow it in your browser settings.",
    micMissing: "No microphone found. Connect one and try again.",
    retry: "Try again",
    unsupported: "This browser has no live speech recognition. Record and send instead.",
    recording: "Recording…",
    sendRecording: "Send recording",
    failed: "Something went wrong. Try again.",
    buildTitle: "Build action",
    buildIn: (n) => `Sending to the builder in ${n}…`,
    buildNow: "Build now",
    cancel: "Cancel",
    buildSent: "Sent to the builder ✨",
    buildBusy: "Another build is running. The instruction is in the prompt bar.",
    hint: 'Try: "add score saving" or "how can I improve the game?"',
    mute: "Mute voice",
    unmute: "Unmute voice",
  },
  ar: {
    button: "صوت مباشر",
    title: "Cravio Live",
    subtitle: "تحدّث مع Cravio وسيبني لك",
    close: "إغلاق",
    states: { idle: "جاهز", listening: "يستمع…", thinking: "يفكّر…", speaking: "يتحدّث…" },
    tapToTalk: "اضغط للتحدّث",
    stop: "إيقاف",
    you: "أنت",
    cravio: "Cravio",
    persona: "الشخصية",
    personas: { warm: "دافئ وودود", energetic: "حيوي ومبدع", executive: "مهني ومركّز" },
    bargeIn: "مقاطعة الردود المباشرة",
    bargeInTip: "عندما تبدأ بالكلام، يتوقف Cravio ويستمع",
    micDenied: "لا يوجد وصول إلى الميكروفون. اسمح به في إعدادات المتصفح.",
    micMissing: "لم يتم العثور على ميكروفون. وصّل ميكروفونًا وحاول مرة أخرى.",
    retry: "حاول مرة أخرى",
    unsupported: "المتصفح لا يدعم التعرّف المباشر على الكلام. سجّل وأرسل بدلاً من ذلك.",
    recording: "جارٍ التسجيل…",
    sendRecording: "إرسال التسجيل",
    failed: "حدث خطأ. حاول مرة أخرى.",
    buildTitle: "إجراء بناء",
    buildIn: (n) => `سيُرسل إلى البنّاء خلال ${n}…`,
    buildNow: "ابنِ الآن",
    cancel: "إلغاء",
    buildSent: "أُرسل إلى البنّاء ✨",
    buildBusy: "هناك بناء آخر قيد التشغيل. التعليمات في شريط الطلب.",
    hint: 'جرّب: "أضف حفظ النقاط" أو "كيف أحسّن اللعبة؟"',
    mute: "كتم الصوت",
    unmute: "تشغيل الصوت",
  },
  ru: {
    button: "Живой голос",
    title: "Cravio Live",
    subtitle: "Говорите с Cravio — и он построит за вас",
    close: "Закрыть",
    states: { idle: "Готов", listening: "Слушаю…", thinking: "Думаю…", speaking: "Говорю…" },
    tapToTalk: "Нажмите, чтобы говорить",
    stop: "Стоп",
    you: "Вы",
    cravio: "Cravio",
    persona: "Характер",
    personas: {
      warm: "Тёплый и дружелюбный",
      energetic: "Энергичный и творческий",
      executive: "Деловой и собранный",
    },
    bargeIn: "Прерывать живые ответы",
    bargeInTip: "Когда вы начинаете говорить, Cravio замолкает и слушает",
    micDenied: "Нет доступа к микрофону. Разрешите его в настройках браузера.",
    micMissing: "Микрофон не найден. Подключите его и попробуйте снова.",
    retry: "Попробовать снова",
    unsupported: "Браузер не поддерживает живое распознавание речи. Запишите и отправьте.",
    recording: "Запись…",
    sendRecording: "Отправить запись",
    failed: "Что-то пошло не так. Попробуйте снова.",
    buildTitle: "Действие сборки",
    buildIn: (n) => `Отправка в сборку через ${n}…`,
    buildNow: "Собрать сейчас",
    cancel: "Отмена",
    buildSent: "Отправлено в сборку ✨",
    buildBusy: "Идёт другая сборка. Инструкция вставлена в строку запроса.",
    hint: "Попробуйте: «добавь сохранение очков» или «как улучшить игру?»",
    mute: "Выключить голос",
    unmute: "Включить голос",
  },
  es: {
    button: "Voz en vivo",
    title: "Cravio Live",
    subtitle: "Habla con Cravio y construirá por ti",
    close: "Cerrar",
    states: {
      idle: "Listo",
      listening: "Escuchando…",
      thinking: "Pensando…",
      speaking: "Hablando…",
    },
    tapToTalk: "Toca para hablar",
    stop: "Detener",
    you: "Tú",
    cravio: "Cravio",
    persona: "Personalidad",
    personas: {
      warm: "Cálido y cercano",
      energetic: "Enérgico y creativo",
      executive: "Ejecutivo y enfocado",
    },
    bargeIn: "Interrumpir respuestas en vivo",
    bargeInTip: "Cuando empiezas a hablar, Cravio se calla y escucha",
    micDenied: "Sin acceso al micrófono. Permítelo en los ajustes del navegador.",
    micMissing: "No se encontró un micrófono. Conecta uno e inténtalo de nuevo.",
    retry: "Reintentar",
    unsupported: "Este navegador no tiene reconocimiento de voz en vivo. Graba y envía.",
    recording: "Grabando…",
    sendRecording: "Enviar grabación",
    failed: "Algo salió mal. Inténtalo de nuevo.",
    buildTitle: "Acción de construcción",
    buildIn: (n) => `Enviando al constructor en ${n}…`,
    buildNow: "Construir ya",
    cancel: "Cancelar",
    buildSent: "Enviado al constructor ✨",
    buildBusy: "Hay otra construcción en marcha. La instrucción está en la barra.",
    hint: 'Prueba: "añade guardado de puntuación" o "¿cómo mejoro el juego?"',
    mute: "Silenciar voz",
    unmute: "Activar voz",
  },
});

export const voiceCopy = (lang: Lang): VoiceCopy => VOICE_COPY[lang] ?? VOICE_COPY.en;
