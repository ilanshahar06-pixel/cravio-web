// The user's own studio-voice API keys (ElevenLabs / OpenAI). They stay on this device only:
// never synced to the account, never saved in a creation. A build sends one with the request
// that needs it, and the server uses it for that request alone.

export const VOICE_KEY_PROVIDERS = ["elevenlabs", "openai"] as const;
export type VoiceKeyProvider = (typeof VOICE_KEY_PROVIDERS)[number];
export type VoiceKeys = Partial<Record<VoiceKeyProvider, string>>;

const STORAGE_KEY = "cravio.voiceKeys.v1";

/** A plausible key: printable, no spaces, a sane length. The provider checks the rest. */
export function cleanVoiceKey(key: string): string | null {
  const k = key.trim();
  if (k.length < 20 || k.length > 200) return null;
  if (!/^[\x21-\x7e]+$/.test(k)) return null;
  return k;
}

/** Shows enough of a key to recognise it, never the whole thing. */
export function maskVoiceKey(key: string): string {
  return key.length <= 8 ? "••••" : `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

export function loadVoiceKeys(storage: Pick<Storage, "getItem"> | null = safeStorage()): VoiceKeys {
  if (!storage) return {};
  try {
    const raw = JSON.parse(storage.getItem(STORAGE_KEY) || "{}") as Record<string, unknown>;
    const out: VoiceKeys = {};
    for (const p of VOICE_KEY_PROVIDERS) {
      const k = typeof raw[p] === "string" ? cleanVoiceKey(raw[p] as string) : null;
      if (k) out[p] = k;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveVoiceKeys(
  keys: VoiceKeys,
  storage: Pick<Storage, "setItem" | "removeItem"> | null = safeStorage(),
) {
  if (!storage) return;
  const clean: VoiceKeys = {};
  for (const p of VOICE_KEY_PROVIDERS) {
    const k = keys[p] ? cleanVoiceKey(keys[p]!) : null;
    if (k) clean[p] = k;
  }
  if (Object.keys(clean).length) storage.setItem(STORAGE_KEY, JSON.stringify(clean));
  else storage.removeItem(STORAGE_KEY);
}

/** The key a studio-voice render should use: ElevenLabs first (best Hebrew), then OpenAI. */
export function ownVoiceKey(
  keys: VoiceKeys,
): { provider: VoiceKeyProvider; key: string } | undefined {
  for (const p of VOICE_KEY_PROVIDERS) if (keys[p]) return { provider: p, key: keys[p]! };
  return undefined;
}

function safeStorage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

type Lang = "he" | "en" | "ar" | "ru" | "es";

const COPY = {
  he: {
    title: "קולות אולפן (HD) · מפתח משלך",
    hint: "הכניסו מפתח API אישי של ElevenLabs או OpenAI ותקבלו קולות אולפן נוירוניים לפודקאסטים בלי הגבלה ובלי קרדיטים. המפתח נשמר רק במכשיר הזה ולא נשלח לשום מקום מלבד ספק הקול.",
    elevenlabs: "מפתח ElevenLabs",
    openai: "מפתח OpenAI",
    save: "שמירה",
    remove: "הסרה",
    saved: "המפתח נשמר במכשיר הזה",
    removed: "המפתח הוסר",
    invalid: "המפתח לא נראה תקין",
    active: "פעיל",
    // Studio render results, shown in the editor.
    rendering: "מקליטים קולות אולפן…",
    done: "🎙️ קולות האולפן מוכנים",
    TTS_NO_PROVIDER: "קולות אולפן עדיין לא זמינים. הוסיפו מפתח ElevenLabs או OpenAI בהגדרות ← AI.",
    TTS_KEY_INVALID: "ספק הקול דחה את המפתח. בדקו אותו בהגדרות ← AI.",
    TTS_RATE_LIMIT: "ספק הקול עמוס או שהמכסה נגמרה. נסו שוב בעוד רגע.",
    TTS_STORAGE_MISSING: "אחסון הקולות עוד לא הוגדר (podcast-audio).",
    failed: "יצירת קולות האולפן נכשלה. לא ירדו קרדיטים.",
  },
  en: {
    title: "Studio voices (HD) · your own key",
    hint: "Add your personal ElevenLabs or OpenAI API key for unlimited studio-quality neural podcast voices, with no credits. The key stays on this device and goes only to the voice provider.",
    elevenlabs: "ElevenLabs key",
    openai: "OpenAI key",
    save: "Save",
    remove: "Remove",
    saved: "Key saved on this device",
    removed: "Key removed",
    invalid: "That key doesn't look right",
    active: "Active",
    rendering: "Recording studio voices…",
    done: "🎙️ Studio voices are ready",
    TTS_NO_PROVIDER:
      "Studio voices aren't available yet. Add an ElevenLabs or OpenAI key in Settings → AI.",
    TTS_KEY_INVALID: "The voice provider rejected the key. Check it in Settings → AI.",
    TTS_RATE_LIMIT: "The voice provider is busy or out of quota. Try again in a moment.",
    TTS_STORAGE_MISSING: "Voice storage isn't set up yet (podcast-audio).",
    failed: "Creating studio voices failed. No credits were used.",
  },
  ar: {
    title: "أصوات الاستوديو (HD) · مفتاحك الخاص",
    hint: "أضف مفتاح API الشخصي من ElevenLabs أو OpenAI لتحصل على أصوات بودكاست عصبية بجودة الاستوديو بلا حدود وبلا أرصدة. يبقى المفتاح على هذا الجهاز ولا يُرسل إلا إلى مزوّد الصوت.",
    elevenlabs: "مفتاح ElevenLabs",
    openai: "مفتاح OpenAI",
    save: "حفظ",
    remove: "إزالة",
    saved: "حُفظ المفتاح على هذا الجهاز",
    removed: "أُزيل المفتاح",
    invalid: "يبدو أن المفتاح غير صحيح",
    active: "مفعّل",
    rendering: "نسجّل أصوات الاستوديو…",
    done: "🎙️ أصوات الاستوديو جاهزة",
    TTS_NO_PROVIDER:
      "أصوات الاستوديو غير متاحة بعد. أضف مفتاح ElevenLabs أو OpenAI في الإعدادات ← AI.",
    TTS_KEY_INVALID: "رفض مزوّد الصوت المفتاح. تحقّق منه في الإعدادات ← AI.",
    TTS_RATE_LIMIT: "مزوّد الصوت مشغول أو انتهت الحصة. حاول بعد لحظة.",
    TTS_STORAGE_MISSING: "تخزين الأصوات غير مُعدّ بعد (podcast-audio).",
    failed: "فشل إنشاء أصوات الاستوديو. لم تُخصم أي أرصدة.",
  },
  ru: {
    title: "Студийные голоса (HD) · свой ключ",
    hint: "Добавьте свой API-ключ ElevenLabs или OpenAI, чтобы получать студийные нейроголоса для подкастов без ограничений и без кредитов. Ключ хранится только на этом устройстве и уходит только провайдеру голоса.",
    elevenlabs: "Ключ ElevenLabs",
    openai: "Ключ OpenAI",
    save: "Сохранить",
    remove: "Удалить",
    saved: "Ключ сохранён на этом устройстве",
    removed: "Ключ удалён",
    invalid: "Ключ выглядит неверным",
    active: "Активен",
    rendering: "Записываем студийные голоса…",
    done: "🎙️ Студийные голоса готовы",
    TTS_NO_PROVIDER:
      "Студийные голоса пока недоступны. Добавьте ключ ElevenLabs или OpenAI в Настройки → AI.",
    TTS_KEY_INVALID: "Провайдер голоса отклонил ключ. Проверьте его в Настройки → AI.",
    TTS_RATE_LIMIT: "Провайдер голоса занят или лимит исчерпан. Попробуйте чуть позже.",
    TTS_STORAGE_MISSING: "Хранилище голосов ещё не настроено (podcast-audio).",
    failed: "Не удалось создать студийные голоса. Кредиты не списаны.",
  },
  es: {
    title: "Voces de estudio (HD) · tu propia clave",
    hint: "Añade tu clave API personal de ElevenLabs u OpenAI para tener voces neuronales de estudio en tus pódcasts sin límite y sin créditos. La clave se queda en este dispositivo y solo va al proveedor de voz.",
    elevenlabs: "Clave de ElevenLabs",
    openai: "Clave de OpenAI",
    save: "Guardar",
    remove: "Quitar",
    saved: "Clave guardada en este dispositivo",
    removed: "Clave eliminada",
    invalid: "Esa clave no parece válida",
    active: "Activa",
    rendering: "Grabando voces de estudio…",
    done: "🎙️ Las voces de estudio están listas",
    TTS_NO_PROVIDER:
      "Las voces de estudio aún no están disponibles. Añade una clave de ElevenLabs u OpenAI en Ajustes → IA.",
    TTS_KEY_INVALID: "El proveedor de voz rechazó la clave. Revísala en Ajustes → IA.",
    TTS_RATE_LIMIT: "El proveedor de voz está ocupado o sin cuota. Inténtalo en un momento.",
    TTS_STORAGE_MISSING: "El almacenamiento de voces aún no está configurado (podcast-audio).",
    failed: "No se pudieron crear las voces de estudio. No se usaron créditos.",
  },
} satisfies Record<Lang, Record<string, string>>;

export type VoiceKeysCopy = (typeof COPY)["he"];

export function voiceKeysCopy(lang: string): VoiceKeysCopy {
  return COPY[(lang in COPY ? lang : "en") as Lang];
}

/** A server error code turned into words the user can act on. */
export function voiceErrorText(lang: string, message: string | undefined): string {
  const c = voiceKeysCopy(lang);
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
