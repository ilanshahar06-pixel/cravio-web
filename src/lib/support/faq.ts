// Support FAQ: static, translated answers with quick search and categories (no database).
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const FAQ_CATEGORIES = ["credits", "build", "publish", "account"] as const;
export type FaqCategory = (typeof FAQ_CATEGORIES)[number];
export type FaqEntry = { id: string; cat: FaqCategory; q: string; a: string };

export type FaqCopy = {
  title: string;
  search: string;
  all: string;
  cats: Record<FaqCategory, string>;
  empty: string;
  stillNeed: string;
  items: FaqEntry[];
};

/** Lower-case, no accents/niqqud/tashkeel, single spaces: matching works across scripts. */
export function normalizeFaqText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0591-\u05c7\u064b-\u065f\u0670]/g, "")
    .toLocaleLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Entries in the category whose question or answer has every word of the search. */
export function filterFaq(items: readonly FaqEntry[], q: string, cat: FaqCategory | "all"): FaqEntry[] {
  const words = normalizeFaqText(q).split(" ").filter(Boolean);
  return items.filter((f) => {
    if (cat !== "all" && f.cat !== cat) return false;
    if (!words.length) return true;
    const hay = normalizeFaqText(`${f.q} ${f.a}`);
    return words.every((w) => hay.includes(w));
  });
}

export const FAQ_COPY: Record<Lang, FaqCopy> = localized({
  he: {
    title: "שאלות נפוצות",
    search: "חיפוש בשאלות…",
    all: "הכל",
    cats: { credits: "קרדיטים ומנויים", build: "בנייה ועריכה", publish: "פרסום ושיתוף", account: "חשבון ותקלות" },
    empty: "לא מצאנו תשובה. אפשר לפתוח פנייה למעלה ונחזור אליכם.",
    stillNeed: "לא מצאתם? פתחו פנייה ונחזור אליכם.",
    items: [
      { id: "credits", cat: "credits", q: "איך עובדים הקרדיטים?", a: "כל חשבון מקבל קרדיטים חינמיים בכל יום. בנייה וחלק מהכלים משתמשים בקרדיטים, והצ'אט בייעוץ חינמי במסגרת שימוש הוגן. מסלולים בתשלום מוסיפים קרדיטים שבועיים וחודשיים." },
      { id: "out", cat: "credits", q: "מה קורה כשנגמרים לי הקרדיטים?", a: "הבנייה נעצרת עד שהקרדיטים היומיים מתחדשים. הצ'אט בייעוץ ממשיך לעבוד במסגרת שימוש הוגן, ומסלול בתשלום מוסיף עוד קרדיטים." },
      { id: "cancel", cat: "credits", q: "איך מבטלים מנוי?", a: "הגדרות ← שימוש ← ניהול מנוי. המסלול נשאר פעיל עד סוף התקופה ששילמתם עליה." },
      { id: "edit", cat: "build", q: "איך משנים משהו ביצירה?", a: "פתחו את היצירה ותארו בצ'אט מה לשנות, ו-Cravio יעדכן את היצירה הקיימת. אפשר גם ללחוץ על אלמנט בתצוגה המקדימה ולערוך אותו ישירות." },
      { id: "versions", cat: "build", q: "אפשר לחזור לגרסה קודמת?", a: "כן. בבונה יש היסטוריית גרסאות, ומשם אפשר לשחזר כל גרסה קודמת." },
      { id: "blank", cat: "build", q: "התצוגה המקדימה מראה מסך ריק. מה עושים?", a: "כתבו בצ'אט \"תקן את המסך הריק\", או הריצו את בדיקת האיכות לפני הפרסום ולחצו על \"תקן אוטומטית\"." },
      { id: "publish", cat: "publish", q: "איך מפרסמים או מבטלים פרסום?", a: "פתחו את היצירה ולחצו על פרסום. מאותו חלון אפשר לבטל את הפרסום בכל רגע." },
      { id: "review", cat: "publish", q: "למה היצירה שלי \"בבדיקה\"?", a: "כל יצירה ציבורית עוברת בדיקת בטיחות קצרה. אם משהו דורש עין אנושית, היצירה ממתינה לצוות ועולה מיד אחרי האישור." },
      { id: "share", cat: "publish", q: "איך משתפים יצירה?", a: "אחרי הפרסום לחצו על שיתוף כדי להעתיק קישור או להציג קוד QR." },
      { id: "password", cat: "account", q: "שכחתי סיסמה.", a: "בדף ההתחברות בחרו \"שכחת סיסמה?\" ונשלח לכם קישור לאיפוס במייל." },
      { id: "delete", cat: "account", q: "איך מוחקים את החשבון?", a: "הגדרות ← אבטחה ← מחיקת חשבון. מנוי פעיל מבוטל קודם." },
      { id: "report", cat: "account", q: "איך מדווחים על משהו?", a: "השתמשו באפשרות הדיווח ביצירה, בקישור משותף, במשחק בארקייד או בפריט בשוק. אפשר גם לכתוב לנו במייל." },
    ],
  },
  en: {
    title: "Frequently asked questions",
    search: "Search questions…",
    all: "All",
    cats: { credits: "Credits & plans", build: "Building & editing", publish: "Publishing & sharing", account: "Account & common issues" },
    empty: "No answer found. Open a ticket above and we'll get back to you.",
    stillNeed: "Didn't find it? Open a ticket and we'll get back to you.",
    items: [
      { id: "credits", cat: "credits", q: "How do credits work?", a: "Every account gets free daily credits. Building and some tools use credits; Advisory chat is free within fair-use limits. Paid plans add weekly and monthly credits." },
      { id: "out", cat: "credits", q: "What happens when I run out of credits?", a: "Building pauses until your daily credits refresh. Advisory chat keeps working within fair-use limits, and a paid plan adds more credits." },
      { id: "cancel", cat: "credits", q: "How do I cancel my subscription?", a: "Open Settings → Usage → Manage subscription. Your plan stays active until the end of the period you paid for." },
      { id: "edit", cat: "build", q: "How do I change something in my creation?", a: "Open it and describe the change in the chat; Cravio updates the existing creation. You can also click an element in the preview to edit it directly." },
      { id: "versions", cat: "build", q: "Can I go back to an earlier version?", a: "Yes. The builder keeps a version history, and you can restore any earlier version from there." },
      { id: "blank", cat: "build", q: "The preview shows a blank screen. What do I do?", a: "Write \"fix the blank screen\" in the chat, or run the Quality Check before publishing and tap Fix automatically." },
      { id: "publish", cat: "publish", q: "How do I publish or unpublish a creation?", a: "Open the creation and use Publish. From the same window you can unpublish it at any time." },
      { id: "review", cat: "publish", q: "Why is my creation \"in review\"?", a: "Every public creation gets a quick safety check. If something needs a human look, it waits for our team and goes live as soon as it's approved." },
      { id: "share", cat: "publish", q: "How do I share a creation?", a: "After publishing, use Share to copy the link or show a QR code." },
      { id: "password", cat: "account", q: "I forgot my password.", a: "On the sign-in page, choose \"Forgot password?\" and we'll email you a reset link." },
      { id: "delete", cat: "account", q: "How do I delete my account?", a: "Settings → Security → Delete account. Any active subscription is cancelled first." },
      { id: "report", cat: "account", q: "How do I report something?", a: "Use the Report option on a creation, a shared link, an Arcade game or a Marketplace item. You can also email us." },
    ],
  },
  ar: {
    title: "الأسئلة الشائعة",
    search: "ابحث في الأسئلة…",
    all: "الكل",
    cats: { credits: "الرصيد والاشتراكات", build: "البناء والتعديل", publish: "النشر والمشاركة", account: "الحساب والمشكلات الشائعة" },
    empty: "لم نجد إجابة. افتح طلب دعم في الأعلى وسنعود إليك.",
    stillNeed: "لم تجد ما تبحث عنه؟ افتح طلب دعم وسنعود إليك.",
    items: [
      { id: "credits", cat: "credits", q: "كيف يعمل الرصيد؟", a: "يحصل كل حساب على رصيد مجاني يوميًا. البناء وبعض الأدوات تستهلك الرصيد، ودردشة الاستشارة مجانية ضمن حدود الاستخدام العادل. الخطط المدفوعة تضيف رصيدًا أسبوعيًا وشهريًا." },
      { id: "out", cat: "credits", q: "ماذا يحدث عندما ينفد رصيدي؟", a: "يتوقف البناء حتى يتجدد رصيدك اليومي. تستمر دردشة الاستشارة ضمن حدود الاستخدام العادل، والخطة المدفوعة تضيف رصيدًا أكثر." },
      { id: "cancel", cat: "credits", q: "كيف ألغي اشتراكي؟", a: "افتح الإعدادات ← الاستخدام ← إدارة الاشتراك. تبقى خطتك فعّالة حتى نهاية الفترة المدفوعة." },
      { id: "edit", cat: "build", q: "كيف أغيّر شيئًا في إبداعي؟", a: "افتحه وصِف التغيير في الدردشة، وسيحدّث Cravio الإبداع الحالي. يمكنك أيضًا النقر على عنصر في المعاينة لتعديله مباشرة." },
      { id: "versions", cat: "build", q: "هل يمكنني العودة إلى نسخة سابقة؟", a: "نعم. يحتفظ المنشئ بسجل النسخ، ويمكنك استعادة أي نسخة سابقة منه." },
      { id: "blank", cat: "build", q: "المعاينة تعرض شاشة فارغة. ماذا أفعل؟", a: "اكتب \"أصلح الشاشة الفارغة\" في الدردشة، أو شغّل فحص الجودة قبل النشر واضغط إصلاح تلقائي." },
      { id: "publish", cat: "publish", q: "كيف أنشر إبداعًا أو ألغي نشره؟", a: "افتح الإبداع واستخدم نشر. من النافذة نفسها يمكنك إلغاء النشر في أي وقت." },
      { id: "review", cat: "publish", q: "لماذا إبداعي \"قيد المراجعة\"؟", a: "كل إبداع عام يمر بفحص أمان سريع. إذا احتاج شيء إلى نظرة بشرية، ينتظر فريقنا ويُنشر فور الموافقة." },
      { id: "share", cat: "publish", q: "كيف أشارك إبداعًا؟", a: "بعد النشر، استخدم مشاركة لنسخ الرابط أو عرض رمز QR." },
      { id: "password", cat: "account", q: "نسيت كلمة المرور.", a: "في صفحة تسجيل الدخول اختر \"نسيت كلمة المرور؟\" وسنرسل لك رابط إعادة التعيين بالبريد." },
      { id: "delete", cat: "account", q: "كيف أحذف حسابي؟", a: "الإعدادات ← الأمان ← حذف الحساب. يُلغى أي اشتراك فعّال أولًا." },
      { id: "report", cat: "account", q: "كيف أبلّغ عن شيء؟", a: "استخدم خيار الإبلاغ في الإبداع أو الرابط المشترك أو لعبة الأركيد أو عنصر السوق. يمكنك أيضًا مراسلتنا بالبريد." },
    ],
  },
  ru: {
    title: "Частые вопросы",
    search: "Поиск по вопросам…",
    all: "Все",
    cats: { credits: "Кредиты и подписки", build: "Создание и правки", publish: "Публикация и шеринг", account: "Аккаунт и частые проблемы" },
    empty: "Ответ не найден. Создайте обращение выше, и мы ответим.",
    stillNeed: "Не нашли ответ? Создайте обращение, и мы ответим.",
    items: [
      { id: "credits", cat: "credits", q: "Как работают кредиты?", a: "Каждый аккаунт ежедневно получает бесплатные кредиты. Создание и некоторые инструменты тратят кредиты; чат Советника бесплатен в рамках честного использования. Платные планы добавляют кредиты на неделю и месяц." },
      { id: "out", cat: "credits", q: "Что будет, когда кредиты закончатся?", a: "Создание приостановится до обновления ежедневных кредитов. Чат Советника продолжит работать в рамках честного использования, а платный план добавит кредитов." },
      { id: "cancel", cat: "credits", q: "Как отменить подписку?", a: "Настройки → Использование → Управление подпиской. План остаётся активным до конца оплаченного периода." },
      { id: "edit", cat: "build", q: "Как изменить что-то в творении?", a: "Откройте его и опишите изменение в чате — Cravio обновит текущее творение. Можно также нажать на элемент в превью и изменить его напрямую." },
      { id: "versions", cat: "build", q: "Можно вернуться к прошлой версии?", a: "Да. В конструкторе есть история версий, откуда можно восстановить любую прошлую версию." },
      { id: "blank", cat: "build", q: "Превью показывает пустой экран. Что делать?", a: "Напишите в чате «исправь пустой экран» или запустите проверку качества перед публикацией и нажмите «Исправить автоматически»." },
      { id: "publish", cat: "publish", q: "Как опубликовать творение или снять с публикации?", a: "Откройте творение и нажмите «Опубликовать». В том же окне публикацию можно отменить в любой момент." },
      { id: "review", cat: "publish", q: "Почему моё творение «на проверке»?", a: "Каждое публичное творение проходит быструю проверку безопасности. Если нужен взгляд человека, оно ждёт нашу команду и выходит сразу после одобрения." },
      { id: "share", cat: "publish", q: "Как поделиться творением?", a: "После публикации нажмите «Поделиться», чтобы скопировать ссылку или показать QR-код." },
      { id: "password", cat: "account", q: "Я забыл пароль.", a: "На странице входа выберите «Забыли пароль?», и мы пришлём ссылку для сброса на почту." },
      { id: "delete", cat: "account", q: "Как удалить аккаунт?", a: "Настройки → Безопасность → Удалить аккаунт. Активная подписка сначала отменяется." },
      { id: "report", cat: "account", q: "Как пожаловаться на что-то?", a: "Используйте «Пожаловаться» в творении, по общей ссылке, в игре Аркады или в товаре маркета. Можно также написать нам на почту." },
    ],
  },
  es: {
    title: "Preguntas frecuentes",
    search: "Buscar preguntas…",
    all: "Todo",
    cats: { credits: "Créditos y planes", build: "Crear y editar", publish: "Publicar y compartir", account: "Cuenta y problemas comunes" },
    empty: "No encontramos respuesta. Abre un ticket arriba y te responderemos.",
    stillNeed: "¿No lo encontraste? Abre un ticket y te responderemos.",
    items: [
      { id: "credits", cat: "credits", q: "¿Cómo funcionan los créditos?", a: "Cada cuenta recibe créditos gratis cada día. Crear y algunas herramientas usan créditos; el chat de Asesoría es gratis dentro del uso justo. Los planes de pago añaden créditos semanales y mensuales." },
      { id: "out", cat: "credits", q: "¿Qué pasa si me quedo sin créditos?", a: "La creación se pausa hasta que se renueven tus créditos diarios. El chat de Asesoría sigue funcionando dentro del uso justo, y un plan de pago añade más créditos." },
      { id: "cancel", cat: "credits", q: "¿Cómo cancelo mi suscripción?", a: "Abre Ajustes → Uso → Gestionar suscripción. Tu plan sigue activo hasta el final del periodo pagado." },
      { id: "edit", cat: "build", q: "¿Cómo cambio algo en mi creación?", a: "Ábrela y describe el cambio en el chat; Cravio actualiza la creación existente. También puedes hacer clic en un elemento de la vista previa para editarlo directamente." },
      { id: "versions", cat: "build", q: "¿Puedo volver a una versión anterior?", a: "Sí. El editor guarda un historial de versiones y desde ahí puedes restaurar cualquier versión anterior." },
      { id: "blank", cat: "build", q: "La vista previa muestra una pantalla en blanco. ¿Qué hago?", a: "Escribe \"arregla la pantalla en blanco\" en el chat, o ejecuta la revisión de calidad antes de publicar y pulsa Arreglar automáticamente." },
      { id: "publish", cat: "publish", q: "¿Cómo publico o despublico una creación?", a: "Abre la creación y usa Publicar. Desde la misma ventana puedes despublicarla cuando quieras." },
      { id: "review", cat: "publish", q: "¿Por qué mi creación está \"en revisión\"?", a: "Cada creación pública pasa una revisión de seguridad rápida. Si algo necesita una mirada humana, espera a nuestro equipo y se publica en cuanto se aprueba." },
      { id: "share", cat: "publish", q: "¿Cómo comparto una creación?", a: "Después de publicar, usa Compartir para copiar el enlace o mostrar un código QR." },
      { id: "password", cat: "account", q: "Olvidé mi contraseña.", a: "En la página de inicio de sesión elige \"¿Olvidaste tu contraseña?\" y te enviaremos un enlace para restablecerla." },
      { id: "delete", cat: "account", q: "¿Cómo elimino mi cuenta?", a: "Ajustes → Seguridad → Eliminar cuenta. Cualquier suscripción activa se cancela primero." },
      { id: "report", cat: "account", q: "¿Cómo denuncio algo?", a: "Usa la opción Denunciar en una creación, un enlace compartido, un juego del Arcade o un artículo del Marketplace. También puedes escribirnos por email." },
    ],
  },
});
