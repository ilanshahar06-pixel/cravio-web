// Staff roles and what each may do. Pure, so the rules are tested; the server builds the actor
// from the database and the owner check on every call, never from anything the browser sends.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const STAFF_ROLES = ["admin", "moderator", "support", "community_manager", "billing"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const isStaffRole = (v: unknown): v is StaffRole => typeof v === "string" && (STAFF_ROLES as readonly string[]).includes(v);
/** Roles an admin may hand out or manage. Only the owner manages admins. */
export const LOWER_ROLES = ["support", "moderator", "community_manager", "billing"] as const satisfies readonly StaffRole[];

export const PERMISSIONS = [
  "tickets.view",
  "tickets.reply",
  "tickets.status",
  "user.investigate",
  "tickets.billing",
  "reports.view",
  "reports.manage",
  "community.showcase",
  "community.challenges",
  "community.verify",
  "content.unpublish",
  "billing.lookup",
  "billing.grant",
  "audit.view",
  // Owner only (never given to any role, admin included):
  "staff.manage",
  "billing.caps",
  "summary.view",
  "staff.admins",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

/** What only the owner (super-admin by email hash) may do. */
/** Creating, inviting, editing, disabling and revoking staff accounts is owner-only too. */
export const OWNER_ONLY: readonly Permission[] = ["staff.manage", "billing.caps", "summary.view", "staff.admins"];

/**
 * What each role may do. Nothing here edits a user's work, logs in as a user, deletes accounts,
 * refunds, changes master settings or reads secrets: no such permission exists at all.
 */
const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  support: ["tickets.view", "tickets.reply", "tickets.status", "user.investigate"],
  moderator: ["reports.view", "reports.manage"],
  community_manager: ["community.showcase", "community.challenges", "community.verify"],
  billing: ["tickets.billing", "billing.lookup", "billing.grant"],
  admin: PERMISSIONS.filter((p) => !OWNER_ONLY.includes(p)),
};

/**
 * Who is calling: the owner (super-admin by email hash) and/or their staff roles. `active` is
 * true only with a role row AND an active staff profile; `disabled` when a profile exists but is off.
 */
export type StaffActor = { userId: string; isOwner: boolean; roles: StaffRole[]; active: boolean; disabled?: boolean; mustChangePassword?: boolean };

export const NO_ACCESS = (userId: string): StaffActor => ({ userId, isOwner: false, roles: [], active: false });

export function can(actor: StaffActor | null | undefined, perm: Permission): boolean {
  if (!actor) return false;
  if (actor.isOwner) return true;
  if (!actor.active || actor.disabled) return false;
  return actor.roles.some((r) => ROLE_PERMISSIONS[r]?.includes(perm));
}

export function permissionsOf(actor: StaffActor | null | undefined): Permission[] {
  return PERMISSIONS.filter((p) => can(actor, p));
}

export const isStaff = (actor: StaffActor | null | undefined) => permissionsOf(actor).length > 0;

/** Which tickets the caller may see: every ticket, only billing tickets, or none. */
export function ticketScope(actor: StaffActor | null | undefined): "all" | "billing" | null {
  if (can(actor, "tickets.view")) return "all";
  if (can(actor, "tickets.billing")) return "billing";
  return null;
}

/** One ticket action: support/admin on any ticket, billing staff on billing tickets only. */
export function canHandleTicket(actor: StaffActor | null | undefined, category: string, action: "view" | "reply" | "status"): boolean {
  const scope = ticketScope(actor);
  if (scope === "all") return can(actor, action === "view" ? "tickets.view" : action === "reply" ? "tickets.reply" : "tickets.status");
  return scope === "billing" && category === "billing";
}

/** Only the owner hands out roles (admin included). */
export function canAssignRole(actor: StaffActor | null | undefined, role: StaffRole): boolean {
  if (!can(actor, "staff.manage")) return false;
  return role === "admin" ? can(actor, "staff.admins") : true;
}

export type MemberTarget = { userId: string; role: StaffRole; isOwner?: boolean };

/** Changing, disabling or revoking a staff member: the owner only, never the owner account itself. */
export function canManageMember(actor: StaffActor | null | undefined, target: MemberTarget): boolean {
  if (!actor || !can(actor, "staff.manage")) return false;
  if (target.userId === actor.userId || target.isOwner) return false;
  return target.role === "admin" ? can(actor, "staff.admins") : true;
}

/**
 * Builds the actor from rows read on the server. Access needs BOTH a role row and an active staff
 * profile: a role row alone (or a disabled profile) gives nothing.
 */
export function actorFrom(userId: string, isOwner: boolean, roleRows: readonly { role: unknown }[], profile: { is_active?: unknown; must_change_password?: unknown } | null): StaffActor {
  const roles = [...new Set(roleRows.map((r) => r.role).filter(isStaffRole))];
  const disabled = !!profile && profile.is_active !== true;
  // An account still on its temporary password can do nothing until it sets its own.
  const mustChangePassword = !!profile && profile.must_change_password === true;
  const active = !!profile && profile.is_active === true && roles.length > 0 && !mustChangePassword;
  return { userId, isOwner, roles, active, disabled, ...(mustChangePassword ? { mustChangePassword } : {}) };
}

/** A staff code: 3–32 lowercase letters, digits, dot, dash or underscore. */
export const isStaffCode = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9_.-]{2,31}$/.test(v);

// ---------- Audit log payloads ----------

const SECRET_KEY = /pass(word|wd)?|secret|token|api[_-]?key|authorization|auth[_-]?header|cookie|session|credential|private[_-]?key|service[_-]?role|refresh|otp|cvc|cvv|card[_-]?number|iban|ssn/i;
const SECRET_VALUE = /\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{6,}|\bwhsec_[A-Za-z0-9]{6,}|\bsb_(secret|publishable)_[A-Za-z0-9_-]{6,}|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}|\bBearer\s+[A-Za-z0-9._~+/=-]{8,}|\b(ghp|gho|github_pat)_[A-Za-z0-9_]{10,}|\bAKIA[0-9A-Z]{16}\b|\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{1,7}\b/g;
const EMAIL = /([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})/g;
const MAX_STRING = 500;
const MAX_ITEMS = 20;
const MAX_DEPTH = 4;
const MAX_JSON = 4000;

export const REDACTED = "[redacted]";

/** A safe string: secrets and card-like numbers replaced, emails masked (a***@site.com), capped. */
export function redactText(s: string, max = MAX_STRING): string {
  return s.replace(SECRET_VALUE, REDACTED).replace(EMAIL, "$1***@$2").slice(0, max);
}

function clean(value: unknown, depth: number): unknown {
  if (value === null || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") return redactText(value);
  if (depth >= MAX_DEPTH) return REDACTED;
  if (Array.isArray(value)) return value.slice(0, MAX_ITEMS).map((v) => clean(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, MAX_ITEMS)) {
      const key = k.slice(0, 60);
      out[key] = SECRET_KEY.test(key) ? REDACTED : clean(v, depth + 1);
    }
    return out;
  }
  return null; // functions, symbols, undefined
}

/**
 * What may go into staff_audit_logs.details: plain JSON with no secrets, no passwords, no
 * tokens or keys, masked emails, small. Too large a payload is replaced by a note.
 */
export function sanitizeAuditDetails(details: unknown): Record<string, unknown> {
  const out = clean(details ?? {}, 0);
  const obj = out && typeof out === "object" && !Array.isArray(out) ? (out as Record<string, unknown>) : { value: out };
  return JSON.stringify(obj).length > MAX_JSON ? { note: "details too large", keys: Object.keys(obj).slice(0, MAX_ITEMS) } : obj;
}

export const AUDIT_ACTIONS = [
  "ticket.view",
  "ticket.reply",
  "ticket.status",
  "user.investigate",
  "report.status",
  "staff.create",
  "staff.update",
  "staff.disable",
  "staff.enable",
  "staff.revoke",
  "staff_disabled",
  "billing.lookup",
  "billing.grant",
  "billing.cap",
  "community.pin",
  "community.feature",
  "community.unpublish",
  "challenge.edit",
  "challenge.entry",
  "creator.verify",
  "moderation.approve",
  "moderation.hide",
  "collection.feature",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

// ---------- Staff console copy ----------

export type StaffCopy = {
  title: string;
  intro: string;
  notAllowed: string;
  signIn: string;
  needsMigration: string;
  tabs: { tickets: string; reports: string; staff: string; audit: string };
  roles: Record<StaffRole, string>;
  roleHelp: Record<StaffRole, string>;
  owner: string;
  all: string;
  empty: string;
  loading: string;
  failed: string;
  done: string;
  // tickets
  from: string;
  guest: string;
  creation: string;
  status: string;
  replyAs: string;
  send: string;
  sendAndWait: string;
  investigate: string;
  investigateNote: string;
  creations: string;
  prompts: string;
  credits: string;
  noCreations: string;
  noPrompts: string;
  plan: string;
  usedToday: string;
  usedWeek: string;
  usedMonth: string;
  aiUsage: string;
  published: string;
  draft: string;
  readOnly: string;
  // reports
  reportStatuses: Record<"open" | "reviewing" | "resolved" | "dismissed", string>;
  reasons: Record<"inappropriate" | "copyright" | "scam" | "broken", string>;
  note: string;
  notePlaceholder: string;
  openItem: string;
  // staff
  addStaff: string;
  email: string;
  emailHelp: string;
  staffCode: string;
  displayName: string;
  role: string;
  save: string;
  edit: string;
  active: string;
  disabled: string;
  disable: string;
  enable: string;
  revoke: string;
  confirmRevoke: string;
  invited: string;
  linked: string;
  staffProblems: Record<"email" | "code" | "name" | "role" | "taken" | "self" | "forbidden" | "notFound" | "disabled", string>;
  // audit
  when: string;
  who: string;
  action: string;
  target: string;
  actions: Record<AuditAction, string>;
};

export const STAFF_COPY: Record<Lang, StaffCopy> = localized<StaffCopy>({
  en: {
    title: "Staff console",
    intro: "Support tickets, the report queue and staff accounts. Everything you open here is logged.",
    notAllowed: "This page is for Cravio staff.",
    signIn: "Sign in with your staff account.",
    needsMigration: "The staff tables aren't in the database yet. Run the support and staff migration first.",
    tabs: { tickets: "Tickets", reports: "Reports", staff: "Staff", audit: "Audit log" },
    roles: { admin: "Admin", moderator: "Moderator", support: "Support", community_manager: "Community", billing: "Billing" },
    roleHelp: { admin: "Every queue and the audit log (staff accounts stay with the owner)", moderator: "The content report queue only", support: "Tickets and a read-only view of the ticket owner's creations and credit usage", community_manager: "Arcade showcase pin, Weekly Challenges and verified Marketplace creators", billing: "Plan lookup, capped compensation credits and billing tickets only" },
    owner: "Owner",
    all: "All",
    empty: "Nothing here right now.",
    loading: "Loading…",
    failed: "Something went wrong. Please try again.",
    done: "Saved",
    from: "From",
    guest: "Guest",
    creation: "Creation",
    status: "Status",
    replyAs: "Reply to the user…",
    send: "Send reply",
    sendAndWait: "Reply and wait for user",
    investigate: "Open user view (read-only)",
    investigateNote: "Read-only. Opening this view is recorded in the audit log.",
    creations: "Creations",
    prompts: "Prompts",
    credits: "Credit usage",
    noCreations: "No creations.",
    noPrompts: "No prompts.",
    plan: "Plan",
    usedToday: "Used today",
    usedWeek: "Used this week",
    usedMonth: "Used this month",
    aiUsage: "AI requests by day",
    published: "Published",
    draft: "Draft",
    readOnly: "Read-only",
    reportStatuses: { open: "Open", reviewing: "Reviewing", resolved: "Resolved", dismissed: "Dismissed" },
    reasons: { inappropriate: "Inappropriate", copyright: "Copyright", scam: "Scam or phishing", broken: "Broken" },
    note: "Internal note",
    notePlaceholder: "Why this decision (only staff see it)",
    openItem: "Open item",
    addStaff: "Add staff member",
    email: "Their email",
    emailHelp: "Their own account. If they don't have one yet, they get an invite to set their own password.",
    staffCode: "Staff username",
    displayName: "Display name",
    role: "Role",
    save: "Save",
    edit: "Edit",
    active: "Active",
    disabled: "Disabled",
    disable: "Disable",
    enable: "Enable",
    revoke: "Revoke",
    confirmRevoke: "Revoke {name}'s staff access? Their account stays, without any staff role.",
    invited: "Invite sent and role saved.",
    linked: "Role saved for the existing account.",
    staffProblems: { email: "Enter a valid email", code: "3–32 lowercase letters, digits, . _ -", name: "1–60 characters", role: "Choose a role", taken: "That username is taken", self: "You can't change your own access", forbidden: "Only the owner can do that", notFound: "No such staff member", disabled: "Your staff access has been disabled. Ask the owner if this is a mistake." },
    when: "When",
    who: "Who",
    action: "Action",
    target: "Target",
    actions: { "ticket.view": "Opened ticket", "ticket.reply": "Replied to ticket", "ticket.status": "Changed ticket status", "user.investigate": "Opened user view", "report.status": "Report decision", "staff.create": "Added staff", "staff.update": "Edited staff", "staff.disable": "Disabled staff", "staff.enable": "Enabled staff", "staff.revoke": "Revoked staff", "staff_disabled": "Emergency disable", "billing.lookup": "Billing lookup", "billing.grant": "Granted credits", "billing.cap": "Changed daily cap", "community.pin": "Changed showcase pin", "community.feature": "Changed featured", "community.unpublish": "Unpublished creation", "challenge.edit": "Edited challenge", "challenge.entry": "Hid/showed entry", "creator.verify": "Changed creator verification", "moderation.approve": "Approved held item", "moderation.hide": "Hid item", "collection.feature": "Changed featured picks" },
  },
  he: {
    title: "מסוף צוות",
    intro: "פניות תמיכה, תור הדיווחים וחשבונות צוות. כל מה שנפתח כאן נרשם.",
    notAllowed: "הדף הזה מיועד לצוות של Cravio.",
    signIn: "התחברו עם חשבון הצוות שלכם.",
    needsMigration: "טבלאות הצוות עוד לא קיימות במסד הנתונים. הריצו קודם את המיגרציה של התמיכה והצוות.",
    tabs: { tickets: "פניות", reports: "דיווחים", staff: "צוות", audit: "יומן גישה" },
    roles: { admin: "מנהל", moderator: "מודרטור", support: "תמיכה", community_manager: "קהילה", billing: "חיובים" },
    roleHelp: { admin: "כל התורים ויומן הגישה (חשבונות צוות נשארים אצל הבעלים)", moderator: "תור הדיווחים על תוכן בלבד", support: "פניות, וצפייה בלבד ביצירות ובשימוש בקרדיטים של מי שפתח את הפנייה", community_manager: "הנעיצה בתצוגת הארקייד, אתגרים שבועיים ויוצרים מאומתים במרקטפלייס", billing: "צפייה במסלולים, קרדיטי פיצוי במגבלה יומית, ופניות חיוב בלבד" },
    owner: "בעלים",
    all: "הכול",
    empty: "אין כאן כלום כרגע.",
    loading: "טוען…",
    failed: "משהו השתבש. נסו שוב.",
    done: "נשמר",
    from: "מאת",
    guest: "אורח",
    creation: "יצירה",
    status: "סטטוס",
    replyAs: "תשובה למשתמש…",
    send: "שליחת תשובה",
    sendAndWait: "להשיב ולהמתין למשתמש",
    investigate: "פתיחת תצוגת משתמש (צפייה בלבד)",
    investigateNote: "צפייה בלבד. פתיחת התצוגה נרשמת ביומן הגישה.",
    creations: "יצירות",
    prompts: "פרומפטים",
    credits: "שימוש בקרדיטים",
    noCreations: "אין יצירות.",
    noPrompts: "אין פרומפטים.",
    plan: "מסלול",
    usedToday: "נוצל היום",
    usedWeek: "נוצל השבוע",
    usedMonth: "נוצל החודש",
    aiUsage: "בקשות AI לפי יום",
    published: "מפורסם",
    draft: "טיוטה",
    readOnly: "צפייה בלבד",
    reportStatuses: { open: "פתוח", reviewing: "בבדיקה", resolved: "טופל", dismissed: "נדחה" },
    reasons: { inappropriate: "תוכן לא הולם", copyright: "זכויות יוצרים", scam: "הונאה או פישינג", broken: "לא עובד" },
    note: "הערה פנימית",
    notePlaceholder: "למה ההחלטה (רק הצוות רואה)",
    openItem: "פתיחת הפריט",
    addStaff: "הוספת איש צוות",
    email: "האימייל שלו/ה",
    emailHelp: "החשבון האישי שלו/ה. אם עוד אין, תישלח הזמנה לבחירת סיסמה משלו/ה.",
    staffCode: "שם משתמש צוות",
    displayName: "שם תצוגה",
    role: "תפקיד",
    save: "שמירה",
    edit: "עריכה",
    active: "פעיל",
    disabled: "מושבת",
    disable: "השבתה",
    enable: "הפעלה",
    revoke: "ביטול הרשאה",
    confirmRevoke: "לבטל את הרשאות הצוות של {name}? החשבון נשאר, בלי תפקיד צוות.",
    invited: "ההזמנה נשלחה והתפקיד נשמר.",
    linked: "התפקיד נשמר לחשבון הקיים.",
    staffProblems: { email: "אימייל תקין", code: "3–32 אותיות קטנות באנגלית, ספרות, . _ -", name: "1–60 תווים", role: "בחרו תפקיד", taken: "שם המשתמש תפוס", self: "אי אפשר לשנות את ההרשאות של עצמכם", forbidden: "רק הבעלים יכול לעשות את זה", notFound: "איש הצוות לא נמצא", disabled: "הגישה שלכם כצוות הושבתה. אם זו טעות, פנו לבעלים." },
    when: "מתי",
    who: "מי",
    action: "פעולה",
    target: "יעד",
    actions: { "ticket.view": "פתח/ה פנייה", "ticket.reply": "השיב/ה לפנייה", "ticket.status": "שינה/תה סטטוס", "user.investigate": "פתח/ה תצוגת משתמש", "report.status": "החלטה על דיווח", "staff.create": "הוסיף/ה איש צוות", "staff.update": "עדכן/ה איש צוות", "staff.disable": "השבית/ה איש צוות", "staff.enable": "הפעיל/ה איש צוות", "staff.revoke": "ביטל/ה הרשאה", "staff_disabled": "השבתת חירום", "billing.lookup": "בדיקת חיוב", "billing.grant": "הוענקו קרדיטים", "billing.cap": "שינוי מגבלה יומית", "community.pin": "שינוי נעיצה", "community.feature": "שינוי הבלטה", "community.unpublish": "הסרת פרסום", "challenge.edit": "עריכת אתגר", "challenge.entry": "הסתרה/הצגה של השתתפות", "creator.verify": "שינוי אימות יוצר", "moderation.approve": "אישר/ה פריט ממתין", "moderation.hide": "הסתיר/ה פריט", "collection.feature": "שינוי הבחירות שלנו" },
  },
  ar: {
    title: "لوحة الفريق",
    intro: "تذاكر الدعم وطابور البلاغات وحسابات الفريق. كل ما تفتحه هنا يُسجَّل.",
    notAllowed: "هذه الصفحة لفريق Cravio.",
    signIn: "سجّل الدخول بحساب الفريق الخاص بك.",
    needsMigration: "جداول الفريق غير موجودة في قاعدة البيانات بعد. شغّل ترحيل الدعم والفريق أولًا.",
    tabs: { tickets: "التذاكر", reports: "البلاغات", staff: "الفريق", audit: "سجل الوصول" },
    roles: { admin: "مدير", moderator: "مشرف", support: "دعم", community_manager: "المجتمع", billing: "الفوترة" },
    roleHelp: { admin: "كل الطوابير وسجل الوصول (حسابات الفريق تبقى بيد المالك)", moderator: "طابور بلاغات المحتوى فقط", support: "التذاكر وعرض للقراءة فقط لإبداعات صاحب التذكرة واستهلاكه للرصيد", community_manager: "تثبيت واجهة الأركيد والتحديات الأسبوعية والمبدعون الموثقون في المتجر", billing: "عرض الخطط ورصيد تعويض بحد يومي وتذاكر الفوترة فقط" },
    owner: "المالك",
    all: "الكل",
    empty: "لا شيء هنا الآن.",
    loading: "جارٍ التحميل…",
    failed: "حدث خطأ ما. حاول مجددًا.",
    done: "تم الحفظ",
    from: "من",
    guest: "زائر",
    creation: "الإبداع",
    status: "الحالة",
    replyAs: "رد على المستخدم…",
    send: "إرسال الرد",
    sendAndWait: "الرد وانتظار المستخدم",
    investigate: "فتح عرض المستخدم (قراءة فقط)",
    investigateNote: "قراءة فقط. فتح هذا العرض يُسجَّل في سجل الوصول.",
    creations: "الإبداعات",
    prompts: "الطلبات",
    credits: "استهلاك الرصيد",
    noCreations: "لا توجد إبداعات.",
    noPrompts: "لا توجد طلبات.",
    plan: "الخطة",
    usedToday: "المستخدم اليوم",
    usedWeek: "المستخدم هذا الأسبوع",
    usedMonth: "المستخدم هذا الشهر",
    aiUsage: "طلبات الذكاء الاصطناعي يوميًا",
    published: "منشور",
    draft: "مسودة",
    readOnly: "قراءة فقط",
    reportStatuses: { open: "مفتوح", reviewing: "قيد المراجعة", resolved: "تمت المعالجة", dismissed: "مرفوض" },
    reasons: { inappropriate: "غير لائق", copyright: "حقوق النشر", scam: "احتيال أو تصيّد", broken: "معطّل" },
    note: "ملاحظة داخلية",
    notePlaceholder: "سبب القرار (يراه الفريق فقط)",
    openItem: "فتح العنصر",
    addStaff: "إضافة عضو فريق",
    email: "بريده",
    emailHelp: "حسابه الخاص. إن لم يكن لديه حساب، تصله دعوة لاختيار كلمة مروره.",
    staffCode: "اسم مستخدم الفريق",
    displayName: "الاسم الظاهر",
    role: "الدور",
    save: "حفظ",
    edit: "تعديل",
    active: "نشط",
    disabled: "معطّل",
    disable: "تعطيل",
    enable: "تفعيل",
    revoke: "سحب الصلاحية",
    confirmRevoke: "سحب صلاحيات الفريق من {name}؟ يبقى الحساب دون أي دور.",
    invited: "أُرسلت الدعوة وحُفظ الدور.",
    linked: "حُفظ الدور للحساب الموجود.",
    staffProblems: { email: "أدخل بريدًا صحيحًا", code: "من 3 إلى 32 حرفًا لاتينيًا صغيرًا أو رقمًا أو . _ -", name: "من 1 إلى 60 حرفًا", role: "اختر دورًا", taken: "اسم المستخدم مأخوذ", self: "لا يمكنك تغيير صلاحياتك", forbidden: "المالك فقط يمكنه ذلك", notFound: "عضو الفريق غير موجود", disabled: "تم تعطيل وصولك كعضو في الفريق. تواصل مع المالك إن كان ذلك خطأ." },
    when: "متى",
    who: "من",
    action: "الإجراء",
    target: "الهدف",
    actions: { "ticket.view": "فتح تذكرة", "ticket.reply": "رد على تذكرة", "ticket.status": "غيّر حالة تذكرة", "user.investigate": "فتح عرض مستخدم", "report.status": "قرار بلاغ", "staff.create": "أضاف عضوًا", "staff.update": "عدّل عضوًا", "staff.disable": "عطّل عضوًا", "staff.enable": "فعّل عضوًا", "staff.revoke": "سحب صلاحية", "staff_disabled": "تعطيل طارئ", "billing.lookup": "استعلام فوترة", "billing.grant": "منح رصيد", "billing.cap": "تغيير الحد اليومي", "community.pin": "تغيير التثبيت", "community.feature": "تغيير الإبراز", "community.unpublish": "إلغاء نشر", "challenge.edit": "تعديل تحدٍّ", "challenge.entry": "إخفاء/إظهار مشاركة", "creator.verify": "تغيير توثيق مبدع", "moderation.approve": "وافق على عنصر معلّق", "moderation.hide": "أخفى عنصرًا", "collection.feature": "تغيير الاختيارات" },
  },
  ru: {
    title: "Панель сотрудников",
    intro: "Обращения, очередь жалоб и аккаунты сотрудников. Всё, что вы здесь открываете, записывается.",
    notAllowed: "Эта страница для сотрудников Cravio.",
    signIn: "Войдите со своим рабочим аккаунтом.",
    needsMigration: "Таблиц сотрудников ещё нет в базе. Сначала выполните миграцию поддержки и сотрудников.",
    tabs: { tickets: "Обращения", reports: "Жалобы", staff: "Сотрудники", audit: "Журнал доступа" },
    roles: { admin: "Администратор", moderator: "Модератор", support: "Поддержка", community_manager: "Сообщество", billing: "Биллинг" },
    roleHelp: { admin: "Все очереди и журнал доступа (сотрудниками управляет владелец)", moderator: "Только очередь жалоб на контент", support: "Обращения и просмотр (только чтение) работ и расхода кредитов автора обращения", community_manager: "Закреп витрины аркады, еженедельные челленджи и проверенные авторы маркетплейса", billing: "Просмотр тарифов, компенсационные кредиты с дневным лимитом и только платёжные обращения" },
    owner: "Владелец",
    all: "Все",
    empty: "Сейчас здесь пусто.",
    loading: "Загрузка…",
    failed: "Что-то пошло не так. Попробуйте снова.",
    done: "Сохранено",
    from: "От",
    guest: "Гость",
    creation: "Работа",
    status: "Статус",
    replyAs: "Ответ пользователю…",
    send: "Отправить ответ",
    sendAndWait: "Ответить и ждать пользователя",
    investigate: "Открыть профиль (только чтение)",
    investigateNote: "Только чтение. Открытие записывается в журнал доступа.",
    creations: "Работы",
    prompts: "Запросы",
    credits: "Расход кредитов",
    noCreations: "Работ нет.",
    noPrompts: "Запросов нет.",
    plan: "Тариф",
    usedToday: "Сегодня",
    usedWeek: "За неделю",
    usedMonth: "За месяц",
    aiUsage: "Запросы к ИИ по дням",
    published: "Опубликовано",
    draft: "Черновик",
    readOnly: "Только чтение",
    reportStatuses: { open: "Открыта", reviewing: "На проверке", resolved: "Решена", dismissed: "Отклонена" },
    reasons: { inappropriate: "Неприемлемо", copyright: "Авторские права", scam: "Мошенничество", broken: "Не работает" },
    note: "Внутренняя заметка",
    notePlaceholder: "Почему такое решение (видят только сотрудники)",
    openItem: "Открыть",
    addStaff: "Добавить сотрудника",
    email: "Его email",
    emailHelp: "Его собственный аккаунт. Если аккаунта нет, придёт приглашение задать свой пароль.",
    staffCode: "Логин сотрудника",
    displayName: "Отображаемое имя",
    role: "Роль",
    save: "Сохранить",
    edit: "Изменить",
    active: "Активен",
    disabled: "Отключён",
    disable: "Отключить",
    enable: "Включить",
    revoke: "Отозвать доступ",
    confirmRevoke: "Отозвать доступ сотрудника у {name}? Аккаунт останется, без роли.",
    invited: "Приглашение отправлено, роль сохранена.",
    linked: "Роль сохранена для существующего аккаунта.",
    staffProblems: { email: "Введите корректный email", code: "3–32 строчные латинские буквы, цифры, . _ -", name: "От 1 до 60 символов", role: "Выберите роль", taken: "Логин занят", self: "Нельзя менять свой доступ", forbidden: "Это может только владелец", notFound: "Сотрудник не найден", disabled: "Ваш доступ сотрудника отключён. Если это ошибка, обратитесь к владельцу." },
    when: "Когда",
    who: "Кто",
    action: "Действие",
    target: "Объект",
    actions: { "ticket.view": "Открыл обращение", "ticket.reply": "Ответил на обращение", "ticket.status": "Сменил статус", "user.investigate": "Открыл профиль", "report.status": "Решение по жалобе", "staff.create": "Добавил сотрудника", "staff.update": "Изменил сотрудника", "staff.disable": "Отключил сотрудника", "staff.enable": "Включил сотрудника", "staff.revoke": "Отозвал доступ", "staff_disabled": "Экстренное отключение", "billing.lookup": "Проверка оплаты", "billing.grant": "Начислены кредиты", "billing.cap": "Изменён дневной лимит", "community.pin": "Изменён закреп", "community.feature": "Изменено «избранное»", "community.unpublish": "Снято с публикации", "challenge.edit": "Изменён челлендж", "challenge.entry": "Скрыта/показана заявка", "creator.verify": "Изменена проверка автора", "moderation.approve": "Одобрил отложенное", "moderation.hide": "Скрыл элемент", "collection.feature": "Изменён выбор редакции" },
  },
  es: {
    title: "Consola del equipo",
    intro: "Tickets de soporte, la cola de reportes y las cuentas del equipo. Todo lo que abras aquí queda registrado.",
    notAllowed: "Esta página es para el equipo de Cravio.",
    signIn: "Inicia sesión con tu cuenta del equipo.",
    needsMigration: "Las tablas del equipo aún no están en la base de datos. Ejecuta primero la migración de soporte y equipo.",
    tabs: { tickets: "Tickets", reports: "Reportes", staff: "Equipo", audit: "Registro de accesos" },
    roles: { admin: "Admin", moderator: "Moderador", support: "Soporte", community_manager: "Comunidad", billing: "Facturación" },
    roleHelp: { admin: "Todas las colas y el registro (las cuentas del equipo las gestiona el propietario)", moderator: "Solo la cola de reportes de contenido", support: "Tickets y una vista de solo lectura de las creaciones y el uso de créditos de quien abrió el ticket", community_manager: "Fijado del escaparate del Arcade, Retos semanales y creadores verificados del Marketplace", billing: "Consulta de planes, créditos de compensación con tope diario y solo tickets de facturación" },
    owner: "Propietario",
    all: "Todos",
    empty: "No hay nada por ahora.",
    loading: "Cargando…",
    failed: "Algo salió mal. Inténtalo de nuevo.",
    done: "Guardado",
    from: "De",
    guest: "Invitado",
    creation: "Creación",
    status: "Estado",
    replyAs: "Responder al usuario…",
    send: "Enviar respuesta",
    sendAndWait: "Responder y esperar al usuario",
    investigate: "Abrir vista del usuario (solo lectura)",
    investigateNote: "Solo lectura. Abrir esta vista queda en el registro de accesos.",
    creations: "Creaciones",
    prompts: "Prompts",
    credits: "Uso de créditos",
    noCreations: "Sin creaciones.",
    noPrompts: "Sin prompts.",
    plan: "Plan",
    usedToday: "Usado hoy",
    usedWeek: "Usado esta semana",
    usedMonth: "Usado este mes",
    aiUsage: "Solicitudes de IA por día",
    published: "Publicada",
    draft: "Borrador",
    readOnly: "Solo lectura",
    reportStatuses: { open: "Abierto", reviewing: "En revisión", resolved: "Resuelto", dismissed: "Descartado" },
    reasons: { inappropriate: "Inapropiado", copyright: "Derechos de autor", scam: "Estafa o phishing", broken: "No funciona" },
    note: "Nota interna",
    notePlaceholder: "Por qué esta decisión (solo la ve el equipo)",
    openItem: "Abrir elemento",
    addStaff: "Añadir miembro del equipo",
    email: "Su email",
    emailHelp: "Su propia cuenta. Si aún no tiene, recibe una invitación para crear su contraseña.",
    staffCode: "Usuario del equipo",
    displayName: "Nombre visible",
    role: "Rol",
    save: "Guardar",
    edit: "Editar",
    active: "Activo",
    disabled: "Desactivado",
    disable: "Desactivar",
    enable: "Activar",
    revoke: "Revocar",
    confirmRevoke: "¿Revocar el acceso de equipo de {name}? Su cuenta se mantiene, sin ningún rol.",
    invited: "Invitación enviada y rol guardado.",
    linked: "Rol guardado para la cuenta existente.",
    staffProblems: { email: "Escribe un email válido", code: "3–32 minúsculas, dígitos, . _ -", name: "De 1 a 60 caracteres", role: "Elige un rol", taken: "Ese usuario ya existe", self: "No puedes cambiar tu propio acceso", forbidden: "Solo el propietario puede hacerlo", notFound: "No existe ese miembro", disabled: "Tu acceso de equipo fue desactivado. Si es un error, habla con el propietario." },
    when: "Cuándo",
    who: "Quién",
    action: "Acción",
    target: "Objetivo",
    actions: { "ticket.view": "Abrió un ticket", "ticket.reply": "Respondió un ticket", "ticket.status": "Cambió el estado", "user.investigate": "Abrió vista de usuario", "report.status": "Decisión de reporte", "staff.create": "Añadió miembro", "staff.update": "Editó miembro", "staff.disable": "Desactivó miembro", "staff.enable": "Activó miembro", "staff.revoke": "Revocó acceso", "staff_disabled": "Desactivación urgente", "billing.lookup": "Consulta de facturación", "billing.grant": "Créditos otorgados", "billing.cap": "Cambió el tope diario", "community.pin": "Cambió el fijado", "community.feature": "Cambió destacado", "community.unpublish": "Despublicó creación", "challenge.edit": "Editó un reto", "challenge.entry": "Ocultó/mostró participación", "creator.verify": "Cambió verificación de creador", "moderation.approve": "Aprobó un elemento retenido", "moderation.hide": "Ocultó un elemento", "collection.feature": "Cambió la selección destacada" },
  },
});
