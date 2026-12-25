// What push alerts say, and the Settings copy for turning them on, in the app's 5 languages.
import type { PushMessage } from "./webpush";
import type { Lang } from "@/lib/langs";
import { toLang } from "@/lib/langs";
import { localized } from "@/lib/langs";

export type PushLang = Lang;
export type PushKind = "build" | "launch" | "test";

type Notice = { title: string; body: string };
const NOTICES: Record<PushLang, Record<PushKind, Notice>> = localized({
  he: {
    build: { title: "✅ היצירה שלך מוכנה! ⚡", body: "קרביו סיים לבנות את \"{name}\" – לחץ לצפייה" },
    launch: { title: "🚀 יצירה חדשה שוגרה!", body: "\"{name}\" עלתה לארקייד – לחץ לשחק" },
    test: { title: "🔔 התראות פועלות", body: "ככה תדעו כשהבנייה מוכנה, גם כשהדפדפן סגור" },
  },
  en: {
    build: { title: "✅ Your creation is ready! ⚡", body: "Cravio finished building \"{name}\" – tap to view" },
    launch: { title: "🚀 A new creation just launched!", body: "\"{name}\" is live in the Arcade – tap to play" },
    test: { title: "🔔 Notifications are on", body: "This is how you'll hear a build is ready, even with the browser closed" },
  },
  ar: {
    build: { title: "✅ إبداعك جاهز! ⚡", body: "انتهى كرافيو من بناء \"{name}\" – اضغط للعرض" },
    launch: { title: "🚀 تم إطلاق إبداع جديد!", body: "\"{name}\" متاح الآن في الأركيد – اضغط للعب" },
    test: { title: "🔔 الإشعارات مفعّلة", body: "هكذا ستعرف أن البناء جاهز، حتى والمتصفح مغلق" },
  },
  ru: {
    build: { title: "✅ Ваше творение готово! ⚡", body: "Cravio закончил «{name}» – нажмите, чтобы открыть" },
    launch: { title: "🚀 Новый запуск!", body: "«{name}» уже в Аркаде – нажмите, чтобы играть" },
    test: { title: "🔔 Уведомления включены", body: "Так вы узнаете о готовой сборке, даже когда браузер закрыт" },
  },
  es: {
    build: { title: "✅ ¡Tu creación está lista! ⚡", body: "Cravio terminó de construir «{name}» – toca para verla" },
    launch: { title: "🚀 ¡Nueva creación lanzada!", body: "«{name}» ya está en el Arcade – toca para jugar" },
    test: { title: "🔔 Notificaciones activadas", body: "Así sabrás que tu creación está lista, aunque el navegador esté cerrado" },
  },
});

/** Any value to a supported language (unknown → English). */
export const pushLang = (lang: unknown): PushLang => toLang(lang);

/** One alert in the reader's language. */
export function pushNotice(kind: PushKind, lang: unknown, opts: { name?: string; url: string; tag?: string }): PushMessage {
  const n = NOTICES[pushLang(lang)][kind];
  const name = (opts.name ?? "").trim().slice(0, 80) || "Cravio";
  return { title: n.title, body: n.body.replace("{name}", name), url: opts.url, ...(opts.tag ? { tag: opts.tag } : {}) };
}

export type PushSettingsCopy = {
  title: string;
  desc: string;
  on: string;
  off: string;
  test: string;
  testSent: string;
  unsupported: string;
  iosHint: string;
  blocked: string;
  notConfigured: string;
  failed: string;
};

export const PUSH_COPY: Record<PushLang, PushSettingsCopy> = localized({
  he: {
    title: "התראות פוש", desc: "בנייה שהסתיימה, שיגורים של יוצרים שאתם עוקבים אחריהם ותזכורות השקה – גם כשהדפדפן סגור.",
    on: "הפעלה", off: "כיבוי", test: "שלחו התראת בדיקה", testSent: "נשלחה התראת בדיקה 🔔",
    unsupported: "הדפדפן הזה לא תומך בהתראות פוש.", iosHint: "באייפון: הוסיפו את קרביו למסך הבית (שיתוף ← הוסף למסך הבית) ופתחו משם.",
    blocked: "ההתראות חסומות בדפדפן. אפשרו אותן בהגדרות האתר ונסו שוב.",
    notConfigured: "התראות פוש עוד לא הוגדרו בשרת (חסרים מפתחות VAPID). התראות בזמן שהאפליקציה פתוחה ממשיכות לעבוד.",
    failed: "לא הצלחנו להפעיל התראות",
  },
  en: {
    title: "Push notifications", desc: "Finished builds, launches from creators you follow and launch reminders – even with the browser closed.",
    on: "Turn on", off: "Turn off", test: "Send a test", testSent: "Test notification sent 🔔",
    unsupported: "This browser doesn't support push notifications.", iosHint: "On iPhone: add Cravio to your Home Screen (Share → Add to Home Screen) and open it from there.",
    blocked: "Notifications are blocked in the browser. Allow them in the site settings and try again.",
    notConfigured: "Push isn't set up on the server yet (VAPID keys missing). Alerts while the app is open still work.",
    failed: "Couldn't turn on notifications",
  },
  ar: {
    title: "الإشعارات الفورية", desc: "اكتمال البناء وإطلاقات المبدعين الذين تتابعهم وتذكيرات الإطلاق – حتى والمتصفح مغلق.",
    on: "تفعيل", off: "إيقاف", test: "إرسال إشعار تجريبي", testSent: "تم إرسال إشعار تجريبي 🔔",
    unsupported: "هذا المتصفح لا يدعم الإشعارات الفورية.", iosHint: "على iPhone: أضف كرافيو إلى الشاشة الرئيسية (مشاركة ← إضافة إلى الشاشة الرئيسية) وافتحه من هناك.",
    blocked: "الإشعارات محظورة في المتصفح. اسمح بها من إعدادات الموقع وحاول مجددًا.",
    notConfigured: "الإشعارات الفورية غير مُعدّة على الخادم بعد (مفاتيح VAPID مفقودة). تنبيهات التطبيق المفتوح تعمل.",
    failed: "تعذّر تفعيل الإشعارات",
  },
  ru: {
    title: "Push-уведомления", desc: "Готовые сборки, запуски авторов, на которых вы подписаны, и напоминания о релизах – даже при закрытом браузере.",
    on: "Включить", off: "Выключить", test: "Отправить тест", testSent: "Тестовое уведомление отправлено 🔔",
    unsupported: "Этот браузер не поддерживает push-уведомления.", iosHint: "На iPhone: добавьте Cravio на экран «Домой» (Поделиться → На экран «Домой») и откройте оттуда.",
    blocked: "Уведомления заблокированы в браузере. Разрешите их в настройках сайта и попробуйте снова.",
    notConfigured: "Push ещё не настроен на сервере (нет ключей VAPID). Уведомления при открытом приложении работают.",
    failed: "Не удалось включить уведомления",
  },
  es: {
    title: "Notificaciones push", desc: "Creaciones terminadas, lanzamientos de creadores que sigues y recordatorios de estreno – incluso con el navegador cerrado.",
    on: "Activar", off: "Desactivar", test: "Enviar prueba", testSent: "Notificación de prueba enviada 🔔",
    unsupported: "Este navegador no admite notificaciones push.", iosHint: "En iPhone: añade Cravio a la pantalla de inicio (Compartir → Añadir a pantalla de inicio) y ábrelo desde ahí.",
    blocked: "Las notificaciones están bloqueadas en el navegador. Permítelas en la configuración del sitio y vuelve a intentarlo.",
    notConfigured: "Push aún no está configurado en el servidor (faltan claves VAPID). Los avisos con la app abierta siguen funcionando.",
    failed: "No se pudieron activar las notificaciones",
  },
});
export const pushCopy = (lang: unknown) => PUSH_COPY[pushLang(lang)];
