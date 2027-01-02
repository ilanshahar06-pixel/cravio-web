// The voices a person can choose for Cravio (Settings, Cravio's voice). One choice is used everywhere
// Cravio speaks: reading answers aloud and the live voice call. Each choice is the same kind of
// voice at every provider, so it stays close even when the provider changes. Pure: no keys here.
import { langMeta, localized, type Lang } from "@/lib/langs";
import { AZURE_VOICES, type TtsProvider } from "../podcast/tts";

export const VOICE_IDS = ["maya", "noa", "lia", "adam", "leo", "daniel"] as const;
export type VoiceId = (typeof VOICE_IDS)[number];
export const DEFAULT_VOICE: VoiceId = "maya";

/** How fast Cravio speaks, as a playback rate (the pitch stays the same). */
export const VOICE_SPEEDS = { slow: 0.88, normal: 1, fast: 1.15 } as const;
export type VoiceSpeed = keyof typeof VOICE_SPEEDS;

type Voice = {
  female: boolean;
  gemini: string;
  openai: string;
  elevenlabs: string;
  kokoro: string;
  /** How to speak, for the providers that follow directions: this is what makes it sound human. */
  manner: string;
  /** Microsoft has one woman and one man in most languages: the others are set apart by tone. */
  prosody: { rate: string; pitch: string };
};

export const VOICES: Record<VoiceId, Voice> = {
  maya: { female: true, gemini: "Kore", openai: "nova", elevenlabs: "21m00Tcm4TlvDq8ikWAM", kokoro: "af_heart", manner: "a warm, clear and friendly voice", prosody: { rate: "+0%", pitch: "+0%" } },
  noa: { female: true, gemini: "Leda", openai: "coral", elevenlabs: "MF3mGyEYCl7XYWbV9V6O", kokoro: "af_bella", manner: "a young, lively and smiling voice", prosody: { rate: "+8%", pitch: "+7%" } },
  lia: { female: true, gemini: "Aoede", openai: "shimmer", elevenlabs: "EXAVITQu4vr4xnSDxMaL", kokoro: "af_nicole", manner: "a soft, calm and gentle voice", prosody: { rate: "-7%", pitch: "-6%" } },
  adam: { female: false, gemini: "Charon", openai: "onyx", elevenlabs: "pNInz6obpgDQGcFmaJgB", kokoro: "am_michael", manner: "a deep, calm and reassuring voice", prosody: { rate: "-5%", pitch: "-6%" } },
  leo: { female: false, gemini: "Puck", openai: "echo", elevenlabs: "TxGEqnHWrfWFTfGW9XjX", kokoro: "am_puck", manner: "a cheerful, light and playful voice", prosody: { rate: "+8%", pitch: "+7%" } },
  daniel: { female: false, gemini: "Orus", openai: "ash", elevenlabs: "ErXwobaYiN019PkySvjV", kokoro: "am_fenrir", manner: "a confident, clear and steady voice", prosody: { rate: "+0%", pitch: "+0%" } },
};

/** The speaking directions sent with a text. One wording per voice and language, so every piece sounds alike. */
export function speakingStyle(id: VoiceId, lang: Lang): string {
  const language = langMeta(lang).english;
  return `Speak like a real person talking to a friend, in ${VOICES[id].manner}, with natural rhythm and intonation, short pauses between sentences, and a native ${language} accent`;
}

/** What the chosen voice is called at a provider. */
export function providerVoice(provider: TtsProvider, id: VoiceId, lang: Lang): string {
  const v = VOICES[id];
  if (provider === "azure") return AZURE_VOICES[lang][v.female ? 1 : 0];
  if (provider === "kokoro" && lang === "es") return v.female ? "ef_dora" : "em_alex";
  return v[provider];
}

type VoiceCopy = {
  title: string;
  hint: string;
  play: string;
  speed: string;
  speeds: Record<VoiceSpeed, string>;
  stop: string;
  signIn: string;
  sample: string;
  names: Record<VoiceId, string>;
  about: Record<VoiceId, string>;
};

export const VOICES_COPY: Record<Lang, VoiceCopy> = localized({
  he: {
    title: "הקול של Cravio",
    hint: "הקול שבחרתם מקריא את התשובות ומדבר בשיחה הקולית. נשמר בדפדפן הזה.",
    play: "השמעת דוגמה",
    speed: "קצב הדיבור",
    speeds: { slow: "איטי", normal: "רגיל", fast: "מהיר" },
    stop: "עצירה",
    signIn: "כדי לשמוע דוגמה צריך להתחבר.",
    sample: "היי, נעים להכיר! אני Cravio. מה נבנה היום?",
    names: { maya: "מאיה", noa: "נועה", lia: "ליה", adam: "אדם", leo: "ליאו", daniel: "דניאל" },
    about: { maya: "קול נשי, ברור ונעים", noa: "קול נשי, צעיר ואנרגטי", lia: "קול נשי, רך ורגוע", adam: "קול גברי, עמוק ורגוע", leo: "קול גברי, שמח וקליל", daniel: "קול גברי, ברור ובטוח" },
  },
  en: {
    title: "Cravio's voice",
    hint: "The voice you choose reads answers aloud and speaks in the voice call. Kept in this browser.",
    play: "Play a sample",
    speed: "Speaking speed",
    speeds: { slow: "Slow", normal: "Normal", fast: "Fast" },
    stop: "Stop",
    signIn: "Sign in to hear a sample.",
    sample: "Hi, nice to meet you! I'm Cravio. What shall we build today?",
    names: { maya: "Maya", noa: "Noa", lia: "Lia", adam: "Adam", leo: "Leo", daniel: "Daniel" },
    about: { maya: "Woman's voice, clear and pleasant", noa: "Woman's voice, young and lively", lia: "Woman's voice, soft and calm", adam: "Man's voice, deep and calm", leo: "Man's voice, cheerful and light", daniel: "Man's voice, clear and confident" },
  },
  ar: {
    title: "صوت Cravio",
    hint: "الصوت الذي تختاره يقرأ الإجابات ويتحدث في المكالمة الصوتية. يُحفظ في هذا المتصفح.",
    play: "تشغيل عيّنة",
    speed: "سرعة الكلام",
    speeds: { slow: "بطيء", normal: "عادي", fast: "سريع" },
    stop: "إيقاف",
    signIn: "سجّل الدخول لسماع عيّنة.",
    sample: "مرحبًا، سعيد بلقائك! أنا Cravio. ماذا نبني اليوم؟",
    names: { maya: "مايا", noa: "نوا", lia: "ليا", adam: "آدم", leo: "ليو", daniel: "دانيال" },
    about: { maya: "صوت نسائي واضح ولطيف", noa: "صوت نسائي شاب وحيوي", lia: "صوت نسائي ناعم وهادئ", adam: "صوت رجالي عميق وهادئ", leo: "صوت رجالي مرح وخفيف", daniel: "صوت رجالي واضح وواثق" },
  },
  ru: {
    title: "Голос Cravio",
    hint: "Выбранный голос читает ответы вслух и говорит в голосовом звонке. Хранится в этом браузере.",
    play: "Прослушать пример",
    speed: "Скорость речи",
    speeds: { slow: "Медленно", normal: "Обычно", fast: "Быстро" },
    stop: "Остановить",
    signIn: "Войдите, чтобы прослушать пример.",
    sample: "Привет, приятно познакомиться! Я Cravio. Что создадим сегодня?",
    names: { maya: "Майя", noa: "Ноа", lia: "Лия", adam: "Адам", leo: "Лео", daniel: "Даниэль" },
    about: { maya: "Женский, ясный и приятный", noa: "Женский, молодой и живой", lia: "Женский, мягкий и спокойный", adam: "Мужской, глубокий и спокойный", leo: "Мужской, весёлый и лёгкий", daniel: "Мужской, ясный и уверенный" },
  },
  es: {
    title: "La voz de Cravio",
    hint: "La voz que elijas lee las respuestas y habla en la llamada de voz. Se guarda en este navegador.",
    play: "Escuchar una muestra",
    speed: "Velocidad al hablar",
    speeds: { slow: "Lenta", normal: "Normal", fast: "Rápida" },
    stop: "Detener",
    signIn: "Inicia sesión para escuchar una muestra.",
    sample: "¡Hola, mucho gusto! Soy Cravio. ¿Qué creamos hoy?",
    names: { maya: "Maya", noa: "Noa", lia: "Lia", adam: "Adam", leo: "Leo", daniel: "Daniel" },
    about: { maya: "Voz femenina, clara y agradable", noa: "Voz femenina, joven y animada", lia: "Voz femenina, suave y tranquila", adam: "Voz masculina, grave y tranquila", leo: "Voz masculina, alegre y ligera", daniel: "Voz masculina, clara y segura" },
  },
});
