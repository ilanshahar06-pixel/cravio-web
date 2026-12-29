// UI text for the support/staff quality-of-life tools and the role tabs (5 core languages,
// English fallback through localized()).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type OpsError = "cap" | "reason" | "amount" | "self" | "query" | "notFound" | "forbidden" | "disabled" | "migration" | "failed" | "week" | "theme" | "title" | "brief" | "guest";

export type StaffAccountsCopy = {
  method: string;
  byEmail: string;
  byUsername: string;
  username: string;
  usernameHelp: string;
  tempTitle: string;
  tempBody: string;
  copy: string;
  copied: string;
  doneShown: string;
  newTemp: string;
  confirmNewTemp: string;
  needsNewPassword: string;
  signInTitle: string;
  signInBody: string;
  signIn: string;
  password: string;
  otherSignIn: string;
  changeTitle: string;
  changeBody: string;
  newPassword: string;
  confirmPassword: string;
  savePassword: string;
  passwordSaved: string;
  errors: Record<"invalid" | "locked" | "disabled" | "migration" | "failed" | "mismatch" | "short" | "long" | "weak" | "username" | "usernameFormat" | "usernameReserved" | "usernameTaken", string>;
};

export type OpsCopy = {
  accounts: StaffAccountsCopy;
  quickReplies: string;
  quickRepliesHint: string;
  filters: { all: string; overdue: string; high: string };
  highPriority: string;
  waiting: string;
  overdue: string;
  disableNow: string;
  confirmDisable: string;
  disabledNow: string;
  summaryTitle: string;
  summary: { opened: string; resolved: string; reportsHandled: string; reportsOpen: string; overdue: string; investigations: string };
  summaryNotReady: string;
  tabs: { overview: string; showcase: string; challenges: string; creators: string; billing: string };
  openConsole: string;
  adminPage: string;
  adminIntro: string;
  adminSignIn: string;
  adminNotOwner: string;
  adminLoading: string;
  adminSignInCta: string;
  adminTabs: { support: string; staff: string };
  // challenges
  week: string;
  thisWeek: string;
  scheduled: string;
  builtIn: string;
  theme: string;
  titleLabel: string;
  briefLabel: string;
  votingOpen: string;
  edit: string;
  save: string;
  cancel: string;
  saved: string;
  entries: string;
  noEntries: string;
  hide: string;
  show: string;
  hidden: string;
  needsUpdate: string;
  // creators
  verified: string;
  notVerified: string;
  verify: string;
  unverify: string;
  confirmUnverify: string;
  listings: string;
  paid: string;
  noCreators: string;
  creatorSearch: string;
  creatorFilters: { all: string; arcade: string; marketplace: string; verified: string };
  arcadeCount: string;
  pageOf: string;
  prev: string;
  next: string;
  noMatches: string;
  confirmVerify: string;
  // billing
  lookupPlaceholder: string;
  lookup: string;
  notFoundUser: string;
  plan: string;
  free: string;
  monthly: string;
  yearly: string;
  subscription: string;
  noSubscription: string;
  cancelsAtEnd: string;
  renews: string;
  proUntil: string;
  bonus: string;
  usedToday: string;
  usedWeek: string;
  usedMonth: string;
  grantHistory: string;
  noGrants: string;
  grantTitle: string;
  amount: string;
  reason: string;
  reasonHint: string;
  ticketCode: string;
  grant: string;
  granted: string;
  capLeft: string;
  uncapped: string;
  capsTitle: string;
  capsHint: string;
  capSaved: string;
  usedOfCap: string;
  readOnly: string;
  // support links
  errorLabel: string;
  contactSupport: string;
  reportToSupport: string;
  errors: Record<OpsError, string>;
};

export const OPS_COPY: Record<Lang, OpsCopy> = localized<OpsCopy>({
  en: {
    accounts: {"method": "How they sign in", "byEmail": "Their own email", "byUsername": "Username + password", "username": "Username", "usernameHelp": "3–32 lowercase letters, numbers, dot, dash or underscore. They sign in on /staff with it; no email needed.", "tempTitle": "One-time password", "tempBody": "Give this to {name} privately. It is shown only now; they must choose their own password when they first sign in.", "copy": "Copy", "copied": "Copied", "doneShown": "I've saved it", "newTemp": "New one-time password", "confirmNewTemp": "Create a new one-time password for {name}? Their current password stops working.", "needsNewPassword": "Must set password", "signInTitle": "Staff sign-in", "signInBody": "Signing in with a staff username? Enter it below.", "signIn": "Sign in", "password": "Password", "otherSignIn": "Sign in with email instead", "changeTitle": "Choose your password", "changeBody": "You signed in with a one-time password. Choose your own to continue.", "newPassword": "New password", "confirmPassword": "Repeat new password", "savePassword": "Save password", "passwordSaved": "Password saved", "errors": {"invalid": "Username or password is incorrect.", "locked": "Too many attempts. Try again in 15 minutes.", "disabled": "This staff account is switched off.", "migration": "Staff usernames are not available yet (database update needed).", "failed": "Something went wrong. Please try again.", "mismatch": "The passwords don't match.", "short": "At least 12 characters.", "long": "At most 72 characters.", "weak": "Use letters and numbers, not repeated characters.", "username": "The password must not contain your username.", "usernameFormat": "Use 3–32 lowercase letters, numbers, dot, dash or underscore.", "usernameReserved": "This username is reserved.", "usernameTaken": "This username is taken."}},
    creatorSearch: "Search by name or user ID",
    creatorFilters: { all: "All", arcade: "Arcade", marketplace: "Marketplace", verified: "Verified" },
    arcadeCount: "{n} in Arcade",
    pageOf: "{from}–{to} of {total}",
    prev: "Previous",
    next: "Next",
    noMatches: "No creators match.",
    confirmVerify: "Verify {name}? Their paid Marketplace listings will become visible.",
    adminSignInCta: "Sign in",
    adminPage: "Admin",
    adminIntro: "Everything you manage in one place. Only you can see this page.",
    adminSignIn: "Sign in with the owner account to open Admin.",
    adminNotOwner: "This page is only for Cravio's owner.",
    adminLoading: "Checking access…",
    adminTabs: { support: "Tickets & reports", staff: "Staff & audit" },
    quickReplies: "Quick replies",
    quickRepliesHint: "Inserts text you can edit before sending",
    filters: { all: "All", overdue: "Overdue", high: "High priority" },
    highPriority: "High priority",
    waiting: "Waiting {age}",
    overdue: "Overdue {age}",
    disableNow: "Disable now",
    confirmDisable: "Disable {name} right now? Their staff access stops on their very next action.",
    disabledNow: "Access disabled",
    summaryTitle: "Last 7 days",
    summary: { opened: "Tickets opened", resolved: "Resolved / closed", reportsHandled: "Reports handled", reportsOpen: "Reports still open", overdue: "Overdue now (24h+)", investigations: "User views opened" },
    summaryNotReady: "Live stats will appear after the pending database update.",
    tabs: { overview: "Overview", showcase: "Showcase", challenges: "Challenges", creators: "Creators", billing: "Billing" },
    openConsole: "Tickets, reports & staff",
    week: "Week of",
    thisWeek: "This week",
    scheduled: "Scheduled",
    builtIn: "Built-in theme",
    theme: "Theme",
    titleLabel: "Title (optional)",
    briefLabel: "Brief (optional)",
    votingOpen: "Voting open",
    edit: "Edit",
    save: "Save",
    cancel: "Cancel",
    saved: "Saved",
    entries: "Entries",
    noEntries: "No entries yet.",
    hide: "Hide",
    show: "Show",
    hidden: "Hidden",
    needsUpdate: "This needs the pending database update.",
    verified: "Verified",
    notVerified: "Not verified",
    verify: "Verify",
    unverify: "Revoke",
    confirmUnverify: "Revoke {name}'s verified badge? Their paid listings will be hidden.",
    listings: "{n} listings",
    paid: "{n} paid",
    noCreators: "No Marketplace creators yet.",
    lookupPlaceholder: "Email or ticket code (CRV-…)",
    lookup: "Look up",
    notFoundUser: "No account found.",
    plan: "Plan",
    free: "Free",
    monthly: "Monthly",
    yearly: "Yearly",
    subscription: "Subscription",
    noSubscription: "No subscription",
    cancelsAtEnd: "Cancels at period end",
    renews: "Renews",
    proUntil: "Pro until",
    bonus: "Bonus credits",
    usedToday: "Used today",
    usedWeek: "This week",
    usedMonth: "This month",
    grantHistory: "Recent compensation",
    noGrants: "No compensation yet.",
    grantTitle: "Compensation credits",
    amount: "Credits",
    reason: "Reason (required)",
    reasonHint: "At least 5 characters. Shown in the audit log.",
    ticketCode: "Ticket code (optional)",
    grant: "Grant credits",
    granted: "Credits granted",
    capLeft: "{n} of {cap} left today",
    uncapped: "Owner: no daily cap",
    capsTitle: "Daily compensation caps",
    capsHint: "Per staff member, per day (UTC). Only you can change these.",
    capSaved: "Cap saved",
    usedOfCap: "{used} used today",
    readOnly: "Read-only",
    errorLabel: "Error",
    contactSupport: "Contact support",
    reportToSupport: "Report to support",
    errors: { cap: "That's more than your remaining daily cap.", reason: "Add a reason of at least 5 characters.", amount: "Enter a whole number from 1 to 500.", self: "You can't do that to your own account.", query: "Enter an email or a ticket code like CRV-1042.", notFound: "Not found.", forbidden: "You don't have access to this.", disabled: "Your staff access has been disabled.", migration: "This needs the pending database update.", failed: "Something went wrong. Please try again.", week: "Pick this week or one of the next 12.", theme: "Pick a theme.", title: "Title: 80 characters at most.", brief: "Brief: 280 characters at most.", guest: "This ticket has no account." },
  },
  he: {
    accounts: {"method": "איך הם מתחברים", "byEmail": "האימייל שלהם", "byUsername": "שם משתמש + סיסמה", "username": "שם משתמש", "usernameHelp": "3–32 אותיות לועזיות קטנות, ספרות, נקודה, מקף או קו תחתון. מתחברים איתו ב-/staff, בלי צורך באימייל.", "tempTitle": "סיסמה חד-פעמית", "tempBody": "מסרו אותה ל-{name} באופן פרטי. היא מוצגת רק עכשיו; בהתחברות הראשונה יש לבחור סיסמה אישית.", "copy": "העתק", "copied": "הועתק", "doneShown": "שמרתי אותה", "newTemp": "סיסמה חד-פעמית חדשה", "confirmNewTemp": "ליצור סיסמה חד-פעמית חדשה עבור {name}? הסיסמה הנוכחית תפסיק לעבוד.", "needsNewPassword": "צריך לקבוע סיסמה", "signInTitle": "כניסת צוות", "signInBody": "מתחברים עם שם משתמש של צוות? הזינו אותו כאן.", "signIn": "התחברות", "password": "סיסמה", "otherSignIn": "התחברות עם אימייל במקום", "changeTitle": "בחרו סיסמה", "changeBody": "התחברתם עם סיסמה חד-פעמית. בחרו סיסמה אישית כדי להמשיך.", "newPassword": "סיסמה חדשה", "confirmPassword": "חזרו על הסיסמה החדשה", "savePassword": "שמירת סיסמה", "passwordSaved": "הסיסמה נשמרה", "errors": {"invalid": "שם המשתמש או הסיסמה שגויים.", "locked": "יותר מדי ניסיונות. נסו שוב בעוד 15 דקות.", "disabled": "חשבון הצוות הזה מושבת.", "migration": "שמות משתמש לצוות עוד לא זמינים (נדרש עדכון מסד נתונים).", "failed": "משהו השתבש. נסו שוב.", "mismatch": "הסיסמאות לא תואמות.", "short": "לפחות 12 תווים.", "long": "עד 72 תווים.", "weak": "השתמשו באותיות ובספרות, בלי תווים חוזרים.", "username": "הסיסמה לא יכולה לכלול את שם המשתמש.", "usernameFormat": "3–32 אותיות לועזיות קטנות, ספרות, נקודה, מקף או קו תחתון.", "usernameReserved": "שם המשתמש הזה שמור.", "usernameTaken": "שם המשתמש הזה תפוס."}},
    creatorSearch: "חיפוש לפי שם או מזהה משתמש",
    creatorFilters: { all: "הכול", arcade: "ארקייד", marketplace: "מרקטפלייס", verified: "מאומתים" },
    arcadeCount: "{n} בארקייד",
    pageOf: "{from}–{to} מתוך {total}",
    prev: "הקודם",
    next: "הבא",
    noMatches: "לא נמצאו יוצרים.",
    confirmVerify: "לאמת את {name}? המוצרים בתשלום שלו/ה במרקטפלייס יוצגו.",
    adminSignInCta: "התחברות",
    adminPage: "ניהול",
    adminIntro: "כל מה שאתם מנהלים במקום אחד. רק אתם רואים את הדף הזה.",
    adminSignIn: "התחברו עם חשבון הבעלים כדי לפתוח את הניהול.",
    adminNotOwner: "הדף הזה מיועד לבעלים של Cravio בלבד.",
    adminLoading: "בודקים הרשאה…",
    adminTabs: { support: "פניות ודיווחים", staff: "צוות ויומן" },
    quickReplies: "תשובות מהירות",
    quickRepliesHint: "מכניס טקסט שאפשר לערוך לפני השליחה",
    filters: { all: "הכול", overdue: "באיחור", high: "עדיפות גבוהה" },
    highPriority: "עדיפות גבוהה",
    waiting: "ממתינה {age}",
    overdue: "באיחור {age}",
    disableNow: "השבתה מיידית",
    confirmDisable: "להשבית את {name} עכשיו? הגישה תיחסם כבר בפעולה הבאה.",
    disabledNow: "הגישה הושבתה",
    summaryTitle: "7 הימים האחרונים",
    summary: { opened: "פניות שנפתחו", resolved: "נפתרו / נסגרו", reportsHandled: "דיווחים שטופלו", reportsOpen: "דיווחים פתוחים", overdue: "באיחור עכשיו (24+ שעות)", investigations: "פתיחות של תצוגת משתמש" },
    summaryNotReady: "הנתונים החיים יופיעו אחרי עדכון מסד הנתונים הממתין.",
    tabs: { overview: "סקירה", showcase: "תצוגה", challenges: "אתגרים", creators: "יוצרים", billing: "חיובים" },
    openConsole: "פניות, דיווחים וצוות",
    week: "שבוע של",
    thisWeek: "השבוע",
    scheduled: "מתוזמן",
    builtIn: "נושא מובנה",
    theme: "נושא",
    titleLabel: "כותרת (לא חובה)",
    briefLabel: "תיאור (לא חובה)",
    votingOpen: "ההצבעה פתוחה",
    edit: "עריכה",
    save: "שמירה",
    cancel: "ביטול",
    saved: "נשמר",
    entries: "השתתפויות",
    noEntries: "עוד אין השתתפויות.",
    hide: "הסתרה",
    show: "הצגה",
    hidden: "מוסתר",
    needsUpdate: "צריך את עדכון מסד הנתונים הממתין.",
    verified: "מאומת",
    notVerified: "לא מאומת",
    verify: "אימות",
    unverify: "ביטול אימות",
    confirmUnverify: "לבטל את תג האימות של {name}? המוצרים בתשלום שלו/ה יוסתרו.",
    listings: "{n} מוצרים",
    paid: "{n} בתשלום",
    noCreators: "עוד אין יוצרים במרקטפלייס.",
    lookupPlaceholder: "אימייל או מספר פנייה (CRV-…)",
    lookup: "חיפוש",
    notFoundUser: "לא נמצא חשבון.",
    plan: "מסלול",
    free: "חינם",
    monthly: "חודשי",
    yearly: "שנתי",
    subscription: "מנוי",
    noSubscription: "אין מנוי",
    cancelsAtEnd: "יבוטל בסוף התקופה",
    renews: "מתחדש",
    proUntil: "Pro עד",
    bonus: "קרדיטי בונוס",
    usedToday: "נוצל היום",
    usedWeek: "השבוע",
    usedMonth: "החודש",
    grantHistory: "פיצויים אחרונים",
    noGrants: "עוד אין פיצויים.",
    grantTitle: "קרדיטי פיצוי",
    amount: "קרדיטים",
    reason: "סיבה (חובה)",
    reasonHint: "לפחות 5 תווים. מופיע ביומן הגישה.",
    ticketCode: "מספר פנייה (לא חובה)",
    grant: "הענקת קרדיטים",
    granted: "הקרדיטים הוענקו",
    capLeft: "נשארו {n} מתוך {cap} היום",
    uncapped: "בעלים: ללא מגבלה יומית",
    capsTitle: "מגבלות פיצוי יומיות",
    capsHint: "לכל איש צוות, ליום (UTC). רק אתם יכולים לשנות.",
    capSaved: "המגבלה נשמרה",
    usedOfCap: "{used} נוצלו היום",
    readOnly: "צפייה בלבד",
    errorLabel: "שגיאה",
    contactSupport: "פנייה לתמיכה",
    reportToSupport: "דיווח לתמיכה",
    errors: { cap: "זה יותר ממה שנשאר לכם במגבלה היומית.", reason: "הוסיפו סיבה של 5 תווים לפחות.", amount: "מספר שלם בין 1 ל-500.", self: "אי אפשר לעשות את זה לחשבון של עצמכם.", query: "הזינו אימייל או מספר פנייה כמו CRV-1042.", notFound: "לא נמצא.", forbidden: "אין לכם גישה לזה.", disabled: "הגישה שלכם כצוות הושבתה.", migration: "צריך את עדכון מסד הנתונים הממתין.", failed: "משהו השתבש. נסו שוב.", week: "בחרו את השבוע הזה או אחד מ-12 הבאים.", theme: "בחרו נושא.", title: "כותרת: עד 80 תווים.", brief: "תיאור: עד 280 תווים.", guest: "לפנייה הזו אין חשבון." },
  },
  ar: {
    accounts: {"method": "طريقة تسجيل الدخول", "byEmail": "بريدهم الخاص", "byUsername": "اسم مستخدم + كلمة مرور", "username": "اسم المستخدم", "usernameHelp": "من 3 إلى 32 حرفًا لاتينيًا صغيرًا أو أرقامًا أو نقطة أو شرطة أو شرطة سفلية. يسجّلون الدخول به في ‎/staff دون بريد.", "tempTitle": "كلمة مرور لمرة واحدة", "tempBody": "أعطها إلى {name} بشكل خاص. تظهر الآن فقط؛ وعليهم اختيار كلمة مرور خاصة عند أول تسجيل دخول.", "copy": "نسخ", "copied": "تم النسخ", "doneShown": "حفظتها", "newTemp": "كلمة مرور جديدة لمرة واحدة", "confirmNewTemp": "إنشاء كلمة مرور جديدة لمرة واحدة لـ {name}؟ ستتوقف كلمة المرور الحالية عن العمل.", "needsNewPassword": "يجب تعيين كلمة مرور", "signInTitle": "دخول الفريق", "signInBody": "تسجّل الدخول باسم مستخدم للفريق؟ أدخله هنا.", "signIn": "تسجيل الدخول", "password": "كلمة المرور", "otherSignIn": "تسجيل الدخول بالبريد بدلًا من ذلك", "changeTitle": "اختر كلمة مرورك", "changeBody": "سجّلت الدخول بكلمة مرور لمرة واحدة. اختر كلمة مرورك للمتابعة.", "newPassword": "كلمة مرور جديدة", "confirmPassword": "أعد كتابة كلمة المرور", "savePassword": "حفظ كلمة المرور", "passwordSaved": "تم حفظ كلمة المرور", "errors": {"invalid": "اسم المستخدم أو كلمة المرور غير صحيحة.", "locked": "محاولات كثيرة. حاول بعد 15 دقيقة.", "disabled": "حساب الفريق هذا معطّل.", "migration": "أسماء مستخدمي الفريق غير متاحة بعد (يلزم تحديث قاعدة البيانات).", "failed": "حدث خطأ. حاول مجددًا.", "mismatch": "كلمتا المرور غير متطابقتين.", "short": "12 حرفًا على الأقل.", "long": "72 حرفًا كحد أقصى.", "weak": "استخدم أحرفًا وأرقامًا دون تكرار.", "username": "يجب ألا تحتوي كلمة المرور على اسم المستخدم.", "usernameFormat": "من 3 إلى 32 حرفًا لاتينيًا صغيرًا أو أرقامًا أو نقطة أو شرطة أو شرطة سفلية.", "usernameReserved": "اسم المستخدم هذا محجوز.", "usernameTaken": "اسم المستخدم هذا مستخدم."}},
    creatorSearch: "ابحث بالاسم أو معرّف المستخدم",
    creatorFilters: { all: "الكل", arcade: "الأركيد", marketplace: "المتجر", verified: "موثّقون" },
    arcadeCount: "{n} في الأركيد",
    pageOf: "{from}–{to} من {total}",
    prev: "السابق",
    next: "التالي",
    noMatches: "لا يوجد مبدعون مطابقون.",
    confirmVerify: "توثيق {name}؟ ستظهر عروضه المدفوعة في المتجر.",
    adminSignInCta: "تسجيل الدخول",
    adminPage: "الإدارة",
    adminIntro: "كل ما تديره في مكان واحد. لا يرى هذه الصفحة أحد سواك.",
    adminSignIn: "سجّل الدخول بحساب المالك لفتح الإدارة.",
    adminNotOwner: "هذه الصفحة لمالك Cravio فقط.",
    adminLoading: "جارٍ التحقق من الصلاحية…",
    adminTabs: { support: "التذاكر والبلاغات", staff: "الفريق والسجل" },
    quickReplies: "ردود سريعة",
    quickRepliesHint: "يُدرج نصًا يمكنك تعديله قبل الإرسال",
    filters: { all: "الكل", overdue: "متأخرة", high: "أولوية عالية" },
    highPriority: "أولوية عالية",
    waiting: "تنتظر {age}",
    overdue: "متأخرة {age}",
    disableNow: "تعطيل فوري",
    confirmDisable: "تعطيل {name} الآن؟ يتوقف وصوله مع إجرائه التالي مباشرة.",
    disabledNow: "تم تعطيل الوصول",
    summaryTitle: "آخر 7 أيام",
    summary: { opened: "تذاكر فُتحت", resolved: "حُلّت / أُغلقت", reportsHandled: "بلاغات عولجت", reportsOpen: "بلاغات ما زالت مفتوحة", overdue: "متأخرة الآن (24+ ساعة)", investigations: "مرات فتح عرض المستخدم" },
    summaryNotReady: "ستظهر الإحصاءات الحية بعد تحديث قاعدة البيانات المعلّق.",
    tabs: { overview: "نظرة عامة", showcase: "الواجهة", challenges: "التحديات", creators: "المبدعون", billing: "الفوترة" },
    openConsole: "التذاكر والبلاغات والفريق",
    week: "أسبوع",
    thisWeek: "هذا الأسبوع",
    scheduled: "مجدول",
    builtIn: "موضوع افتراضي",
    theme: "الموضوع",
    titleLabel: "العنوان (اختياري)",
    briefLabel: "الوصف (اختياري)",
    votingOpen: "التصويت مفتوح",
    edit: "تعديل",
    save: "حفظ",
    cancel: "إلغاء",
    saved: "تم الحفظ",
    entries: "المشاركات",
    noEntries: "لا مشاركات بعد.",
    hide: "إخفاء",
    show: "إظهار",
    hidden: "مخفية",
    needsUpdate: "يتطلب تحديث قاعدة البيانات المعلّق.",
    verified: "موثّق",
    notVerified: "غير موثّق",
    verify: "توثيق",
    unverify: "سحب التوثيق",
    confirmUnverify: "سحب شارة التوثيق من {name}؟ ستُخفى عروضه المدفوعة.",
    listings: "{n} عروض",
    paid: "{n} مدفوعة",
    noCreators: "لا مبدعين في المتجر بعد.",
    lookupPlaceholder: "البريد أو رقم التذكرة (CRV-…)",
    lookup: "بحث",
    notFoundUser: "لم يُعثر على حساب.",
    plan: "الخطة",
    free: "مجانية",
    monthly: "شهري",
    yearly: "سنوي",
    subscription: "الاشتراك",
    noSubscription: "لا اشتراك",
    cancelsAtEnd: "يُلغى بنهاية الفترة",
    renews: "يتجدد",
    proUntil: "Pro حتى",
    bonus: "رصيد إضافي",
    usedToday: "المستخدم اليوم",
    usedWeek: "هذا الأسبوع",
    usedMonth: "هذا الشهر",
    grantHistory: "تعويضات حديثة",
    noGrants: "لا تعويضات بعد.",
    grantTitle: "رصيد التعويض",
    amount: "الرصيد",
    reason: "السبب (مطلوب)",
    reasonHint: "5 أحرف على الأقل. يظهر في سجل الوصول.",
    ticketCode: "رقم التذكرة (اختياري)",
    grant: "منح الرصيد",
    granted: "تم منح الرصيد",
    capLeft: "تبقّى {n} من {cap} اليوم",
    uncapped: "المالك: بلا حد يومي",
    capsTitle: "حدود التعويض اليومية",
    capsHint: "لكل عضو فريق يوميًا (UTC). أنت وحدك من يغيّرها.",
    capSaved: "تم حفظ الحد",
    usedOfCap: "استُخدم {used} اليوم",
    readOnly: "قراءة فقط",
    errorLabel: "خطأ",
    contactSupport: "تواصل مع الدعم",
    reportToSupport: "أبلغ الدعم",
    errors: { cap: "هذا أكثر من المتبقي من حدك اليومي.", reason: "أضف سببًا من 5 أحرف على الأقل.", amount: "أدخل عددًا صحيحًا من 1 إلى 500.", self: "لا يمكنك فعل ذلك لحسابك.", query: "أدخل بريدًا أو رقم تذكرة مثل CRV-1042.", notFound: "غير موجود.", forbidden: "ليس لديك وصول إلى هذا.", disabled: "تم تعطيل وصولك كعضو في الفريق.", migration: "يتطلب تحديث قاعدة البيانات المعلّق.", failed: "حدث خطأ ما. حاول مجددًا.", week: "اختر هذا الأسبوع أو أحد الأسابيع الـ12 القادمة.", theme: "اختر موضوعًا.", title: "العنوان: 80 حرفًا كحد أقصى.", brief: "الوصف: 280 حرفًا كحد أقصى.", guest: "هذه التذكرة بلا حساب." },
  },
  ru: {
    accounts: {"method": "Как входит сотрудник", "byEmail": "Свой email", "byUsername": "Логин + пароль", "username": "Логин", "usernameHelp": "3–32 строчные латинские буквы, цифры, точка, дефис или подчёркивание. Вход на /staff, email не нужен.", "tempTitle": "Одноразовый пароль", "tempBody": "Передайте его {name} лично. Он показан только сейчас; при первом входе нужно задать свой пароль.", "copy": "Копировать", "copied": "Скопировано", "doneShown": "Я сохранил", "newTemp": "Новый одноразовый пароль", "confirmNewTemp": "Создать новый одноразовый пароль для {name}? Текущий пароль перестанет работать.", "needsNewPassword": "Нужно задать пароль", "signInTitle": "Вход для сотрудников", "signInBody": "Входите по логину сотрудника? Введите его ниже.", "signIn": "Войти", "password": "Пароль", "otherSignIn": "Войти по email", "changeTitle": "Задайте пароль", "changeBody": "Вы вошли с одноразовым паролем. Задайте свой, чтобы продолжить.", "newPassword": "Новый пароль", "confirmPassword": "Повторите пароль", "savePassword": "Сохранить пароль", "passwordSaved": "Пароль сохранён", "errors": {"invalid": "Неверный логин или пароль.", "locked": "Слишком много попыток. Попробуйте через 15 минут.", "disabled": "Этот аккаунт сотрудника отключён.", "migration": "Логины сотрудников пока недоступны (нужно обновление базы данных).", "failed": "Что-то пошло не так. Попробуйте ещё раз.", "mismatch": "Пароли не совпадают.", "short": "Не менее 12 символов.", "long": "Не более 72 символов.", "weak": "Используйте буквы и цифры без повторов.", "username": "Пароль не должен содержать логин.", "usernameFormat": "3–32 строчные латинские буквы, цифры, точка, дефис или подчёркивание.", "usernameReserved": "Этот логин зарезервирован.", "usernameTaken": "Этот логин занят."}},
    creatorSearch: "Поиск по имени или ID пользователя",
    creatorFilters: { all: "Все", arcade: "Аркада", marketplace: "Маркетплейс", verified: "Проверенные" },
    arcadeCount: "{n} в аркаде",
    pageOf: "{from}–{to} из {total}",
    prev: "Назад",
    next: "Далее",
    noMatches: "Авторы не найдены.",
    confirmVerify: "Подтвердить {name}? Его платные товары в маркетплейсе станут видны.",
    adminSignInCta: "Войти",
    adminPage: "Админка",
    adminIntro: "Всё, чем вы управляете, в одном месте. Эту страницу видите только вы.",
    adminSignIn: "Войдите в аккаунт владельца, чтобы открыть админку.",
    adminNotOwner: "Эта страница только для владельца Cravio.",
    adminLoading: "Проверяем доступ…",
    adminTabs: { support: "Обращения и жалобы", staff: "Сотрудники и журнал" },
    quickReplies: "Быстрые ответы",
    quickRepliesHint: "Вставляет текст, который можно отредактировать перед отправкой",
    filters: { all: "Все", overdue: "Просрочено", high: "Высокий приоритет" },
    highPriority: "Высокий приоритет",
    waiting: "Ждёт {age}",
    overdue: "Просрочено {age}",
    disableNow: "Отключить сейчас",
    confirmDisable: "Отключить {name} прямо сейчас? Доступ прекратится при следующем же действии.",
    disabledNow: "Доступ отключён",
    summaryTitle: "Последние 7 дней",
    summary: { opened: "Открыто обращений", resolved: "Решено / закрыто", reportsHandled: "Жалоб обработано", reportsOpen: "Жалоб открыто", overdue: "Просрочено сейчас (24ч+)", investigations: "Открытий профиля пользователя" },
    summaryNotReady: "Живая статистика появится после ожидающего обновления базы данных.",
    tabs: { overview: "Обзор", showcase: "Витрина", challenges: "Челленджи", creators: "Авторы", billing: "Биллинг" },
    openConsole: "Обращения, жалобы и сотрудники",
    week: "Неделя с",
    thisWeek: "Эта неделя",
    scheduled: "Запланировано",
    builtIn: "Встроенная тема",
    theme: "Тема",
    titleLabel: "Заголовок (необязательно)",
    briefLabel: "Описание (необязательно)",
    votingOpen: "Голосование открыто",
    edit: "Изменить",
    save: "Сохранить",
    cancel: "Отмена",
    saved: "Сохранено",
    entries: "Заявки",
    noEntries: "Заявок пока нет.",
    hide: "Скрыть",
    show: "Показать",
    hidden: "Скрыта",
    needsUpdate: "Нужно ожидающее обновление базы данных.",
    verified: "Проверен",
    notVerified: "Не проверен",
    verify: "Подтвердить",
    unverify: "Отозвать",
    confirmUnverify: "Отозвать значок проверки у {name}? Его платные товары будут скрыты.",
    listings: "{n} товаров",
    paid: "{n} платных",
    noCreators: "Авторов в маркетплейсе пока нет.",
    lookupPlaceholder: "Email или номер обращения (CRV-…)",
    lookup: "Найти",
    notFoundUser: "Аккаунт не найден.",
    plan: "Тариф",
    free: "Бесплатный",
    monthly: "Помесячно",
    yearly: "Годовой",
    subscription: "Подписка",
    noSubscription: "Нет подписки",
    cancelsAtEnd: "Отменится в конце периода",
    renews: "Продлится",
    proUntil: "Pro до",
    bonus: "Бонусные кредиты",
    usedToday: "Сегодня",
    usedWeek: "За неделю",
    usedMonth: "За месяц",
    grantHistory: "Недавние компенсации",
    noGrants: "Компенсаций пока нет.",
    grantTitle: "Компенсационные кредиты",
    amount: "Кредиты",
    reason: "Причина (обязательно)",
    reasonHint: "Не короче 5 символов. Попадает в журнал доступа.",
    ticketCode: "Номер обращения (необязательно)",
    grant: "Начислить",
    granted: "Кредиты начислены",
    capLeft: "Осталось {n} из {cap} на сегодня",
    uncapped: "Владелец: без дневного лимита",
    capsTitle: "Дневные лимиты компенсаций",
    capsHint: "Для каждого сотрудника, в сутки (UTC). Менять их можете только вы.",
    capSaved: "Лимит сохранён",
    usedOfCap: "Сегодня использовано {used}",
    readOnly: "Только чтение",
    errorLabel: "Ошибка",
    contactSupport: "Написать в поддержку",
    reportToSupport: "Сообщить в поддержку",
    errors: { cap: "Это больше, чем осталось от вашего дневного лимита.", reason: "Укажите причину не короче 5 символов.", amount: "Целое число от 1 до 500.", self: "Нельзя сделать это со своим аккаунтом.", query: "Введите email или номер обращения, например CRV-1042.", notFound: "Не найдено.", forbidden: "У вас нет доступа к этому.", disabled: "Ваш доступ сотрудника отключён.", migration: "Нужно ожидающее обновление базы данных.", failed: "Что-то пошло не так. Попробуйте снова.", week: "Выберите эту неделю или одну из 12 следующих.", theme: "Выберите тему.", title: "Заголовок: не более 80 символов.", brief: "Описание: не более 280 символов.", guest: "У этого обращения нет аккаунта." },
  },
  es: {
    accounts: {"method": "Cómo inicia sesión", "byEmail": "Su propio email", "byUsername": "Usuario + contraseña", "username": "Usuario", "usernameHelp": "3–32 letras minúsculas, números, punto, guion o guion bajo. Inicia sesión en /staff sin necesitar email.", "tempTitle": "Contraseña de un solo uso", "tempBody": "Entrégasela a {name} en privado. Solo se muestra ahora; deberá elegir su propia contraseña al entrar por primera vez.", "copy": "Copiar", "copied": "Copiado", "doneShown": "Ya la guardé", "newTemp": "Nueva contraseña de un solo uso", "confirmNewTemp": "¿Crear una nueva contraseña de un solo uso para {name}? Su contraseña actual dejará de funcionar.", "needsNewPassword": "Debe crear contraseña", "signInTitle": "Acceso del equipo", "signInBody": "¿Entras con un usuario del equipo? Escríbelo aquí.", "signIn": "Iniciar sesión", "password": "Contraseña", "otherSignIn": "Entrar con email", "changeTitle": "Elige tu contraseña", "changeBody": "Entraste con una contraseña de un solo uso. Elige la tuya para continuar.", "newPassword": "Nueva contraseña", "confirmPassword": "Repite la contraseña", "savePassword": "Guardar contraseña", "passwordSaved": "Contraseña guardada", "errors": {"invalid": "Usuario o contraseña incorrectos.", "locked": "Demasiados intentos. Vuelve a intentarlo en 15 minutos.", "disabled": "Esta cuenta del equipo está desactivada.", "migration": "Los usuarios del equipo aún no están disponibles (falta actualizar la base de datos).", "failed": "Algo salió mal. Inténtalo de nuevo.", "mismatch": "Las contraseñas no coinciden.", "short": "Al menos 12 caracteres.", "long": "Como máximo 72 caracteres.", "weak": "Usa letras y números, sin repetir caracteres.", "username": "La contraseña no puede contener tu usuario.", "usernameFormat": "3–32 letras minúsculas, números, punto, guion o guion bajo.", "usernameReserved": "Este usuario está reservado.", "usernameTaken": "Este usuario ya existe."}},
    creatorSearch: "Buscar por nombre o ID de usuario",
    creatorFilters: { all: "Todos", arcade: "Arcade", marketplace: "Marketplace", verified: "Verificados" },
    arcadeCount: "{n} en el Arcade",
    pageOf: "{from}–{to} de {total}",
    prev: "Anterior",
    next: "Siguiente",
    noMatches: "Ningún creador coincide.",
    confirmVerify: "¿Verificar a {name}? Sus artículos de pago del Marketplace se mostrarán.",
    adminSignInCta: "Iniciar sesión",
    adminPage: "Admin",
    adminIntro: "Todo lo que gestionas en un solo lugar. Solo tú puedes ver esta página.",
    adminSignIn: "Inicia sesión con la cuenta del propietario para abrir Admin.",
    adminNotOwner: "Esta página es solo para el propietario de Cravio.",
    adminLoading: "Comprobando acceso…",
    adminTabs: { support: "Tickets y reportes", staff: "Equipo y registro" },
    quickReplies: "Respuestas rápidas",
    quickRepliesHint: "Inserta texto que puedes editar antes de enviar",
    filters: { all: "Todos", overdue: "Atrasados", high: "Prioridad alta" },
    highPriority: "Prioridad alta",
    waiting: "Esperando {age}",
    overdue: "Atrasado {age}",
    disableNow: "Desactivar ya",
    confirmDisable: "¿Desactivar a {name} ahora mismo? Su acceso se corta en su próxima acción.",
    disabledNow: "Acceso desactivado",
    summaryTitle: "Últimos 7 días",
    summary: { opened: "Tickets abiertos", resolved: "Resueltos / cerrados", reportsHandled: "Reportes gestionados", reportsOpen: "Reportes aún abiertos", overdue: "Atrasados ahora (24h+)", investigations: "Vistas de usuario abiertas" },
    summaryNotReady: "Las estadísticas en vivo aparecerán tras la actualización pendiente de la base de datos.",
    tabs: { overview: "Resumen", showcase: "Escaparate", challenges: "Retos", creators: "Creadores", billing: "Facturación" },
    openConsole: "Tickets, reportes y equipo",
    week: "Semana del",
    thisWeek: "Esta semana",
    scheduled: "Programado",
    builtIn: "Tema predeterminado",
    theme: "Tema",
    titleLabel: "Título (opcional)",
    briefLabel: "Descripción (opcional)",
    votingOpen: "Votación abierta",
    edit: "Editar",
    save: "Guardar",
    cancel: "Cancelar",
    saved: "Guardado",
    entries: "Participaciones",
    noEntries: "Aún no hay participaciones.",
    hide: "Ocultar",
    show: "Mostrar",
    hidden: "Oculta",
    needsUpdate: "Necesita la actualización pendiente de la base de datos.",
    verified: "Verificado",
    notVerified: "Sin verificar",
    verify: "Verificar",
    unverify: "Revocar",
    confirmUnverify: "¿Revocar la insignia de verificado de {name}? Sus artículos de pago se ocultarán.",
    listings: "{n} artículos",
    paid: "{n} de pago",
    noCreators: "Aún no hay creadores en el Marketplace.",
    lookupPlaceholder: "Email o código de ticket (CRV-…)",
    lookup: "Buscar",
    notFoundUser: "No se encontró la cuenta.",
    plan: "Plan",
    free: "Gratis",
    monthly: "Mensual",
    yearly: "Anual",
    subscription: "Suscripción",
    noSubscription: "Sin suscripción",
    cancelsAtEnd: "Se cancela al final del periodo",
    renews: "Se renueva",
    proUntil: "Pro hasta",
    bonus: "Créditos extra",
    usedToday: "Usado hoy",
    usedWeek: "Esta semana",
    usedMonth: "Este mes",
    grantHistory: "Compensaciones recientes",
    noGrants: "Aún no hay compensaciones.",
    grantTitle: "Créditos de compensación",
    amount: "Créditos",
    reason: "Motivo (obligatorio)",
    reasonHint: "Al menos 5 caracteres. Aparece en el registro de accesos.",
    ticketCode: "Código de ticket (opcional)",
    grant: "Otorgar créditos",
    granted: "Créditos otorgados",
    capLeft: "Quedan {n} de {cap} hoy",
    uncapped: "Propietario: sin tope diario",
    capsTitle: "Topes diarios de compensación",
    capsHint: "Por miembro del equipo y día (UTC). Solo tú puedes cambiarlos.",
    capSaved: "Tope guardado",
    usedOfCap: "{used} usados hoy",
    readOnly: "Solo lectura",
    errorLabel: "Error",
    contactSupport: "Contactar con soporte",
    reportToSupport: "Informar al soporte",
    errors: { cap: "Es más de lo que te queda de tu tope diario.", reason: "Añade un motivo de al menos 5 caracteres.", amount: "Un número entero de 1 a 500.", self: "No puedes hacerlo con tu propia cuenta.", query: "Escribe un email o un código de ticket como CRV-1042.", notFound: "No encontrado.", forbidden: "No tienes acceso a esto.", disabled: "Tu acceso de equipo fue desactivado.", migration: "Necesita la actualización pendiente de la base de datos.", failed: "Algo salió mal. Inténtalo de nuevo.", week: "Elige esta semana o una de las próximas 12.", theme: "Elige un tema.", title: "Título: 80 caracteres como máximo.", brief: "Descripción: 280 caracteres como máximo.", guest: "Este ticket no tiene cuenta." },
  },
});

/** A server error code as a sentence (never database text). */
export function opsErrorText(c: OpsCopy, e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === "string" ? e : "";
  return m in c.errors ? c.errors[m as OpsError] : c.errors.failed;
}
