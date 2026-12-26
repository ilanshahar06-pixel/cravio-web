// Weekly Challenges: one theme a week, the same Sunday 00:00 UTC reset as the Arcade's Top 5.
// Pure rules shared by the server (which enforces them) and the banner (which explains them).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

const DAY = 86_400_000;

/** The Sunday (UTC) that started this challenge week, as "YYYY-MM-DD". */
export function weekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.toISOString().slice(0, 10);
}

/** When this week's challenge ends: next Sunday 00:00 UTC. */
export function nextReset(now = new Date()): Date {
  return new Date(Date.parse(`${weekKey(now)}T00:00:00Z`) + 7 * DAY);
}

/** Days, hours, minutes and seconds left, never negative. */
export function countdownParts(ms: number): { d: number; h: number; m: number; s: number } {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

export const CHALLENGE_THEMES = ["neon", "oneButton", "space", "music", "tiny", "retro", "puzzle", "versus"] as const;
export type ChallengeTheme = (typeof CHALLENGE_THEMES)[number];

/** The built-in theme for a week, so there is always a challenge even before one is scheduled. */
export function themeForWeek(key: string): ChallengeTheme {
  const weeks = Math.floor(Date.parse(`${key}T00:00:00Z`) / (7 * DAY));
  return CHALLENGE_THEMES[((weeks % CHALLENGE_THEMES.length) + CHALLENGE_THEMES.length) % CHALLENGE_THEMES.length]!;
}

export type EntryCheck = "ok" | "signIn" | "notOwner" | "notPublished" | "alreadyEntered" | "closed";

/** Only your own published creation, once per challenge, while the challenge runs. */
export function canEnter(a: { userId: string | null; ownerId: string; published: boolean; alreadyEntered: boolean; endsAt: Date; now?: Date }): EntryCheck {
  if (!a.userId) return "signIn";
  if ((a.now ?? new Date()) >= a.endsAt) return "closed";
  if (a.ownerId !== a.userId) return "notOwner";
  if (!a.published) return "notPublished";
  if (a.alreadyEntered) return "alreadyEntered";
  return "ok";
}

export type VoteCheck = "ok" | "signIn" | "self" | "duplicate" | "votingClosed";

/** One vote per entry per person, never for your own entry, only while voting is open. */
export function canVote(a: { voterId: string | null; entryOwnerId: string; alreadyVoted: boolean; votingOpen: boolean }): VoteCheck {
  if (!a.voterId) return "signIn";
  if (!a.votingOpen) return "votingClosed";
  if (a.voterId === a.entryOwnerId) return "self";
  if (a.alreadyVoted) return "duplicate";
  return "ok";
}

export type RankableEntry = { id: string; votes: number; createdAt: string };

/** Most votes first; ties go to the earlier entry. */
export function rankEntries<T extends RankableEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.votes - a.votes || Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.id.localeCompare(b.id));
}

/** The #1 entry wears the Champion Crown, but only once someone has voted for it. */
export function championId(entries: readonly RankableEntry[]): string | null {
  const top = rankEntries(entries)[0];
  return top && top.votes > 0 ? top.id : null;
}

/** Every error the challenge server functions may throw: codes, never database text. */
export const CHALLENGE_ERRORS = ["signIn", "notOwner", "notPublished", "alreadyEntered", "closed", "self", "duplicate", "votingClosed", "notReady", "notFound", "failed"] as const;
export type ChallengeError = (typeof CHALLENGE_ERRORS)[number];

/** Any thrown message to a challenge error code ("failed" for anything unknown). */
export function challengeErrorCode(message: string | null | undefined): ChallengeError {
  const m = (message ?? "").trim();
  if (m === "CHALLENGES_NOT_READY") return "notReady";
  return (CHALLENGE_ERRORS as readonly string[]).includes(m) ? (m as ChallengeError) : "failed";
}

/** A database error to a code: a missing table means "not active yet", duplicates and self-votes by name. */
export function challengeDbError(e: { message?: string; code?: string } | null | undefined, fallback: ChallengeError = "failed"): ChallengeError {
  const m = e?.message ?? "";
  if (e?.code === "42P01" || e?.code === "PGRST205" || /does not exist|schema cache|relation/i.test(m)) return "notReady";
  if (/duplicate|unique/i.test(m)) return fallback === "failed" ? "duplicate" : fallback;
  if (/own entry/i.test(m)) return "self";
  if (/has ended/i.test(m)) return "closed";
  if (/published creation/i.test(m)) return "notPublished";
  return "failed";
}

export type ChallengeCopy = {
  label: string;
  endsIn: string;
  entries: string;
  submit: string;
  pick: string;
  pickEmpty: string;
  submitted: string;
  vote: string;
  voted: string;
  votingClosed: string;
  champion: string;
  empty: string;
  emptyCta: string;
  signIn: string;
  notReady: string;
  errors: Record<Exclude<EntryCheck | VoteCheck, "ok">, string>;
  notFound: string;
  failed: string;
  loading: string;
  themes: Record<ChallengeTheme, { title: string; brief: string }>;
};

export const CHALLENGE_COPY: Record<Lang, ChallengeCopy> = localized({
  he: {
    label: "אתגר השבוע",
    endsIn: "מסתיים בעוד",
    entries: "השתתפויות",
    submit: "הגש את היצירה שלי",
    pick: "בחרו יצירה שפורסמה",
    pickEmpty: "עוד אין לכם יצירות שפורסמו. פרסמו יצירה ואז הגישו אותה.",
    submitted: "היצירה הוגשה לאתגר 🎉",
    vote: "הצבעה",
    voted: "הצבעתם",
    votingClosed: "ההצבעה סגורה",
    champion: "אלוף השבוע",
    empty: "עוד אין השתתפויות השבוע. היו הראשונים!",
    emptyCta: "בנו משהו לאתגר",
    signIn: "התחברו כדי להשתתף ולהצביע",
    notReady: "האתגרים נפתחים ממש בקרוב.",
    notFound: "היצירה כבר לא באתגר.",
    failed: "משהו השתבש. נסו שוב בעוד רגע.",
    loading: "טוענים את האתגר…",
    errors: { signIn: "צריך להתחבר קודם", notOwner: "אפשר להגיש רק יצירה שלכם", notPublished: "קודם פרסמו את היצירה", alreadyEntered: "היצירה הזו כבר באתגר", closed: "האתגר הסתיים", self: "אי אפשר להצביע ליצירה שלכם", duplicate: "כבר הצבעתם ליצירה הזו", votingClosed: "ההצבעה סגורה כרגע" },
    themes: {
      neon: { title: "לילה של ניאון", brief: "משחק או אפליקציה שזוהרים בחושך." },
      oneButton: { title: "כפתור אחד", brief: "משחק שמשחקים בכפתור אחד בלבד." },
      space: { title: "בחלל", brief: "כל דבר שמתרחש בין הכוכבים." },
      music: { title: "קצב", brief: "יצירה שזזה עם מוזיקה." },
      tiny: { title: "קטן וחכם", brief: "כלי שימושי במסך אחד." },
      retro: { title: "רטרו", brief: "פיקסלים, צלילי 8-ביט ונוסטלגיה." },
      puzzle: { title: "חידה", brief: "משהו שגורם לחשוב." },
      versus: { title: "ראש בראש", brief: "שני שחקנים על אותו מסך." },
    },
  },
  en: {
    label: "Weekly Challenge",
    endsIn: "Ends in",
    entries: "entries",
    submit: "Submit my creation",
    pick: "Pick a published creation",
    pickEmpty: "You don't have a published creation yet. Publish one, then submit it.",
    submitted: "Your creation is in the challenge 🎉",
    vote: "Vote",
    voted: "Voted",
    votingClosed: "Voting closed",
    champion: "Champion",
    empty: "No entries yet this week. Be the first!",
    emptyCta: "Build something for it",
    signIn: "Sign in to enter and vote",
    notReady: "Challenges open very soon.",
    notFound: "That entry is no longer in the challenge.",
    failed: "Something went wrong. Please try again in a moment.",
    loading: "Loading the challenge…",
    errors: { signIn: "Please sign in first", notOwner: "You can only submit your own creation", notPublished: "Publish the creation first", alreadyEntered: "That creation is already in", closed: "This challenge has ended", self: "You can't vote for your own entry", duplicate: "You already voted for this one", votingClosed: "Voting is closed right now" },
    themes: {
      neon: { title: "Neon Night", brief: "A game or app that glows in the dark." },
      oneButton: { title: "One Button", brief: "A game you play with a single button." },
      space: { title: "Out in Space", brief: "Anything that happens among the stars." },
      music: { title: "Rhythm", brief: "A creation that moves with music." },
      tiny: { title: "Tiny & Smart", brief: "A useful tool on one screen." },
      retro: { title: "Retro", brief: "Pixels, 8-bit sounds and nostalgia." },
      puzzle: { title: "Brain Teaser", brief: "Something that makes you think." },
      versus: { title: "Head to Head", brief: "Two players on one screen." },
    },
  },
  ar: {
    label: "تحدي الأسبوع",
    endsIn: "ينتهي خلال",
    entries: "مشاركات",
    submit: "أرسل إبداعي",
    pick: "اختر إبداعًا منشورًا",
    pickEmpty: "ليس لديك إبداع منشور بعد. انشر واحدًا ثم أرسله.",
    submitted: "إبداعك في التحدي الآن 🎉",
    vote: "صوّت",
    voted: "صوّتّ",
    votingClosed: "التصويت مغلق",
    champion: "البطل",
    empty: "لا مشاركات بعد هذا الأسبوع. كن الأول!",
    emptyCta: "ابنِ شيئًا للتحدي",
    signIn: "سجّل الدخول للمشاركة والتصويت",
    notReady: "التحديات تُفتح قريبًا جدًا.",
    notFound: "هذه المشاركة لم تعد في التحدي.",
    failed: "حدث خطأ ما. حاول مجددًا بعد قليل.",
    loading: "جارٍ تحميل التحدي…",
    errors: { signIn: "سجّل الدخول أولًا", notOwner: "يمكنك إرسال إبداعك فقط", notPublished: "انشر الإبداع أولًا", alreadyEntered: "هذا الإبداع مشارك بالفعل", closed: "انتهى هذا التحدي", self: "لا يمكنك التصويت لمشاركتك", duplicate: "صوّتّ لهذه المشاركة من قبل", votingClosed: "التصويت مغلق الآن" },
    themes: {
      neon: { title: "ليلة النيون", brief: "لعبة أو تطبيق يتوهج في الظلام." },
      oneButton: { title: "زر واحد", brief: "لعبة تُلعب بزر واحد فقط." },
      space: { title: "في الفضاء", brief: "أي شيء يحدث بين النجوم." },
      music: { title: "إيقاع", brief: "إبداع يتحرك مع الموسيقى." },
      tiny: { title: "صغير وذكي", brief: "أداة مفيدة في شاشة واحدة." },
      retro: { title: "ريترو", brief: "بكسلات وأصوات 8-بت وحنين." },
      puzzle: { title: "لغز", brief: "شيء يجعلك تفكر." },
      versus: { title: "وجهًا لوجه", brief: "لاعبان على شاشة واحدة." },
    },
  },
  ru: {
    label: "Челлендж недели",
    endsIn: "До конца",
    entries: "работ",
    submit: "Отправить моё творение",
    pick: "Выберите опубликованное творение",
    pickEmpty: "У вас пока нет опубликованных творений. Опубликуйте одно и отправьте.",
    submitted: "Ваше творение участвует 🎉",
    vote: "Голосовать",
    voted: "Голос отдан",
    votingClosed: "Голосование закрыто",
    champion: "Чемпион",
    empty: "На этой неделе работ пока нет. Будьте первым!",
    emptyCta: "Создать что-то для челленджа",
    signIn: "Войдите, чтобы участвовать и голосовать",
    notReady: "Челленджи скоро откроются.",
    notFound: "Эта работа больше не участвует.",
    failed: "Что-то пошло не так. Попробуйте чуть позже.",
    loading: "Загружаем челлендж…",
    errors: { signIn: "Сначала войдите", notOwner: "Можно отправить только своё творение", notPublished: "Сначала опубликуйте творение", alreadyEntered: "Это творение уже участвует", closed: "Челлендж завершён", self: "Нельзя голосовать за свою работу", duplicate: "Вы уже голосовали за эту работу", votingClosed: "Голосование сейчас закрыто" },
    themes: {
      neon: { title: "Неоновая ночь", brief: "Игра или приложение, которое светится в темноте." },
      oneButton: { title: "Одна кнопка", brief: "Игра, в которую играют одной кнопкой." },
      space: { title: "В космосе", brief: "Всё, что происходит среди звёзд." },
      music: { title: "Ритм", brief: "Творение, которое движется под музыку." },
      tiny: { title: "Маленькое и умное", brief: "Полезный инструмент на одном экране." },
      retro: { title: "Ретро", brief: "Пиксели, 8-битные звуки и ностальгия." },
      puzzle: { title: "Головоломка", brief: "То, что заставляет думать." },
      versus: { title: "Один на один", brief: "Два игрока на одном экране." },
    },
  },
  es: {
    label: "Reto semanal",
    endsIn: "Termina en",
    entries: "participaciones",
    submit: "Enviar mi creación",
    pick: "Elige una creación publicada",
    pickEmpty: "Aún no tienes creaciones publicadas. Publica una y luego envíala.",
    submitted: "Tu creación ya participa 🎉",
    vote: "Votar",
    voted: "Votado",
    votingClosed: "Votación cerrada",
    champion: "Campeón",
    empty: "Aún no hay participaciones esta semana. ¡Sé el primero!",
    emptyCta: "Crea algo para el reto",
    signIn: "Inicia sesión para participar y votar",
    notReady: "Los retos abren muy pronto.",
    notFound: "Esa participación ya no está en el reto.",
    failed: "Algo salió mal. Inténtalo de nuevo en un momento.",
    loading: "Cargando el reto…",
    errors: { signIn: "Inicia sesión primero", notOwner: "Solo puedes enviar tu propia creación", notPublished: "Publica la creación primero", alreadyEntered: "Esa creación ya participa", closed: "Este reto terminó", self: "No puedes votar por tu propia participación", duplicate: "Ya votaste por esta", votingClosed: "La votación está cerrada ahora" },
    themes: {
      neon: { title: "Noche de neón", brief: "Un juego o app que brilla en la oscuridad." },
      oneButton: { title: "Un solo botón", brief: "Un juego que se juega con un único botón." },
      space: { title: "En el espacio", brief: "Cualquier cosa que pase entre las estrellas." },
      music: { title: "Ritmo", brief: "Una creación que se mueve con la música." },
      tiny: { title: "Pequeño e inteligente", brief: "Una herramienta útil en una sola pantalla." },
      retro: { title: "Retro", brief: "Píxeles, sonidos de 8 bits y nostalgia." },
      puzzle: { title: "Rompecabezas", brief: "Algo que te haga pensar." },
      versus: { title: "Cara a cara", brief: "Dos jugadores en la misma pantalla." },
    },
  },
});

/** The sentence for a challenge error code. */
export function challengeErrorText(code: ChallengeError, c: ChallengeCopy): string {
  if (code === "notReady") return c.notReady;
  if (code === "notFound") return c.notFound;
  if (code === "failed") return c.failed;
  return c.errors[code];
}
