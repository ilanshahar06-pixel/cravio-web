// Quick-reply templates for support staff. Browser-safe: the staff reply box inserts one into the
// textarea (never sends it), in the ticket's language, with {ticketCode} and friends filled in.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { SUPPORT_EMAIL } from "@/lib/legal";

export const CANNED_REPLY_IDS = ["login", "credits", "subscription", "buildIssue", "reportReceived", "resolved"] as const;
export type CannedReplyId = (typeof CANNED_REPLY_IDS)[number];
export type CannedReply = { id: CannedReplyId; label: string; body: string };
type CannedSet = Record<CannedReplyId, { label: string; body: string }>;

export const CANNED_REPLIES: Record<Lang, CannedSet> = localized<CannedSet>({
  en: {
    login: { label: "Login / forgot password", body: "Hi! Thanks for reaching out about ticket {ticketCode}.\n\nTo get back into your account, open the sign-in page and choose \"Forgot password?\". We'll email you a reset link (check spam too). If you signed up with Google or GitHub, use that same button instead of a password.\n\nIf it still doesn't work, reply here and tell us which sign-in method you used." },
    credits: { label: "How daily & Pro credits work", body: "Hi! Here's how credits work (ticket {ticketCode}):\n\n• Every account gets free daily credits that refresh each day.\n• Building and some tools use credits; Advisory chat is free within fair-use limits.\n• Pro plans add weekly and monthly credits on top.\n\nYou can see your current balance in Settings → Usage." },
    subscription: { label: "Subscription / cancel plan", body: "Hi! About your plan (ticket {ticketCode}):\n\nTo change or cancel, open Settings → Usage → Manage subscription. Your plan stays active until the end of the period you already paid for, and you won't be charged again after cancelling.\n\nLet us know if you need anything else." },
    buildIssue: { label: "Creation build issue", body: "Hi! Sorry your creation isn't building as expected (ticket {ticketCode}).\n\nCould you send us:\n1. The link to the creation (or its ID)\n2. What you asked Cravio to build or change\n3. What happened instead (a screenshot helps)\n\nWe'll take it from there." },
    reportReceived: { label: "Report received / under review", body: "Hi! Thanks for your report (ticket {ticketCode}). Our team is reviewing it now, and we'll take action if it breaks our rules. We'll update this ticket when the review is done." },
    resolved: { label: "Resolved / closing check-in", body: "Hi! We believe ticket {ticketCode} is now resolved. If anything still isn't right, just reply here and we'll pick it back up. Thanks for using Cravio!" },
  },
  he: {
    login: { label: "התחברות / שכחתי סיסמה", body: "היי! תודה שפניתם בנוגע לפנייה {ticketCode}.\n\nכדי לחזור לחשבון, פתחו את דף ההתחברות ובחרו \"שכחתי סיסמה?\". נשלח אליכם קישור לאיפוס (כדאי לבדוק גם בספאם). אם נרשמתם עם Google או GitHub, השתמשו באותו כפתור במקום בסיסמה.\n\nאם זה עדיין לא עובד, השיבו כאן וספרו לנו באיזו דרך התחברתם." },
    credits: { label: "איך עובדים קרדיטים יומיים ו-Pro", body: "היי! כך עובדים הקרדיטים (פנייה {ticketCode}):\n\n• כל חשבון מקבל קרדיטים יומיים חינם שמתחדשים כל יום.\n• בנייה וחלק מהכלים משתמשים בקרדיטים; הצ׳אט הייעוצי חינמי במסגרת שימוש הוגן.\n• מסלולי Pro מוסיפים קרדיטים שבועיים וחודשיים.\n\nאת היתרה הנוכחית אפשר לראות בהגדרות ← שימוש." },
    subscription: { label: "מנוי / ביטול מסלול", body: "היי! לגבי המסלול שלכם (פנייה {ticketCode}):\n\nכדי לשנות או לבטל, פתחו הגדרות ← שימוש ← ניהול מנוי. המסלול נשאר פעיל עד סוף התקופה ששולמה, ולא יהיו חיובים נוספים אחרי הביטול.\n\nספרו לנו אם צריך עוד משהו." },
    buildIssue: { label: "בעיה בבניית יצירה", body: "היי! מצטערים שהיצירה לא נבנית כמו שציפיתם (פנייה {ticketCode}).\n\nאפשר לשלוח לנו:\n1. קישור ליצירה (או המזהה שלה)\n2. מה ביקשתם מ-Cravio לבנות או לשנות\n3. מה קרה בפועל (צילום מסך עוזר)\n\nומשם נמשיך." },
    reportReceived: { label: "הדיווח התקבל / בבדיקה", body: "היי! תודה על הדיווח (פנייה {ticketCode}). הצוות שלנו בודק אותו עכשיו ויפעל אם הוא מפר את הכללים. נעדכן כאן בסיום הבדיקה." },
    resolved: { label: "נפתר / בדיקה לפני סגירה", body: "היי! נראה שפנייה {ticketCode} נפתרה. אם משהו עדיין לא תקין, פשוט השיבו כאן ונמשיך. תודה שאתם משתמשים ב-Cravio!" },
  },
  ar: {
    login: { label: "تسجيل الدخول / نسيت كلمة المرور", body: "مرحبًا! شكرًا لتواصلك بخصوص التذكرة {ticketCode}.\n\nللعودة إلى حسابك، افتح صفحة تسجيل الدخول واختر \"نسيت كلمة المرور؟\". سنرسل لك رابط إعادة التعيين (تحقق من البريد المزعج أيضًا). إن سجّلت عبر Google أو GitHub فاستخدم الزر نفسه بدل كلمة المرور.\n\nإن لم ينجح ذلك، ردّ هنا وأخبرنا بطريقة الدخول التي استخدمتها." },
    credits: { label: "كيف يعمل الرصيد اليومي و Pro", body: "مرحبًا! هكذا يعمل الرصيد (التذكرة {ticketCode}):\n\n• يحصل كل حساب على رصيد يومي مجاني يتجدد كل يوم.\n• البناء وبعض الأدوات تستهلك الرصيد؛ محادثة الاستشارة مجانية ضمن الاستخدام العادل.\n• خطط Pro تضيف رصيدًا أسبوعيًا وشهريًا.\n\nيمكنك رؤية رصيدك الحالي في الإعدادات ← الاستخدام." },
    subscription: { label: "الاشتراك / إلغاء الخطة", body: "مرحبًا! بخصوص خطتك (التذكرة {ticketCode}):\n\nللتغيير أو الإلغاء افتح الإعدادات ← الاستخدام ← إدارة الاشتراك. تبقى خطتك فعّالة حتى نهاية الفترة المدفوعة، ولن تُحاسب مجددًا بعد الإلغاء.\n\nأخبرنا إن احتجت أي شيء آخر." },
    buildIssue: { label: "مشكلة في بناء إبداع", body: "مرحبًا! نأسف لأن إبداعك لا يُبنى كما توقعت (التذكرة {ticketCode}).\n\nهل يمكنك إرسال:\n1. رابط الإبداع (أو معرّفه)\n2. ما طلبت من Cravio بناءه أو تغييره\n3. ما حدث فعلًا (لقطة شاشة تساعد)\n\nوسنتابع من هناك." },
    reportReceived: { label: "تم استلام البلاغ / قيد المراجعة", body: "مرحبًا! شكرًا على بلاغك (التذكرة {ticketCode}). يراجعه فريقنا الآن وسنتخذ إجراءً إن خالف قواعدنا. سنحدّث هذه التذكرة عند انتهاء المراجعة." },
    resolved: { label: "تم الحل / متابعة قبل الإغلاق", body: "مرحبًا! نعتقد أن التذكرة {ticketCode} قد حُلّت. إن بقي شيء غير صحيح فقط ردّ هنا وسنتابع. شكرًا لاستخدامك Cravio!" },
  },
  ru: {
    login: { label: "Вход / забыли пароль", body: "Здравствуйте! Спасибо за обращение {ticketCode}.\n\nЧтобы вернуться в аккаунт, откройте страницу входа и нажмите «Забыли пароль?». Мы пришлём ссылку для сброса (проверьте и спам). Если вы регистрировались через Google или GitHub, используйте ту же кнопку вместо пароля.\n\nЕсли не получается, ответьте здесь и напишите, каким способом вы входили." },
    credits: { label: "Как работают дневные и Pro-кредиты", body: "Здравствуйте! Вот как работают кредиты (обращение {ticketCode}):\n\n• Каждый аккаунт получает бесплатные дневные кредиты, они обновляются каждый день.\n• Сборка и некоторые инструменты тратят кредиты; чат-консультант бесплатен в разумных пределах.\n• Тарифы Pro добавляют недельные и месячные кредиты.\n\nТекущий баланс — в Настройки → Использование." },
    subscription: { label: "Подписка / отмена тарифа", body: "Здравствуйте! По поводу тарифа (обращение {ticketCode}):\n\nЧтобы изменить или отменить, откройте Настройки → Использование → Управление подпиской. Тариф действует до конца оплаченного периода, после отмены списаний не будет.\n\nНапишите, если нужно что-то ещё." },
    buildIssue: { label: "Проблема со сборкой работы", body: "Здравствуйте! Жаль, что работа собирается не так, как ожидалось (обращение {ticketCode}).\n\nПришлите, пожалуйста:\n1. Ссылку на работу (или её ID)\n2. Что вы просили Cravio сделать или изменить\n3. Что получилось (скриншот поможет)\n\nДальше мы разберёмся." },
    reportReceived: { label: "Жалоба получена / на проверке", body: "Здравствуйте! Спасибо за жалобу (обращение {ticketCode}). Команда уже проверяет её и примет меры, если правила нарушены. Мы обновим обращение по итогам проверки." },
    resolved: { label: "Решено / проверка перед закрытием", body: "Здравствуйте! Похоже, обращение {ticketCode} решено. Если что-то всё ещё не так, просто ответьте здесь, и мы продолжим. Спасибо, что пользуетесь Cravio!" },
  },
  es: {
    login: { label: "Inicio de sesión / olvidé la contraseña", body: "¡Hola! Gracias por escribirnos sobre el ticket {ticketCode}.\n\nPara volver a tu cuenta, abre la página de inicio de sesión y elige \"¿Olvidaste tu contraseña?\". Te enviaremos un enlace para restablecerla (revisa también el spam). Si te registraste con Google o GitHub, usa ese mismo botón en lugar de una contraseña.\n\nSi sigue sin funcionar, responde aquí y dinos qué método usaste." },
    credits: { label: "Cómo funcionan los créditos diarios y Pro", body: "¡Hola! Así funcionan los créditos (ticket {ticketCode}):\n\n• Cada cuenta recibe créditos diarios gratis que se renuevan cada día.\n• Crear y algunas herramientas usan créditos; el chat de asesoría es gratis con uso razonable.\n• Los planes Pro añaden créditos semanales y mensuales.\n\nPuedes ver tu saldo en Ajustes → Uso." },
    subscription: { label: "Suscripción / cancelar plan", body: "¡Hola! Sobre tu plan (ticket {ticketCode}):\n\nPara cambiarlo o cancelarlo, abre Ajustes → Uso → Gestionar suscripción. Tu plan sigue activo hasta el final del periodo pagado y no se te cobrará de nuevo tras cancelar.\n\nAvísanos si necesitas algo más." },
    buildIssue: { label: "Problema al crear una creación", body: "¡Hola! Sentimos que tu creación no se esté generando como esperabas (ticket {ticketCode}).\n\n¿Podrías enviarnos:\n1. El enlace de la creación (o su ID)\n2. Qué le pediste a Cravio crear o cambiar\n3. Qué pasó en su lugar (una captura ayuda)\n\nY seguimos desde ahí." },
    reportReceived: { label: "Reporte recibido / en revisión", body: "¡Hola! Gracias por tu reporte (ticket {ticketCode}). Nuestro equipo lo está revisando y actuará si incumple nuestras normas. Actualizaremos este ticket al terminar la revisión." },
    resolved: { label: "Resuelto / confirmación antes de cerrar", body: "¡Hola! Creemos que el ticket {ticketCode} ya está resuelto. Si algo sigue sin funcionar, responde aquí y lo retomamos. ¡Gracias por usar Cravio!" },
  },
});

export type CannedVars = { ticketCode?: string; name?: string; supportEmail?: string };

/** Replaces {ticketCode}, {name} and {supportEmail}; unknown placeholders are left as they are. */
export function fillTemplate(body: string, vars: CannedVars): string {
  const v: Record<string, string | undefined> = { supportEmail: SUPPORT_EMAIL, ...vars };
  return body.replace(/\{(ticketCode|name|supportEmail)\}/g, (all, k: string) => {
    const val = v[k];
    return typeof val === "string" && val.trim() ? val.trim().slice(0, 80) : k === "ticketCode" ? "" : all;
  }).replace(/ {2,}/g, " ");
}

/** The templates in a language (English for anything else). */
export function cannedReplies(lang: Lang | string): CannedReply[] {
  const set = (CANNED_REPLIES as Record<string, CannedSet>)[lang] ?? CANNED_REPLIES.en;
  return CANNED_REPLY_IDS.map((id) => ({ id, ...set[id] }));
}

/** One template, filled in and ready to edit; null for an unknown id. */
export function cannedReply(id: string, lang: Lang | string, vars: CannedVars = {}): string | null {
  if (!(CANNED_REPLY_IDS as readonly string[]).includes(id)) return null;
  const set = (CANNED_REPLIES as Record<string, CannedSet>)[lang] ?? CANNED_REPLIES.en;
  return fillTemplate(set[id as CannedReplyId].body, vars);
}

/** Where to put a template in the reply box: replace an empty box, otherwise append after a blank line. */
export function insertTemplate(current: string, text: string): string {
  return current.trim() ? `${current.replace(/\s+$/, "")}\n\n${text}` : text;
}
