// Privacy, Terms and Support: the one support address and the text of the three pages.
import { localized } from "@/lib/langs";

/** The only place the support address is written. */
export const SUPPORT_EMAIL = "supportcravio@gmail.com";
export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}`;

/** When the Privacy Policy and Terms last changed (shown on both pages). */
export const LEGAL_UPDATED = "2026-12-28";

export const LEGAL_PATHS = { privacy: "/privacy", terms: "/terms", support: "/support" } as const;

export type LegalSection = { h: string; p: string[] };
export type FaqItem = { q: string; a: string };

export type LegalCopy = {
  privacy: string;
  terms: string;
  support: string;
  updated: string;
  back: string;
  privacyIntro: string;
  privacySections: LegalSection[];
  termsIntro: string;
  termsSections: LegalSection[];
  supportIntro: string;
  faqTitle: string;
  faq: FaqItem[];
  contactTitle: string;
  contactBody: string;
  copy: string;
  copied: string;
  email: string;
  /** With {terms} and {privacy} where the two links go. */
  legalNote: string;
  report: string;
};

export const LEGAL_COPY = localized<LegalCopy>({
  en: {
    privacy: "Privacy Policy",
    terms: "Terms of Service",
    support: "Support",
    updated: "Last updated",
    back: "Back to Cravio",
    privacyIntro:
      "This policy explains what Cravio collects when you use it, why, and the choices you have. We keep it short and plain.",
    privacySections: [
      { h: "What we collect", p: ["Your account details: email address, display name and, if you sign in with Google or GitHub, the basic profile that provider shares.", "What you create: your prompts, creations, versions, Advisory conversations and files you attach.", "Usage and technical data needed to run the service, such as credit usage, error reports and basic device information."] },
      { h: "How we use it", p: ["To run Cravio: build your creations, save your work, sync your settings and keep your account secure.", "To prevent abuse, enforce limits and keep the service reliable.", "We never sell your personal data."] },
      { h: "AI processing", p: ["Your prompts, attachments and conversations are sent to AI providers to generate answers and creations. They are used only to provide the service to you."] },
      { h: "What is public", p: ["Only what you choose to publish or share: a published creation's name, description, code and your creator name. Your private conversations, prompt history and unpublished work stay private."] },
      { h: "Payments", p: ["Payments are handled by Stripe. Cravio never sees or stores your full card number."] },
      { h: "Support access", p: ["When you open a support request, authorized Cravio support staff may review your creations, prompts and credit usage, solely in read-only mode and only to resolve that request. They can't change your work or sign in as you, and every access is logged."] },
      { h: "Cookies and local storage", p: ["We use cookies and your browser's storage to keep you signed in and remember preferences. You can manage optional choices in the cookie banner."] },
      { h: "Your choices", p: ["You can edit your profile, turn off chat saving, export your work, and delete your account at any time from Settings. Deleting your account removes your creations and profile data."] },
      { h: "Contact", p: ["Questions about privacy? Email us at the address on the Support page."] },
    ],
    termsIntro: "By using Cravio you agree to these terms. Please read them; they are written to be clear.",
    termsSections: [
      { h: "Your account", p: ["You are responsible for your account and for keeping your password safe. You must be old enough to use online services in your country."] },
      { h: "Your content", p: ["You own what you create with Cravio. You give us the permission we need to store, process and display it to provide the service (for example, showing a creation you publish)."] },
      { h: "Acceptable use", p: ["Don't use Cravio to create or share content that is illegal, harmful, hateful, sexual involving minors, deceptive (scams, phishing, impersonation) or that infringes others' rights.", "Don't try to break, overload or misuse the service, or get around limits and security."] },
      { h: "Publishing and remixing", p: ["When you publish a creation, others can play it and, unless you lock it, remix it. Only publish what you have the right to share."] },
      { h: "Plans and payments", p: ["Paid plans renew automatically until you cancel. You can cancel any time from Settings; your plan stays active until the end of the paid period. Prices are shown before you pay."] },
      { h: "Reports and removal", p: ["You can report content that breaks these rules. We may remove content or suspend accounts that do."] },
      { h: "AI output", p: ["AI can make mistakes. Check important results before relying on them. Cravio is provided \"as is\", without warranties, to the extent the law allows."] },
      { h: "Changes", p: ["We may update these terms. If changes are significant, we'll let you know in the app."] },
    ],
    supportIntro: "Answers to common questions, and a direct way to reach us.",
    faqTitle: "Frequently asked questions",
    faq: [
      { q: "How do credits work?", a: "Every account gets free daily credits. Building and some tools use credits; Advisory chat is free within fair-use limits. Paid plans add weekly and monthly credits." },
      { q: "How do I cancel my subscription?", a: "Open Settings → Usage → Manage subscription. Your plan stays active until the end of the period you paid for." },
      { q: "I forgot my password.", a: "On the sign-in page, choose \"Forgot password?\" and we'll email you a reset link." },
      { q: "How do I publish or unpublish a creation?", a: "Open the creation and use Publish. From the same window you can unpublish it at any time." },
      { q: "How do I report something?", a: "Use the Report option on a creation, a shared link, an Arcade game or a Marketplace item. You can also email us." },
      { q: "How do I delete my account?", a: "Settings → Security → Delete account. Any active subscription is cancelled first." },
    ],
    contactTitle: "Contact support",
    contactBody: "Write to us and we'll get back to you by email. Include the link to the creation if your question is about one.",
    copy: "Copy",
    copied: "Email copied",
    email: "Send an email",
    legalNote: "By continuing you agree to the {terms} and the {privacy}.",
    report: "Report",
  },
  he: {
    privacy: "מדיניות פרטיות",
    terms: "תנאי שימוש",
    support: "תמיכה",
    updated: "עודכן לאחרונה",
    back: "חזרה ל-Cravio",
    privacyIntro: "המדיניות מסבירה מה Cravio אוסף כשאתם משתמשים בו, למה, ואילו אפשרויות יש לכם. בקצרה ובפשטות.",
    privacySections: [
      { h: "מה אנחנו אוספים", p: ["פרטי החשבון: כתובת מייל, שם תצוגה, ואם נכנסתם עם Google או GitHub – הפרופיל הבסיסי שהם משתפים.", "מה שאתם יוצרים: הבקשות, היצירות, הגרסאות, שיחות הייעוץ והקבצים שצירפתם.", "נתוני שימוש ונתונים טכניים שנחוצים להפעלת השירות, כמו שימוש בקרדיטים, דיווחי שגיאות ומידע בסיסי על המכשיר."] },
      { h: "איך אנחנו משתמשים בזה", p: ["כדי להפעיל את Cravio: לבנות את היצירות, לשמור את העבודה, לסנכרן הגדרות ולשמור על אבטחת החשבון.", "כדי למנוע שימוש לרעה, לאכוף מגבלות ולשמור על שירות יציב.", "אנחנו אף פעם לא מוכרים את המידע האישי שלכם."] },
      { h: "עיבוד בבינה מלאכותית", p: ["הבקשות, הקבצים והשיחות נשלחים לספקי AI כדי ליצור תשובות ויצירות, ומשמשים רק כדי לתת לכם את השירות."] },
      { h: "מה ציבורי", p: ["רק מה שבחרתם לפרסם או לשתף: שם היצירה, התיאור, הקוד ושם היוצר. השיחות הפרטיות, היסטוריית הבקשות ועבודות שלא פורסמו נשארות פרטיות."] },
      { h: "תשלומים", p: ["התשלומים מתבצעים דרך Stripe. Cravio לא רואה ולא שומר את מספר הכרטיס המלא."] },
      { h: "גישת צוות התמיכה", p: ["כשאתם פותחים פנייה לתמיכה, אנשי צוות מורשים של Cravio עשויים לעיין ביצירות, בפרומפטים ובשימוש בקרדיטים שלכם, במצב צפייה בלבד ורק כדי לטפל בפנייה. הם לא יכולים לשנות את העבודה שלכם או להתחבר בשמכם, וכל גישה נרשמת ביומן."] },
      { h: "עוגיות ואחסון מקומי", p: ["אנחנו משתמשים בעוגיות ובאחסון הדפדפן כדי לשמור אתכם מחוברים ולזכור העדפות. אפשר לנהל את האפשרויות הלא-חיוניות בבאנר העוגיות."] },
      { h: "הבחירות שלכם", p: ["אפשר לערוך את הפרופיל, לכבות שמירת שיחות, לייצא את העבודה ולמחוק את החשבון בכל עת מההגדרות. מחיקת החשבון מוחקת את היצירות ונתוני הפרופיל."] },
      { h: "יצירת קשר", p: ["שאלות על פרטיות? כתבו לנו לכתובת שבעמוד התמיכה."] },
    ],
    termsIntro: "השימוש ב-Cravio מהווה הסכמה לתנאים האלה. כתבנו אותם בצורה ברורה – כדאי לקרוא.",
    termsSections: [
      { h: "החשבון שלכם", p: ["אתם אחראים לחשבון ולשמירה על הסיסמה. עליכם להיות בגיל שמותר בו להשתמש בשירותים מקוונים במדינה שלכם."] },
      { h: "התוכן שלכם", p: ["מה שאתם יוצרים ב-Cravio שייך לכם. אתם נותנים לנו את ההרשאה הדרושה לאחסן, לעבד ולהציג אותו כדי לספק את השירות (למשל, להציג יצירה שפרסמתם)."] },
      { h: "שימוש מותר", p: ["אין להשתמש ב-Cravio ליצירה או שיתוף של תוכן לא חוקי, מזיק, שנאה, תוכן מיני הקשור לקטינים, הטעיה (הונאות, פישינג, התחזות) או הפרת זכויות של אחרים.", "אין לנסות לשבש, להעמיס או לנצל את השירות, או לעקוף מגבלות ואבטחה."] },
      { h: "פרסום ורמיקס", p: ["כשמפרסמים יצירה, אחרים יכולים לשחק בה, ואם לא נעלתם אותה – גם לעשות לה רמיקס. פרסמו רק מה שמותר לכם לשתף."] },
      { h: "מסלולים ותשלומים", p: ["מסלול בתשלום מתחדש אוטומטית עד הביטול. אפשר לבטל בכל עת מההגדרות; המסלול נשאר פעיל עד סוף התקופה ששולמה. המחיר מוצג לפני התשלום."] },
      { h: "דיווחים והסרה", p: ["אפשר לדווח על תוכן שמפר את הכללים. אנחנו רשאים להסיר תוכן כזה או להשעות חשבונות."] },
      { h: "תוצרי AI", p: ["בינה מלאכותית עלולה לטעות. בדקו תוצאות חשובות לפני שמסתמכים עליהן. Cravio ניתן \"כמות שהוא\", ללא אחריות, ככל שהחוק מתיר."] },
      { h: "שינויים", p: ["ייתכן שנעדכן את התנאים. אם השינויים משמעותיים, נעדכן אתכם באפליקציה."] },
    ],
    supportIntro: "תשובות לשאלות נפוצות, ודרך ישירה לפנות אלינו.",
    faqTitle: "שאלות נפוצות",
    faq: [
      { q: "איך עובדים הקרדיטים?", a: "כל חשבון מקבל קרדיטים חינמיים יומיים. בנייה וחלק מהכלים משתמשים בקרדיטים; צ'אט הייעוץ חינמי במסגרת שימוש הוגן. מסלולים בתשלום מוסיפים קרדיטים שבועיים וחודשיים." },
      { q: "איך מבטלים מנוי?", a: "הגדרות ← שימוש ← ניהול המנוי. המסלול נשאר פעיל עד סוף התקופה ששולמה." },
      { q: "שכחתי סיסמה.", a: "בעמוד ההתחברות בחרו \"שכחתם סיסמה?\" ונשלח לכם קישור לאיפוס." },
      { q: "איך מפרסמים יצירה או מבטלים פרסום?", a: "פתחו את היצירה ובחרו פרסום. מאותו חלון אפשר לבטל את הפרסום בכל עת." },
      { q: "איך מדווחים על משהו?", a: "השתמשו באפשרות הדיווח ביצירה, בקישור שיתוף, במשחק בארקייד או בפריט במרקטפלייס. אפשר גם לכתוב לנו במייל." },
      { q: "איך מוחקים את החשבון?", a: "הגדרות ← אבטחה ← מחיקת חשבון. מנוי פעיל מבוטל קודם." },
    ],
    contactTitle: "פנייה לתמיכה",
    contactBody: "כתבו לנו ונחזור אליכם במייל. אם השאלה על יצירה מסוימת, צרפו את הקישור אליה.",
    copy: "העתקה",
    copied: "המייל הועתק",
    email: "שליחת מייל",
    legalNote: "בהמשך אתם מסכימים ל{terms} ול{privacy}.",
    report: "דיווח",
  },
  ar: {
    privacy: "سياسة الخصوصية",
    terms: "شروط الخدمة",
    support: "الدعم",
    updated: "آخر تحديث",
    back: "العودة إلى Cravio",
    privacyIntro: "توضّح هذه السياسة ما يجمعه Cravio عند استخدامك له، ولماذا، وما الخيارات المتاحة لك. باختصار ووضوح.",
    privacySections: [
      { h: "ما الذي نجمعه", p: ["بيانات حسابك: البريد الإلكتروني واسم العرض، وإذا سجّلت الدخول عبر Google أو GitHub فالملف الأساسي الذي يشاركه.", "ما تصنعه: طلباتك وإبداعاتك ونسخها ومحادثات الاستشارة والملفات التي ترفقها.", "بيانات الاستخدام والبيانات التقنية اللازمة لتشغيل الخدمة، مثل استهلاك الرصيد وتقارير الأخطاء ومعلومات الجهاز الأساسية."] },
      { h: "كيف نستخدمها", p: ["لتشغيل Cravio: بناء إبداعاتك وحفظ عملك ومزامنة إعداداتك وحماية حسابك.", "لمنع إساءة الاستخدام وتطبيق الحدود والحفاظ على استقرار الخدمة.", "لا نبيع بياناتك الشخصية أبدًا."] },
      { h: "المعالجة بالذكاء الاصطناعي", p: ["تُرسل طلباتك ومرفقاتك ومحادثاتك إلى مزوّدي الذكاء الاصطناعي لإنشاء الإجابات والإبداعات، وتُستخدم فقط لتقديم الخدمة لك."] },
      { h: "ما هو عام", p: ["فقط ما تختار نشره أو مشاركته: اسم الإبداع المنشور ووصفه وكوده واسمك كصانع. تبقى محادثاتك الخاصة وسجل طلباتك وأعمالك غير المنشورة خاصة."] },
      { h: "المدفوعات", p: ["تتم المدفوعات عبر Stripe. لا يرى Cravio رقم بطاقتك الكامل ولا يخزّنه."] },
      { h: "وصول فريق الدعم", p: ["عند فتح طلب دعم، قد يطّلع موظفو دعم Cravio المخوّلون على إبداعاتك وطلباتك واستهلاكك للرصيد، في وضع القراءة فقط ولغرض حل ذلك الطلب فقط. لا يمكنهم تعديل عملك أو الدخول باسمك، وكل وصول يُسجَّل."] },
      { h: "ملفات تعريف الارتباط والتخزين المحلي", p: ["نستخدم ملفات تعريف الارتباط وتخزين المتصفح لإبقائك مسجّلًا وتذكّر تفضيلاتك. يمكنك إدارة الخيارات الاختيارية من شريط ملفات تعريف الارتباط."] },
      { h: "خياراتك", p: ["يمكنك تعديل ملفك وإيقاف حفظ المحادثات وتصدير عملك وحذف حسابك في أي وقت من الإعدادات. حذف الحساب يزيل إبداعاتك وبيانات ملفك."] },
      { h: "التواصل", p: ["أسئلة حول الخصوصية؟ راسلنا على العنوان في صفحة الدعم."] },
    ],
    termsIntro: "باستخدامك Cravio فإنك توافق على هذه الشروط. كتبناها بوضوح، فاقرأها من فضلك.",
    termsSections: [
      { h: "حسابك", p: ["أنت مسؤول عن حسابك وعن حماية كلمة المرور. يجب أن تكون في السن المسموح بها لاستخدام الخدمات عبر الإنترنت في بلدك."] },
      { h: "محتواك", p: ["ما تصنعه في Cravio ملكك. تمنحنا الإذن اللازم لتخزينه ومعالجته وعرضه لتقديم الخدمة (مثل عرض إبداع تنشره)."] },
      { h: "الاستخدام المقبول", p: ["لا تستخدم Cravio لإنشاء أو مشاركة محتوى غير قانوني أو ضار أو يحض على الكراهية أو جنسي يتعلق بالقاصرين أو مضلل (احتيال، تصيّد، انتحال) أو ينتهك حقوق الآخرين.", "لا تحاول تعطيل الخدمة أو إثقالها أو إساءة استخدامها أو تجاوز الحدود والحماية."] },
      { h: "النشر والريمكس", p: ["عند نشر إبداع يمكن للآخرين اللعب به، وما لم تقفله يمكنهم عمل ريمكس له. انشر فقط ما يحق لك مشاركته."] },
      { h: "الخطط والمدفوعات", p: ["تتجدد الخطط المدفوعة تلقائيًا حتى تلغيها. يمكنك الإلغاء في أي وقت من الإعدادات، وتبقى خطتك فعّالة حتى نهاية الفترة المدفوعة. يظهر السعر قبل الدفع."] },
      { h: "البلاغات والإزالة", p: ["يمكنك الإبلاغ عن محتوى يخالف هذه القواعد. قد نزيل هذا المحتوى أو نعلّق الحسابات المخالفة."] },
      { h: "مخرجات الذكاء الاصطناعي", p: ["قد يخطئ الذكاء الاصطناعي. تحقّق من النتائج المهمة قبل الاعتماد عليها. يُقدَّم Cravio \"كما هو\" دون ضمانات بالقدر الذي يسمح به القانون."] },
      { h: "التغييرات", p: ["قد نحدّث هذه الشروط. إذا كانت التغييرات جوهرية فسنخبرك داخل التطبيق."] },
    ],
    supportIntro: "إجابات عن الأسئلة الشائعة، وطريقة مباشرة للتواصل معنا.",
    faqTitle: "الأسئلة الشائعة",
    faq: [
      { q: "كيف يعمل الرصيد؟", a: "يحصل كل حساب على رصيد يومي مجاني. يستهلك البناء وبعض الأدوات الرصيد؛ محادثة الاستشارة مجانية ضمن حدود الاستخدام العادل. تضيف الخطط المدفوعة رصيدًا أسبوعيًا وشهريًا." },
      { q: "كيف ألغي اشتراكي؟", a: "افتح الإعدادات ← الاستخدام ← إدارة الاشتراك. تبقى خطتك فعّالة حتى نهاية الفترة المدفوعة." },
      { q: "نسيت كلمة المرور.", a: "في صفحة تسجيل الدخول اختر \"نسيت كلمة المرور؟\" وسنرسل لك رابطًا لإعادة التعيين." },
      { q: "كيف أنشر إبداعًا أو ألغي نشره؟", a: "افتح الإبداع واستخدم النشر. من النافذة نفسها يمكنك إلغاء النشر في أي وقت." },
      { q: "كيف أبلغ عن شيء؟", a: "استخدم خيار الإبلاغ في الإبداع أو رابط المشاركة أو لعبة الأركيد أو عنصر المتجر. يمكنك أيضًا مراسلتنا بالبريد." },
      { q: "كيف أحذف حسابي؟", a: "الإعدادات ← الأمان ← حذف الحساب. يُلغى أي اشتراك فعّال أولًا." },
    ],
    contactTitle: "التواصل مع الدعم",
    contactBody: "راسلنا وسنرد عليك بالبريد. أرفق رابط الإبداع إذا كان سؤالك عنه.",
    copy: "نسخ",
    copied: "تم نسخ البريد",
    email: "إرسال بريد",
    legalNote: "بالمتابعة فإنك توافق على {terms} و{privacy}.",
    report: "إبلاغ",
  },
  ru: {
    privacy: "Политика конфиденциальности",
    terms: "Условия использования",
    support: "Поддержка",
    updated: "Обновлено",
    back: "Вернуться в Cravio",
    privacyIntro: "Здесь коротко и просто объясняется, какие данные собирает Cravio, зачем и какой у вас есть выбор.",
    privacySections: [
      { h: "Что мы собираем", p: ["Данные аккаунта: email, отображаемое имя и, если вы входите через Google или GitHub, базовый профиль от этого сервиса.", "То, что вы создаёте: запросы, творения, версии, беседы в Консультанте и прикреплённые файлы.", "Данные об использовании и технические данные, нужные для работы сервиса: расход кредитов, отчёты об ошибках и базовые сведения об устройстве."] },
      { h: "Как мы их используем", p: ["Чтобы Cravio работал: создавал ваши проекты, сохранял работу, синхронизировал настройки и защищал аккаунт.", "Чтобы предотвращать злоупотребления, соблюдать лимиты и поддерживать надёжность сервиса.", "Мы никогда не продаём ваши персональные данные."] },
      { h: "Обработка ИИ", p: ["Ваши запросы, вложения и беседы отправляются поставщикам ИИ для создания ответов и проектов и используются только для оказания вам услуги."] },
      { h: "Что публично", p: ["Только то, что вы сами публикуете или которым делитесь: название, описание и код опубликованного творения и ваше имя автора. Личные беседы, история запросов и неопубликованные работы остаются приватными."] },
      { h: "Платежи", p: ["Платежи обрабатывает Stripe. Cravio не видит и не хранит полный номер вашей карты."] },
      { h: "Доступ поддержки", p: ["Когда вы создаёте обращение, уполномоченные сотрудники поддержки Cravio могут просматривать ваши работы, запросы и расход кредитов — только в режиме чтения и только для решения этого обращения. Они не могут менять вашу работу или входить от вашего имени, и каждый доступ записывается в журнал."] },
      { h: "Cookie и локальное хранилище", p: ["Мы используем cookie и хранилище браузера, чтобы вы оставались в аккаунте и настройки сохранялись. Необязательные параметры можно настроить в баннере cookie."] },
      { h: "Ваш выбор", p: ["Вы можете в любой момент изменить профиль, отключить сохранение бесед, экспортировать работы и удалить аккаунт в Настройках. Удаление аккаунта удаляет ваши творения и данные профиля."] },
      { h: "Связь", p: ["Вопросы о конфиденциальности? Напишите нам на адрес со страницы Поддержки."] },
    ],
    termsIntro: "Пользуясь Cravio, вы соглашаетесь с этими условиями. Мы постарались написать их понятно.",
    termsSections: [
      { h: "Ваш аккаунт", p: ["Вы отвечаете за свой аккаунт и сохранность пароля. Вы должны достичь возраста, с которого в вашей стране разрешено пользоваться онлайн-сервисами."] },
      { h: "Ваш контент", p: ["То, что вы создаёте в Cravio, принадлежит вам. Вы даёте нам право хранить, обрабатывать и показывать это в объёме, нужном для работы сервиса (например, показывать опубликованное творение)."] },
      { h: "Допустимое использование", p: ["Нельзя создавать или распространять незаконный, вредный, разжигающий ненависть контент, сексуальный контент с участием несовершеннолетних, обман (мошенничество, фишинг, выдача себя за другого) или контент, нарушающий чужие права.", "Нельзя пытаться сломать, перегрузить сервис, злоупотреблять им или обходить лимиты и защиту."] },
      { h: "Публикация и ремиксы", p: ["Опубликованное творение могут запускать другие, а если вы его не заблокировали — и делать ремиксы. Публикуйте только то, чем вправе делиться."] },
      { h: "Тарифы и платежи", p: ["Платные тарифы продлеваются автоматически, пока вы их не отмените. Отменить можно в любой момент в Настройках; тариф действует до конца оплаченного периода. Цена показывается до оплаты."] },
      { h: "Жалобы и удаление", p: ["Вы можете пожаловаться на контент, нарушающий правила. Мы можем удалить такой контент или приостановить аккаунты."] },
      { h: "Результаты ИИ", p: ["ИИ может ошибаться. Проверяйте важные результаты, прежде чем на них полагаться. Cravio предоставляется «как есть», без гарантий, в пределах, допустимых законом."] },
      { h: "Изменения", p: ["Мы можем обновлять условия. О существенных изменениях мы сообщим в приложении."] },
    ],
    supportIntro: "Ответы на частые вопросы и прямой способ связаться с нами.",
    faqTitle: "Частые вопросы",
    faq: [
      { q: "Как работают кредиты?", a: "Каждый аккаунт получает бесплатные ежедневные кредиты. Создание и некоторые инструменты расходуют кредиты; Консультант бесплатен в пределах разумного использования. Платные тарифы добавляют недельные и месячные кредиты." },
      { q: "Как отменить подписку?", a: "Настройки → Использование → Управление подпиской. Тариф действует до конца оплаченного периода." },
      { q: "Я забыл пароль.", a: "На странице входа нажмите «Забыли пароль?», и мы пришлём ссылку для сброса." },
      { q: "Как опубликовать творение или снять с публикации?", a: "Откройте творение и нажмите «Опубликовать». В том же окне публикацию можно снять в любой момент." },
      { q: "Как пожаловаться?", a: "Используйте пункт «Пожаловаться» у творения, ссылки, игры в Аркаде или товара на Маркетплейсе. Можно также написать нам." },
      { q: "Как удалить аккаунт?", a: "Настройки → Безопасность → Удалить аккаунт. Активная подписка сначала отменяется." },
    ],
    contactTitle: "Связаться с поддержкой",
    contactBody: "Напишите нам, и мы ответим по email. Если вопрос о конкретном творении, приложите ссылку на него.",
    copy: "Копировать",
    copied: "Адрес скопирован",
    email: "Написать письмо",
    legalNote: "Продолжая, вы принимаете {terms} и {privacy}.",
    report: "Пожаловаться",
  },
  es: {
    privacy: "Política de privacidad",
    terms: "Términos del servicio",
    support: "Soporte",
    updated: "Última actualización",
    back: "Volver a Cravio",
    privacyIntro: "Esta política explica qué recoge Cravio cuando lo usas, para qué y qué opciones tienes. Breve y claro.",
    privacySections: [
      { h: "Qué recogemos", p: ["Datos de tu cuenta: correo electrónico, nombre visible y, si entras con Google o GitHub, el perfil básico que comparten.", "Lo que creas: tus peticiones, creaciones, versiones, conversaciones del Asesor y archivos adjuntos.", "Datos de uso y técnicos necesarios para el servicio, como el consumo de créditos, informes de errores e información básica del dispositivo."] },
      { h: "Cómo lo usamos", p: ["Para que Cravio funcione: crear tus proyectos, guardar tu trabajo, sincronizar tus ajustes y proteger tu cuenta.", "Para evitar abusos, aplicar límites y mantener el servicio estable.", "Nunca vendemos tus datos personales."] },
      { h: "Procesamiento con IA", p: ["Tus peticiones, adjuntos y conversaciones se envían a proveedores de IA para generar respuestas y creaciones, y solo se usan para darte el servicio."] },
      { h: "Qué es público", p: ["Solo lo que decides publicar o compartir: el nombre, la descripción y el código de una creación publicada y tu nombre de creador. Tus conversaciones privadas, tu historial de peticiones y lo no publicado siguen siendo privados."] },
      { h: "Pagos", p: ["Los pagos los gestiona Stripe. Cravio nunca ve ni guarda el número completo de tu tarjeta."] },
      { h: "Acceso del soporte", p: ["Cuando abres una solicitud de soporte, el personal autorizado de soporte de Cravio puede revisar tus creaciones, prompts y uso de créditos, solo en modo de lectura y únicamente para resolver esa solicitud. No puede cambiar tu trabajo ni iniciar sesión como tú, y cada acceso queda registrado."] },
      { h: "Cookies y almacenamiento local", p: ["Usamos cookies y el almacenamiento del navegador para mantener tu sesión y recordar tus preferencias. Puedes gestionar las opciones opcionales en el aviso de cookies."] },
      { h: "Tus opciones", p: ["Puedes editar tu perfil, desactivar el guardado de chats, exportar tu trabajo y eliminar tu cuenta cuando quieras desde Ajustes. Eliminar la cuenta borra tus creaciones y datos de perfil."] },
      { h: "Contacto", p: ["¿Preguntas sobre privacidad? Escríbenos a la dirección de la página de Soporte."] },
    ],
    termsIntro: "Al usar Cravio aceptas estos términos. Los escribimos para que sean claros; léelos, por favor.",
    termsSections: [
      { h: "Tu cuenta", p: ["Eres responsable de tu cuenta y de proteger tu contraseña. Debes tener la edad necesaria para usar servicios en línea en tu país."] },
      { h: "Tu contenido", p: ["Lo que creas con Cravio es tuyo. Nos das el permiso necesario para guardarlo, procesarlo y mostrarlo para prestar el servicio (por ejemplo, mostrar una creación que publicas)."] },
      { h: "Uso aceptable", p: ["No uses Cravio para crear o compartir contenido ilegal, dañino, de odio, sexual que involucre a menores, engañoso (estafas, phishing, suplantación) o que infrinja derechos de otros.", "No intentes romper, sobrecargar o abusar del servicio, ni saltarte límites o medidas de seguridad."] },
      { h: "Publicar y remezclar", p: ["Cuando publicas una creación, otros pueden jugarla y, si no la bloqueas, remezclarla. Publica solo lo que tengas derecho a compartir."] },
      { h: "Planes y pagos", p: ["Los planes de pago se renuevan automáticamente hasta que los canceles. Puedes cancelar cuando quieras desde Ajustes; el plan sigue activo hasta el final del periodo pagado. El precio se muestra antes de pagar."] },
      { h: "Denuncias y retirada", p: ["Puedes denunciar contenido que incumpla estas reglas. Podemos retirar ese contenido o suspender cuentas."] },
      { h: "Resultados de IA", p: ["La IA puede equivocarse. Revisa los resultados importantes antes de confiar en ellos. Cravio se ofrece \"tal cual\", sin garantías, en la medida que permita la ley."] },
      { h: "Cambios", p: ["Podemos actualizar estos términos. Si los cambios son importantes, te avisaremos en la app."] },
    ],
    supportIntro: "Respuestas a preguntas frecuentes y una forma directa de contactarnos.",
    faqTitle: "Preguntas frecuentes",
    faq: [
      { q: "¿Cómo funcionan los créditos?", a: "Cada cuenta recibe créditos gratis cada día. Crear y algunas herramientas usan créditos; el chat del Asesor es gratis dentro de un uso razonable. Los planes de pago añaden créditos semanales y mensuales." },
      { q: "¿Cómo cancelo mi suscripción?", a: "Abre Ajustes → Uso → Gestionar suscripción. Tu plan sigue activo hasta el final del periodo pagado." },
      { q: "Olvidé mi contraseña.", a: "En la página de inicio de sesión elige \"¿Olvidaste tu contraseña?\" y te enviaremos un enlace para restablecerla." },
      { q: "¿Cómo publico o despublico una creación?", a: "Abre la creación y usa Publicar. Desde la misma ventana puedes despublicarla cuando quieras." },
      { q: "¿Cómo denuncio algo?", a: "Usa la opción Denunciar en una creación, un enlace compartido, un juego del Arcade o un artículo del Marketplace. También puedes escribirnos." },
      { q: "¿Cómo elimino mi cuenta?", a: "Ajustes → Seguridad → Eliminar cuenta. Cualquier suscripción activa se cancela primero." },
    ],
    contactTitle: "Contactar con soporte",
    contactBody: "Escríbenos y te responderemos por correo. Si tu pregunta es sobre una creación, incluye su enlace.",
    copy: "Copiar",
    copied: "Correo copiado",
    email: "Enviar un correo",
    legalNote: "Al continuar aceptas los {terms} y la {privacy}.",
    report: "Denunciar",
  },
});

/** Splits a sentence with {terms} / {privacy} placeholders into text and link parts, in order. */
export function splitLegalNote(note: string): ({ text: string } | { link: "terms" | "privacy" })[] {
  return note
    .split(/(\{terms\}|\{privacy\})/)
    .filter(Boolean)
    .map((part) => (part === "{terms}" ? { link: "terms" as const } : part === "{privacy}" ? { link: "privacy" as const } : { text: part }));
}
