import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
// AI sound effects: a sound made from a description (ElevenLabs sound generation), stored once in
// Cravio's storage and played in the game like the built-in ones. Browser-safe helpers only.

/** A sound made by AI: its id in the game, what was asked, and where the MP3 is. */
export type AiSfx = { id: string; prompt: string; url: string };

export const AI_SFX_COST = 1;
export const MAX_AI_SFX_PROMPT = 200;
export const AI_SFX_BUCKET = "podcast-audio";
export const AI_SFX_DURATIONS = [0, 1, 2, 4, 8] as const; // 0 = the model picks
export type AiSfxDuration = (typeof AI_SFX_DURATIONS)[number];
export const MAX_AI_SFX_IN_GAME = 40;

export function cleanPrompt(text: string): string {
  return text.replace(/\s+/g, " ").trim().slice(0, MAX_AI_SFX_PROMPT);
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(s: string): Uint8Array {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

/** A short, stable hash of the request, so asking again gives the stored sound for free. */
export async function sfxHash(prompt: string, seconds: number): Promise<string> {
  const data = new TextEncoder().encode(`${cleanPrompt(prompt).toLowerCase()}|${seconds}`);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", data));
  return Array.from(digest.slice(0, 6), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Storage file name: the hash and the prompt (so the list can show it), in safe characters. */
export function sfxFileName(hash: string, prompt: string): string {
  return `${hash}~${toBase64Url(new TextEncoder().encode(cleanPrompt(prompt)))}.mp3`;
}

/** The id and prompt back from a stored file name; null for anything else. */
export function readSfxFileName(name: string): { hash: string; prompt: string } | null {
  const m = /^([0-9a-f]{12})~([A-Za-z0-9_-]+)\.mp3$/.exec(name);
  if (!m) return null;
  try {
    const prompt = new TextDecoder("utf-8", { fatal: true }).decode(fromBase64Url(m[2]!));
    return { hash: m[1]!, prompt };
  } catch {
    return null;
  }
}

export const aiSfxId = (hash: string) => `ai_${hash}`;

/** The public folder of one person's AI sounds. */
export function sfxFolderUrl(supabaseUrl: string, userId: string): string {
  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${AI_SFX_BUCKET}/${userId}/sfx/`;
}

/** Only the person's own stored sounds may go into a game, never an outside address. */
export function isOwnSfx(s: AiSfx, supabaseUrl: string, userId: string): boolean {
  if (!/^ai_[0-9a-f]{12}$/.test(s.id)) return false;
  const base = sfxFolderUrl(supabaseUrl, userId);
  if (!s.url.startsWith(base)) return false;
  const parsed = readSfxFileName(s.url.slice(base.length));
  return !!parsed && aiSfxId(parsed.hash) === s.id;
}

/** The ElevenLabs request for one sound. */
export function sfxRequest(text: string, key: string, seconds: number): { url: string; init: RequestInit } {
  return {
    url: "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128",
    init: {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text,
        model_id: "eleven_text_to_sound_v2",
        prompt_influence: 0.45,
        ...(seconds > 0 ? { duration_seconds: Math.min(30, Math.max(0.5, seconds)) } : {}),
      }),
    },
  };
}

/** Error codes the app translates. */
export type AiSfxError = "SFX_NO_PROVIDER" | "SFX_STORAGE_MISSING" | "SFX_KEY_INVALID" | "SFX_RATE_LIMIT" | "SFX_FAILED";

export function sfxErrorCode(status: number): AiSfxError {
  if (status === 401 || status === 403) return "SFX_KEY_INVALID";
  if (status === 429) return "SFX_RATE_LIMIT";
  return "SFX_FAILED";
}

type Lang5 = Lang;
type AiSfxCopy = {
  title: string;
  sub: string;
  placeholder: string;
  length: string;
  auto: string;
  create: string;
  creating: string;
  cost: string;
  free: string;
  mine: string;
  made: string;
  errors: Record<AiSfxError, string>;
};

export const AI_SFX_COPY: Record<Lang5, AiSfxCopy> = localized({
  he: {
    title: "צליל AI לפי תיאור",
    sub: "תארו כל צליל שתרצו – והבינה המלאכותית תיצור אותו.",
    placeholder: "למשל: דלת עץ ישנה חורקת",
    length: "אורך",
    auto: "אוטומטי",
    create: "צור צליל",
    creating: "יוצר צליל…",
    cost: "קרדיט {n} לצליל חדש",
    free: "בחינם (כבר נוצר)",
    mine: "הצלילים שיצרתם",
    made: "הצליל מוכן ונבחר!",
    errors: {
      SFX_NO_PROVIDER: "צלילי AI עוד לא הופעלו בקרביו.",
      SFX_STORAGE_MISSING: "אחסון הצלילים עוד לא מוכן.",
      SFX_KEY_INVALID: "שירות הצלילים סירב לבקשה. נסו שוב מאוחר יותר.",
      SFX_RATE_LIMIT: "יותר מדי בקשות כרגע. נסו שוב בעוד דקה.",
      SFX_FAILED: "יצירת הצליל לא הצליחה. נסו תיאור אחר.",
    },
  },
  en: {
    title: "AI sound from a description",
    sub: "Describe any sound you want – AI will create it.",
    placeholder: "e.g. an old wooden door creaking",
    length: "Length",
    auto: "Auto",
    create: "Create sound",
    creating: "Creating sound…",
    cost: "{n} credit per new sound",
    free: "Free (already made)",
    mine: "Your sounds",
    made: "Your sound is ready and selected!",
    errors: {
      SFX_NO_PROVIDER: "AI sounds aren't switched on in Cravio yet.",
      SFX_STORAGE_MISSING: "Sound storage isn't ready yet.",
      SFX_KEY_INVALID: "The sound service refused the request. Try again later.",
      SFX_RATE_LIMIT: "Too many requests right now. Try again in a minute.",
      SFX_FAILED: "Couldn't create the sound. Try another description.",
    },
  },
  ar: {
    title: "صوت بالذكاء الاصطناعي من وصف",
    sub: "صف أي صوت تريده – وسيصنعه الذكاء الاصطناعي.",
    placeholder: "مثلًا: باب خشبي قديم يصرّ",
    length: "المدة",
    auto: "تلقائي",
    create: "اصنع الصوت",
    creating: "جارٍ صنع الصوت…",
    cost: "{n} رصيد لكل صوت جديد",
    free: "مجانًا (صُنع سابقًا)",
    mine: "أصواتك",
    made: "الصوت جاهز وتم اختياره!",
    errors: {
      SFX_NO_PROVIDER: "أصوات الذكاء الاصطناعي غير مفعّلة في Cravio بعد.",
      SFX_STORAGE_MISSING: "مخزن الأصوات غير جاهز بعد.",
      SFX_KEY_INVALID: "رفضت خدمة الأصوات الطلب. حاول لاحقًا.",
      SFX_RATE_LIMIT: "طلبات كثيرة الآن. حاول بعد دقيقة.",
      SFX_FAILED: "تعذّر صنع الصوت. جرّب وصفًا آخر.",
    },
  },
  ru: {
    title: "ИИ-звук по описанию",
    sub: "Опишите любой звук – ИИ создаст его.",
    placeholder: "например: скрип старой деревянной двери",
    length: "Длина",
    auto: "Авто",
    create: "Создать звук",
    creating: "Создаём звук…",
    cost: "{n} кредит за новый звук",
    free: "Бесплатно (уже создан)",
    mine: "Ваши звуки",
    made: "Звук готов и выбран!",
    errors: {
      SFX_NO_PROVIDER: "ИИ-звуки в Cravio ещё не включены.",
      SFX_STORAGE_MISSING: "Хранилище звуков ещё не готово.",
      SFX_KEY_INVALID: "Сервис звуков отклонил запрос. Попробуйте позже.",
      SFX_RATE_LIMIT: "Слишком много запросов. Попробуйте через минуту.",
      SFX_FAILED: "Не удалось создать звук. Попробуйте другое описание.",
    },
  },
  es: {
    title: "Sonido con IA a partir de una descripción",
    sub: "Describe cualquier sonido – la IA lo creará.",
    placeholder: "p. ej.: una vieja puerta de madera que cruje",
    length: "Duración",
    auto: "Auto",
    create: "Crear sonido",
    creating: "Creando sonido…",
    cost: "{n} crédito por sonido nuevo",
    free: "Gratis (ya creado)",
    mine: "Tus sonidos",
    made: "¡Tu sonido está listo y elegido!",
    errors: {
      SFX_NO_PROVIDER: "Los sonidos con IA aún no están activados en Cravio.",
      SFX_STORAGE_MISSING: "El almacenamiento de sonidos aún no está listo.",
      SFX_KEY_INVALID: "El servicio de sonidos rechazó la solicitud. Inténtalo más tarde.",
      SFX_RATE_LIMIT: "Demasiadas solicitudes ahora. Inténtalo en un minuto.",
      SFX_FAILED: "No se pudo crear el sonido. Prueba otra descripción.",
    },
  },
});

export function aiSfxCopy(lang: string): AiSfxCopy {
  return AI_SFX_COPY[(lang in AI_SFX_COPY ? lang : "en") as Lang5];
}

/** The app's words for a server error, or null when it is not one of ours. */
export function aiSfxErrorText(lang: string, message: string | undefined): string | null {
  const code = /SFX_[A-Z_]+/.exec(message ?? "")?.[0] as AiSfxError | undefined;
  return code && code in aiSfxCopy(lang).errors ? aiSfxCopy(lang).errors[code] : null;
}
