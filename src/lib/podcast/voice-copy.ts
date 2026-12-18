// What the editor says while Cravio reads a podcast with studio voices, in every app language.
type Lang = "he" | "en" | "ar" | "ru" | "es";

const COPY = {
  he: {
    rendering: "מקליטים קולות אולפן…",
    done: "🎙️ קולות האולפן מוכנים",
    TTS_NO_PROVIDER: "קולות האולפן עוד לא הופעלו בקרביו. הפרק מתנגן בינתיים בקול הדפדפן.",
    TTS_KEY_INVALID: "שירות הקול של קרביו לא זמין כרגע. הפרק מתנגן בקול הדפדפן.",
    TTS_RATE_LIMIT: "שירות הקול עמוס. נסו שוב בעוד רגע.",
    TTS_STORAGE_MISSING: "אחסון הקולות עוד לא הוגדר (podcast-audio).",
    failed: "יצירת קולות האולפן נכשלה. לא ירדו קרדיטים.",
  },
  en: {
    rendering: "Recording studio voices…",
    done: "🎙️ Studio voices are ready",
    TTS_NO_PROVIDER:
      "Studio voices aren't switched on in Cravio yet. The episode plays with the browser voice for now.",
    TTS_KEY_INVALID:
      "Cravio's voice service is unavailable right now. The episode plays with the browser voice.",
    TTS_RATE_LIMIT: "The voice service is busy. Try again in a moment.",
    TTS_STORAGE_MISSING: "Voice storage isn't set up yet (podcast-audio).",
    failed: "Creating studio voices failed. No credits were used.",
  },
  ar: {
    rendering: "نسجّل أصوات الاستوديو…",
    done: "🎙️ أصوات الاستوديو جاهزة",
    TTS_NO_PROVIDER:
      "لم تُفعَّل أصوات الاستوديو في كرافيو بعد. تُشغَّل الحلقة بصوت المتصفح حاليًا.",
    TTS_KEY_INVALID: "خدمة الصوت في كرافيو غير متاحة الآن. تُشغَّل الحلقة بصوت المتصفح.",
    TTS_RATE_LIMIT: "خدمة الصوت مشغولة. حاول بعد لحظة.",
    TTS_STORAGE_MISSING: "تخزين الأصوات غير مُعدّ بعد (podcast-audio).",
    failed: "فشل إنشاء أصوات الاستوديو. لم تُخصم أي أرصدة.",
  },
  ru: {
    rendering: "Записываем студийные голоса…",
    done: "🎙️ Студийные голоса готовы",
    TTS_NO_PROVIDER:
      "Студийные голоса в Cravio ещё не включены. Пока выпуск звучит голосом браузера.",
    TTS_KEY_INVALID: "Голосовой сервис Cravio сейчас недоступен. Выпуск звучит голосом браузера.",
    TTS_RATE_LIMIT: "Голосовой сервис занят. Попробуйте чуть позже.",
    TTS_STORAGE_MISSING: "Хранилище голосов ещё не настроено (podcast-audio).",
    failed: "Не удалось создать студийные голоса. Кредиты не списаны.",
  },
  es: {
    rendering: "Grabando voces de estudio…",
    done: "🎙️ Las voces de estudio están listas",
    TTS_NO_PROVIDER:
      "Las voces de estudio aún no están activadas en Cravio. Por ahora el episodio suena con la voz del navegador.",
    TTS_KEY_INVALID:
      "El servicio de voz de Cravio no está disponible ahora. El episodio suena con la voz del navegador.",
    TTS_RATE_LIMIT: "El servicio de voz está ocupado. Inténtalo en un momento.",
    TTS_STORAGE_MISSING: "El almacenamiento de voces aún no está configurado (podcast-audio).",
    failed: "No se pudieron crear las voces de estudio. No se usaron créditos.",
  },
} satisfies Record<Lang, Record<string, string>>;

export type VoiceCopy = (typeof COPY)["he"];

export function voiceCopy(lang: string): VoiceCopy {
  return COPY[(lang in COPY ? lang : "en") as Lang];
}

/** A server error code turned into words. */
export function voiceErrorText(lang: string, message: string | undefined): string {
  const c = voiceCopy(lang);
  const code = (message || "").trim();
  if (
    code === "TTS_NO_PROVIDER" ||
    code === "TTS_KEY_INVALID" ||
    code === "TTS_RATE_LIMIT" ||
    code === "TTS_STORAGE_MISSING"
  )
    return c[code];
  return c.failed;
}
