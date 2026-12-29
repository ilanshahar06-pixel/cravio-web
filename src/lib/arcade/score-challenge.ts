// "Challenge a friend": a short link with a score to beat. Codes, results, margins, expiry and the
// play link, shared by the server, the pages and the tests.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** No 0/O, 1/I/L: easy to read aloud and type. */
export const CHALLENGE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const CHALLENGE_CODE_LENGTH = 8;
export const CHALLENGE_TTL_DAYS = 7;
export const CHALLENGE_SCORE_MAX = 1_000_000_000;
const CODE_RE = new RegExp(`^[${CHALLENGE_ALPHABET}]{${CHALLENGE_CODE_LENGTH}}$`);

type RandomBytes = (n: number) => Uint8Array;
const cryptoBytes: RandomBytes = (n) => {
  const b = new Uint8Array(n);
  globalThis.crypto.getRandomValues(b);
  return b;
};

/** A random code (uniform: bytes that would bias the alphabet are skipped). */
export function generateChallengeCode(random: RandomBytes = cryptoBytes): string {
  const n = CHALLENGE_ALPHABET.length;
  const limit = 256 - (256 % n);
  let out = "";
  for (let guard = 0; out.length < CHALLENGE_CODE_LENGTH && guard < 64; guard++) {
    for (const b of random(16)) {
      if (b >= limit) continue;
      out += CHALLENGE_ALPHABET[b % n];
      if (out.length === CHALLENGE_CODE_LENGTH) break;
    }
  }
  if (out.length !== CHALLENGE_CODE_LENGTH) throw new Error("random");
  return out;
}

/** The code from a link or typed text (any case, spaces and dashes ignored), or null. */
export function normalizeChallengeCode(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(s) ? s : null;
}

export const isChallengeCode = (v: unknown): v is string => typeof v === "string" && CODE_RE.test(v);

export function cleanChallengeScore(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(CHALLENGE_SCORE_MAX, Math.floor(v)) : null;
}

export function challengeExpiry(now = new Date(), days = CHALLENGE_TTL_DAYS): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}

export function isChallengeExpired(expiresAt: string | null | undefined, now = new Date()): boolean {
  const t = expiresAt ? Date.parse(expiresAt) : NaN;
  return !Number.isFinite(t) || t <= now.getTime();
}

export type ChallengeResult = "win" | "tie" | "loss";

/** The challenger's score against the score to beat: who won, and by how many points. */
export function compareChallenge(score: number, target: number): { result: ChallengeResult; margin: number } {
  const margin = Math.abs(score - target);
  return { result: score > target ? "win" : score === target ? "tie" : "loss", margin };
}

/** Which game a challenge is for. */
export type ChallengeGame = { kind: "arcade"; id: string } | { kind: "published"; slug: string };

export const FLAGSHIP_GAME_ID = "neon-cyber-strike";

/** Where to play the challenge (the code rides along, so the result is recorded). */
export function challengePlayHref(game: { kind: "arcade"; id: string } | { kind: "published"; slug: string | null }, code: string): string | null {
  const c = encodeURIComponent(code);
  if (game.kind === "arcade") return game.id === FLAGSHIP_GAME_ID ? `/arcade/flagship?challenge=${c}` : `/arcade?play=${encodeURIComponent(game.id)}&challenge=${c}`;
  return game.slug ? `/p/${encodeURIComponent(game.slug)}?challenge=${c}` : null;
}

export const challengePath = (code: string) => `/c/${code}`;

const nf = (n: number) => n.toLocaleString("en-US");

/** "Won by 120", "Tie!", "Lost by 35" in the reader's language. */
export function marginText(c: ChallengeCopy, r: { result: ChallengeResult; margin: number }): string {
  if (r.result === "tie") return c.tie;
  return (r.result === "win" ? c.wonBy : c.lostBy).replace("{n}", nf(r.margin));
}

export type ChallengeCopy = {
  button: string;
  creating: string;
  shareText: string;
  copied: string;
  signIn: string;
  failed: string;
  comingSoon: string;
  title: string;
  challenges: string;
  toBeat: string;
  play: string;
  expires: string;
  expired: string;
  notFound: string;
  attempts: string;
  noAttempts: string;
  wonBy: string;
  lostBy: string;
  tie: string;
  youWon: string;
  youLost: string;
  youTied: string;
  signInToRecord: string;
  ownChallenge: string;
  leader: string;
  unknownGame: string;
  back: string;
};

export const CHALLENGE_COPY: Record<Lang, ChallengeCopy> = localized<ChallengeCopy>({
  en: {
    button: "Challenge a friend",
    creating: "Creating link…",
    shareText: "I scored {score} in {game}. Can you beat me?",
    copied: "Challenge link copied",
    signIn: "Sign in to challenge a friend",
    failed: "Couldn't create the challenge. Please try again.",
    comingSoon: "Challenges are coming soon.",
    title: "Score challenge",
    challenges: "{name} challenges you!",
    toBeat: "Score to beat",
    play: "Play now",
    expires: "Ends {date}",
    expired: "This challenge has ended.",
    notFound: "This challenge doesn't exist.",
    attempts: "Results",
    noAttempts: "No one has tried yet. Be the first!",
    wonBy: "Won by {n}",
    lostBy: "Lost by {n}",
    tie: "Tie!",
    youWon: "You won by {n} points!",
    youLost: "{n} points short. Try again!",
    youTied: "A tie! Exactly the same score.",
    signInToRecord: "Sign in to put your score on the challenge.",
    ownChallenge: "This is your challenge. Share the link with a friend!",
    leader: "Leading",
    unknownGame: "A Cravio game",
    back: "Back to the Arcade",
  },
  he: {
    button: "אתגר חבר",
    creating: "יוצרים לינק…",
    shareText: "השגתי {score} ב-{game}. תצליחו לנצח אותי?",
    copied: "לינק האתגר הועתק",
    signIn: "התחברו כדי לאתגר חבר",
    failed: "לא הצלחנו ליצור את האתגר. נסו שוב.",
    comingSoon: "האתגרים יגיעו בקרוב.",
    title: "אתגר ניקוד",
    challenges: "{name} מאתגר/ת אותך!",
    toBeat: "הניקוד לשבור",
    play: "שחקו עכשיו",
    expires: "מסתיים {date}",
    expired: "האתגר הזה הסתיים.",
    notFound: "האתגר הזה לא קיים.",
    attempts: "תוצאות",
    noAttempts: "עוד אף אחד לא ניסה. היו הראשונים!",
    wonBy: "ניצחון ב-{n}",
    lostBy: "הפסד ב-{n}",
    tie: "תיקו!",
    youWon: "ניצחתם ב-{n} נקודות!",
    youLost: "חסרות {n} נקודות. נסו שוב!",
    youTied: "תיקו! בדיוק אותו ניקוד.",
    signInToRecord: "התחברו כדי לרשום את הניקוד שלכם באתגר.",
    ownChallenge: "זה האתגר שלכם. שלחו את הלינק לחבר!",
    leader: "מוביל/ה",
    unknownGame: "משחק של Cravio",
    back: "חזרה לארקייד",
  },
  ar: {
    button: "تحدَّ صديقًا",
    creating: "جارٍ إنشاء الرابط…",
    shareText: "حققتُ {score} في {game}. هل تستطيع التفوق عليّ؟",
    copied: "تم نسخ رابط التحدي",
    signIn: "سجّل الدخول لتتحدى صديقًا",
    failed: "تعذّر إنشاء التحدي. حاول مجددًا.",
    comingSoon: "التحديات قادمة قريبًا.",
    title: "تحدي النتيجة",
    challenges: "{name} يتحداك!",
    toBeat: "النتيجة المطلوب تجاوزها",
    play: "العب الآن",
    expires: "ينتهي {date}",
    expired: "انتهى هذا التحدي.",
    notFound: "هذا التحدي غير موجود.",
    attempts: "النتائج",
    noAttempts: "لم يحاول أحد بعد. كن الأول!",
    wonBy: "فوز بفارق {n}",
    lostBy: "خسارة بفارق {n}",
    tie: "تعادل!",
    youWon: "فزت بفارق {n} نقطة!",
    youLost: "ينقصك {n} نقطة. حاول مجددًا!",
    youTied: "تعادل! النتيجة نفسها تمامًا.",
    signInToRecord: "سجّل الدخول لتسجيل نتيجتك في التحدي.",
    ownChallenge: "هذا تحديك. أرسل الرابط إلى صديق!",
    leader: "في الصدارة",
    unknownGame: "لعبة من Cravio",
    back: "العودة إلى الأركيد",
  },
  ru: {
    button: "Вызвать друга",
    creating: "Создаём ссылку…",
    shareText: "Я набрал(а) {score} в {game}. Сможешь побить?",
    copied: "Ссылка на вызов скопирована",
    signIn: "Войдите, чтобы вызвать друга",
    failed: "Не удалось создать вызов. Попробуйте ещё раз.",
    comingSoon: "Вызовы скоро появятся.",
    title: "Вызов на счёт",
    challenges: "{name} бросает вам вызов!",
    toBeat: "Счёт, который нужно побить",
    play: "Играть",
    expires: "До {date}",
    expired: "Этот вызов завершён.",
    notFound: "Такого вызова нет.",
    attempts: "Результаты",
    noAttempts: "Пока никто не пробовал. Будьте первым!",
    wonBy: "Победа на {n}",
    lostBy: "Проигрыш на {n}",
    tie: "Ничья!",
    youWon: "Вы победили с отрывом {n} очков!",
    youLost: "Не хватило {n} очков. Попробуйте ещё!",
    youTied: "Ничья! Ровно тот же счёт.",
    signInToRecord: "Войдите, чтобы записать свой результат в вызов.",
    ownChallenge: "Это ваш вызов. Отправьте ссылку другу!",
    leader: "Лидер",
    unknownGame: "Игра Cravio",
    back: "Назад в аркаду",
  },
  es: {
    button: "Reta a un amigo",
    creating: "Creando enlace…",
    shareText: "Hice {score} en {game}. ¿Puedes superarme?",
    copied: "Enlace del reto copiado",
    signIn: "Inicia sesión para retar a un amigo",
    failed: "No se pudo crear el reto. Inténtalo de nuevo.",
    comingSoon: "Los retos llegarán pronto.",
    title: "Reto de puntuación",
    challenges: "¡{name} te reta!",
    toBeat: "Puntuación a superar",
    play: "Jugar ahora",
    expires: "Termina el {date}",
    expired: "Este reto ha terminado.",
    notFound: "Este reto no existe.",
    attempts: "Resultados",
    noAttempts: "Nadie lo ha intentado aún. ¡Sé el primero!",
    wonBy: "Ganó por {n}",
    lostBy: "Perdió por {n}",
    tie: "¡Empate!",
    youWon: "¡Ganaste por {n} puntos!",
    youLost: "Te faltaron {n} puntos. ¡Inténtalo otra vez!",
    youTied: "¡Empate! Exactamente la misma puntuación.",
    signInToRecord: "Inicia sesión para registrar tu puntuación en el reto.",
    ownChallenge: "Este es tu reto. ¡Envía el enlace a un amigo!",
    leader: "En cabeza",
    unknownGame: "Un juego de Cravio",
    back: "Volver al Arcade",
  },
});
