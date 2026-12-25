// "Invite a friend, you both get a gift": codes, rewards, the invite link and its storage.
// Pure rules here (tested); the database work is in referral.functions.ts.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const REFERRAL_FRIEND_CREDITS = 10;
export const REFERRAL_WEEK_DAYS = 7;
/** Every 5th friend brings a whole month of Pro instead of a week. */
export const REFERRAL_MILESTONE = 5;
export const REFERRAL_MILESTONE_DAYS = 30;
/** An inviter already on a paid plan gets credits instead: 5 a day for the reward's days. */
export const REFERRAL_DAILY_CREDITS = 5;
/** Only accounts this new can be counted as invited. */
export const REFERRAL_NEW_ACCOUNT_DAYS = 7;
/** At most this many rewarded friends per inviter per day (stops sign-up farms). */
export const REFERRAL_DAILY_CAP = 20;
export const REFERRAL_SITE = "https://cravio-web.lovable.app";
export const REFERRAL_STORAGE_KEY = "cravio_ref";

// No 0/O, 1/I/L: easy to read aloud and type.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6,10}$/;

/** A new 8-character code from a source of random numbers in [0, 1). */
export function makeReferralCode(rand: () => number = Math.random, length = 8): string {
  let s = "";
  for (let i = 0; i < length; i++) s += ALPHABET[Math.min(ALPHABET.length - 1, Math.floor(rand() * ALPHABET.length))];
  return s;
}

/** A code as typed or pasted (any case, stray spaces), or null if it can't be one. */
export function normalizeReferralCode(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const c = v.trim().toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(c) ? c : null;
}

/** Pro days the inviter gets for the friend that brings their count to `countAfter`. */
export function rewardDaysFor(countAfter: number): number {
  return countAfter > 0 && countAfter % REFERRAL_MILESTONE === 0 ? REFERRAL_MILESTONE_DAYS : REFERRAL_WEEK_DAYS;
}

export type InviterReward = { kind: "pro"; plan: string; until: string; days: number } | { kind: "credits"; credits: number; days: number };

/**
 * How the inviter is rewarded. Free (or on a time-limited gift of Pro): Pro until `days` past the later
 * of now and the current end. On a paid plan without an end date: 5 credits a day instead.
 */
export function inviterReward(
  account: { isPro: boolean; plan: string; proUntil: string | null },
  days: number,
  now = new Date(),
): InviterReward {
  const giftEnd = account.isPro && account.proUntil ? new Date(account.proUntil).getTime() : NaN;
  if (account.isPro && !Number.isFinite(giftEnd)) return { kind: "credits", credits: days * REFERRAL_DAILY_CREDITS, days };
  const from = Number.isFinite(giftEnd) ? Math.max(giftEnd, now.getTime()) : now.getTime();
  return { kind: "pro", plan: account.isPro ? account.plan : "creator", until: new Date(from + days * 86_400_000).toISOString(), days };
}

/** Friends still needed for the next month of Pro, and progress towards it (0..1). */
export function milestoneProgress(count: number): { toNext: number; pct: number } {
  const into = ((count % REFERRAL_MILESTONE) + REFERRAL_MILESTONE) % REFERRAL_MILESTONE;
  return { toNext: REFERRAL_MILESTONE - into, pct: into / REFERRAL_MILESTONE };
}

export const referralLink = (code: string, site = REFERRAL_SITE) => `${site.replace(/\/$/, "")}/join?ref=${encodeURIComponent(code)}`;

/** The code from a page address's query (?ref=CODE), if any. */
export function refFromSearch(search: string | Record<string, unknown>): string | null {
  const v = typeof search === "string" ? new URLSearchParams(search).get("ref") : search.ref;
  return normalizeReferralCode(v);
}

type Store = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
const local = (): Store | null => {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
};

/** Keeps the code until sign-up (30 days): in storage and a cookie, so either one survives. */
export function saveReferral(code: string, store: Store | null = local(), now = Date.now()) {
  const c = normalizeReferralCode(code);
  if (!c) return;
  try {
    store?.setItem(REFERRAL_STORAGE_KEY, JSON.stringify({ code: c, at: now }));
  } catch {
    /* private mode */
  }
  if (typeof document !== "undefined") document.cookie = `${REFERRAL_STORAGE_KEY}=${c}; Max-Age=${30 * 86400}; Path=/; SameSite=Lax`;
}

export function loadReferral(store: Store | null = local(), now = Date.now(), cookie = typeof document === "undefined" ? "" : document.cookie): string | null {
  try {
    const raw = store?.getItem(REFERRAL_STORAGE_KEY);
    if (raw) {
      const v = JSON.parse(raw) as { code?: string; at?: number };
      if (v.at && now - v.at < 30 * 86_400_000) return normalizeReferralCode(v.code);
    }
  } catch {
    /* fall through to the cookie */
  }
  const m = new RegExp(`(?:^|;\\s*)${REFERRAL_STORAGE_KEY}=([^;]+)`).exec(cookie);
  return m ? normalizeReferralCode(decodeURIComponent(m[1]!)) : null;
}

export function clearReferral(store: Store | null = local()) {
  try {
    store?.removeItem(REFERRAL_STORAGE_KEY);
  } catch {
    /* ignore */
  }
  if (typeof document !== "undefined") document.cookie = `${REFERRAL_STORAGE_KEY}=; Max-Age=0; Path=/`;
}

export type ReferralCopy = {
  button: string;
  title: string;
  subtitle: string;
  youGet: string;
  friendGets: string;
  copyLink: string;
  copied: string;
  copyCode: string;
  codeCopied: string;
  share: string;
  shareText: string;
  scan: string;
  joined: string;
  proDays: string;
  credits: string;
  toMonth: string;
  milestone: string;
  invitedBy: string;
  invitedGeneric: string;
  welcome: string;
  friendJoined: string;
  friendJoinedCredits: string;
  notReady: string;
  error: string;
  rules: string;
};

export const REFERRAL_COPY: Record<Lang, ReferralCopy> = localized({
  he: {
    button: "הזמן חברים וקבל Pro 🎁",
    title: "הזמן חבר – שניכם מקבלים מתנה!",
    subtitle: "חבר שנרשם דרכך ויוצר את הפרויקט הראשון שלו מזכה אותך בשבוע Pro.",
    youGet: "אתה מקבל: שבוע Pro על כל חבר",
    friendGets: "החבר מקבל: 10 קרדיטים + תיבת הפתעה עם פרס מובטח",
    copyLink: "העתק קישור",
    copied: "הקישור הועתק!",
    copyCode: "העתק קוד בלבד",
    codeCopied: "הקוד הועתק!",
    share: "שיתוף",
    shareText: "יצרתי משחק ב-30 שניות עם Cravio AI ⚡ קבל 10 קרדיטים במתנה דרך הקישור שלי ובוא נשחק יחד: {link}",
    scan: "סרקו כדי להצטרף",
    joined: "חברים הצטרפו",
    proDays: "ימי Pro שהרווחת",
    credits: "קרדיטים שהרווחת",
    toMonth: "עוד {n} חברים ומקבלים חודש Pro שלם!",
    milestone: "החבר הבא מזכה בחודש Pro שלם! 🏆",
    invitedBy: "הוזמנת ע״י {name} – 10 קרדיטים בונוס מחכים לך בהרשמה!",
    invitedGeneric: "הוזמנת ע״י חבר – 10 קרדיטים בונוס מחכים לך בהרשמה!",
    welcome: "קיבלת 10 קרדיטים מתנה ותיבת הפתעה עם פרס מובטח 🎁",
    friendJoined: "חבר חדש הצטרף דרכך! זכית ב{n} ימי Pro במתנה 🎉",
    friendJoinedCredits: "חבר חדש הצטרף דרכך! זכית ב-{n} קרדיטים במתנה 🎉",
    notReady: "תוכנית ההזמנות תפעל אחרי עדכון מסד הנתונים.",
    error: "משהו השתבש. נסו שוב.",
    rules: "הפרס ניתן כשהחבר נרשם (חשבון חדש) ויוצר פרויקט ראשון. אי אפשר להזמין את עצמך או להירשם שוב מאותו מכשיר.",
  },
  en: {
    button: "Invite friends, get Pro 🎁",
    title: "Invite a friend – you both get a gift!",
    subtitle: "A friend who signs up through you and makes a first project earns you a week of Pro.",
    youGet: "You get: a week of Pro per friend",
    friendGets: "Your friend gets: 10 credits + a Mystery Box with a guaranteed prize",
    copyLink: "Copy link",
    copied: "Link copied!",
    copyCode: "Copy code only",
    codeCopied: "Code copied!",
    share: "Share",
    shareText: "I made a game in 30 seconds with Cravio AI ⚡ Get 10 free credits with my link and let's play together: {link}",
    scan: "Scan to join",
    joined: "Friends joined",
    proDays: "Pro days earned",
    credits: "Credits earned",
    toMonth: "{n} more friends for a full month of Pro!",
    milestone: "Your next friend brings a full month of Pro! 🏆",
    invitedBy: "Invited by {name} – 10 bonus credits are waiting when you sign up!",
    invitedGeneric: "Invited by a friend – 10 bonus credits are waiting when you sign up!",
    welcome: "You got 10 free credits and a Mystery Box with a guaranteed prize 🎁",
    friendJoined: "A new friend joined through you! You won {n} days of Pro 🎉",
    friendJoinedCredits: "A new friend joined through you! You won {n} credits 🎉",
    notReady: "Invites work after the database update.",
    error: "Something went wrong. Try again.",
    rules: "The reward comes when your friend signs up (a new account) and makes a first project. No self-invites or repeat sign-ups from one device.",
  },
  ar: {
    button: "ادعُ أصدقاءك واحصل على Pro 🎁",
    title: "ادعُ صديقًا – كلاكما يحصل على هدية!",
    subtitle: "صديق يسجّل عبرك وينشئ مشروعه الأول يمنحك أسبوع Pro.",
    youGet: "تحصل على: أسبوع Pro لكل صديق",
    friendGets: "يحصل صديقك على: 10 أرصدة + صندوق مفاجآت بجائزة مضمونة",
    copyLink: "نسخ الرابط",
    copied: "تم نسخ الرابط!",
    copyCode: "نسخ الرمز فقط",
    codeCopied: "تم نسخ الرمز!",
    share: "مشاركة",
    shareText: "صنعت لعبة في 30 ثانية مع Cravio AI ⚡ احصل على 10 أرصدة مجانًا عبر رابطي ولنلعب معًا: {link}",
    scan: "امسح للانضمام",
    joined: "أصدقاء انضموا",
    proDays: "أيام Pro مكتسبة",
    credits: "أرصدة مكتسبة",
    toMonth: "{n} أصدقاء آخرين لشهر Pro كامل!",
    milestone: "صديقك التالي يمنحك شهر Pro كاملًا! 🏆",
    invitedBy: "دعاك {name} – 10 أرصدة إضافية بانتظارك عند التسجيل!",
    invitedGeneric: "دعاك صديق – 10 أرصدة إضافية بانتظارك عند التسجيل!",
    welcome: "حصلت على 10 أرصدة مجانية وصندوق مفاجآت بجائزة مضمونة 🎁",
    friendJoined: "انضم صديق جديد عبرك! ربحت {n} يوم Pro 🎉",
    friendJoinedCredits: "انضم صديق جديد عبرك! ربحت {n} رصيدًا 🎉",
    notReady: "تعمل الدعوات بعد تحديث قاعدة البيانات.",
    error: "حدث خطأ. حاول مجددًا.",
    rules: "تُمنح المكافأة عندما يسجّل صديقك (حساب جديد) وينشئ مشروعًا أول. لا دعوة ذاتية ولا تسجيل متكرر من الجهاز نفسه.",
  },
  ru: {
    button: "Пригласи друзей — получи Pro 🎁",
    title: "Пригласи друга — подарок обоим!",
    subtitle: "Друг, который зарегистрируется по вашей ссылке и создаст первый проект, принесёт вам неделю Pro.",
    youGet: "Вы получаете: неделю Pro за каждого друга",
    friendGets: "Друг получает: 10 кредитов + Mystery Box с гарантированным призом",
    copyLink: "Копировать ссылку",
    copied: "Ссылка скопирована!",
    copyCode: "Копировать только код",
    codeCopied: "Код скопирован!",
    share: "Поделиться",
    shareText: "Я сделал игру за 30 секунд с Cravio AI ⚡ Получи 10 кредитов в подарок по моей ссылке и давай играть вместе: {link}",
    scan: "Сканируйте, чтобы присоединиться",
    joined: "Друзей присоединилось",
    proDays: "Дней Pro заработано",
    credits: "Кредитов заработано",
    toMonth: "Ещё {n} друзей — и целый месяц Pro!",
    milestone: "Следующий друг принесёт целый месяц Pro! 🏆",
    invitedBy: "Вас пригласил(а) {name} — 10 бонусных кредитов ждут вас при регистрации!",
    invitedGeneric: "Вас пригласил друг — 10 бонусных кредитов ждут вас при регистрации!",
    welcome: "Вы получили 10 кредитов и Mystery Box с гарантированным призом 🎁",
    friendJoined: "По вашей ссылке присоединился друг! Вы выиграли дней Pro: {n} 🎉",
    friendJoinedCredits: "По вашей ссылке присоединился друг! Вы выиграли кредитов: {n} 🎉",
    notReady: "Приглашения заработают после обновления базы данных.",
    error: "Что-то пошло не так. Попробуйте ещё раз.",
    rules: "Награда — когда друг регистрируется (новый аккаунт) и создаёт первый проект. Нельзя пригласить себя или регистрироваться повторно с одного устройства.",
  },
  es: {
    button: "Invita amigos y gana Pro 🎁",
    title: "Invita a un amigo: ¡regalo para los dos!",
    subtitle: "Un amigo que se registra con tu enlace y crea su primer proyecto te da una semana de Pro.",
    youGet: "Tú recibes: una semana de Pro por amigo",
    friendGets: "Tu amigo recibe: 10 créditos + una Caja Sorpresa con premio garantizado",
    copyLink: "Copiar enlace",
    copied: "¡Enlace copiado!",
    copyCode: "Copiar solo el código",
    codeCopied: "¡Código copiado!",
    share: "Compartir",
    shareText: "Hice un juego en 30 segundos con Cravio AI ⚡ Consigue 10 créditos gratis con mi enlace y juguemos juntos: {link}",
    scan: "Escanea para unirte",
    joined: "Amigos unidos",
    proDays: "Días de Pro ganados",
    credits: "Créditos ganados",
    toMonth: "¡{n} amigos más para un mes entero de Pro!",
    milestone: "¡Tu próximo amigo te da un mes entero de Pro! 🏆",
    invitedBy: "Te invitó {name}: ¡10 créditos extra te esperan al registrarte!",
    invitedGeneric: "Te invitó un amigo: ¡10 créditos extra te esperan al registrarte!",
    welcome: "Recibiste 10 créditos gratis y una Caja Sorpresa con premio garantizado 🎁",
    friendJoined: "¡Un amigo se unió con tu enlace! Ganaste {n} días de Pro 🎉",
    friendJoinedCredits: "¡Un amigo se unió con tu enlace! Ganaste {n} créditos 🎉",
    notReady: "Las invitaciones funcionan tras la actualización de la base de datos.",
    error: "Algo salió mal. Inténtalo de nuevo.",
    rules: "El premio llega cuando tu amigo se registra (cuenta nueva) y crea un primer proyecto. Sin autoinvitaciones ni registros repetidos desde un mismo dispositivo.",
  },
});
export const referralCopy = (lang: string): ReferralCopy => REFERRAL_COPY[lang as Lang] ?? REFERRAL_COPY.en;
