import type { Lang } from "@/lib/langs";
import { localized } from "@/lib/langs";
// Copy for the live connectors (Slack, Discord, Figma, GitHub hint) in 5 languages.
export type LiveConnectorCopy = {
  signIn: string;
  setUp: string;
  manage: string;
  webhookPlaceholder: Record<"slack" | "discord", string>;
  howTo: Record<"slack" | "discord", string>;
  save: string;
  remove: string;
  saved: string;
  removed: string;
  badUrl: string;
  unreachable: string;
  notReady: string;
  figmaPlaceholder: string;
  importBtn: string;
  figmaSetup: string;
  figmaErrors: { bad: string; noAccess: string; tooBig: string; failed: string };
  githubHint: string;
  discordAbout: string;
};

export const LIVE_CONNECTOR_COPY: Record<Lang, LiveConnectorCopy> = localized({
  he: {
    signIn: "התחברו לחשבון כדי לחבר", setUp: "חיבור", manage: "ניהול",
    webhookPlaceholder: { slack: "https://hooks.slack.com/services/…", discord: "https://discord.com/api/webhooks/…" },
    howTo: {
      slack: "ב-Slack: Apps ← Incoming Webhooks ← Add to Slack, בחרו ערוץ והעתיקו את ה-Webhook URL.",
      discord: "ב-Discord: הגדרות ערוץ ← Integrations ← Webhooks ← New Webhook ← Copy Webhook URL.",
    },
    save: "שמירה ובדיקה", remove: "ניתוק", saved: "מחובר! שלחנו הודעת בדיקה לערוץ ✨", removed: "נותק",
    badUrl: "זה לא נראה כמו קישור Webhook תקין", unreachable: "הערוץ לא קיבל את הודעת הבדיקה. בדקו את הקישור.",
    notReady: "החיבור עוד לא הופעל בשרת (חסר עדכון מסד נתונים).",
    figmaPlaceholder: "https://www.figma.com/design/…?node-id=…", importBtn: "ייבוא ובנייה",
    figmaSetup: "ייבוא מפיגמה דורש הגדרה חד-פעמית של בעל האתר: סוד FIGMA_ACCESS_TOKEN בשרת. בינתיים: ייצאו את הפריים כ-PNG וגררו אותו לשורת הבנייה (צילום מסך לאפליקציה).",
    figmaErrors: { bad: "הדביקו קישור לפריים בפיגמה", noAccess: "אין גישה לקובץ. שתפו אותו כ-\"Anyone with the link can view\".", tooBig: "הפריים גדול מדי לייבוא. נסו פריים קטן יותר.", failed: "הייבוא מפיגמה נכשל" },
    githubHint: "מתחברים מתוך יצירה: פתחו יצירה ← כפתור GitHub.",
    discordAbout: "התראות על בניות ופרסומים בשרת שלך",
  },
  en: {
    signIn: "Sign in to connect", setUp: "Set up", manage: "Manage",
    webhookPlaceholder: { slack: "https://hooks.slack.com/services/…", discord: "https://discord.com/api/webhooks/…" },
    howTo: {
      slack: "In Slack: Apps → Incoming Webhooks → Add to Slack, pick a channel and copy the Webhook URL.",
      discord: "In Discord: channel settings → Integrations → Webhooks → New Webhook → Copy Webhook URL.",
    },
    save: "Save & test", remove: "Disconnect", saved: "Connected! We sent a test message to the channel ✨", removed: "Disconnected",
    badUrl: "That doesn't look like a valid webhook link", unreachable: "The channel didn't accept the test message. Check the link.",
    notReady: "This connection isn't enabled on the server yet (database update missing).",
    figmaPlaceholder: "https://www.figma.com/design/…?node-id=…", importBtn: "Import & build",
    figmaSetup: "Figma import needs a one-time setup by the site owner: a FIGMA_ACCESS_TOKEN server secret. Meanwhile: export the frame as PNG and drop it into the build bar (Screenshot to App).",
    figmaErrors: { bad: "Paste a link to a Figma frame", noAccess: "No access to that file. Share it as \"Anyone with the link can view\".", tooBig: "That frame is too large to import. Try a smaller one.", failed: "Figma import failed" },
    githubHint: "Connect from a creation: open one → GitHub button.",
    discordAbout: "Build and publish alerts in your server",
  },
  ar: {
    signIn: "سجّل الدخول للربط", setUp: "إعداد", manage: "إدارة",
    webhookPlaceholder: { slack: "https://hooks.slack.com/services/…", discord: "https://discord.com/api/webhooks/…" },
    howTo: {
      slack: "في Slack: Apps ← Incoming Webhooks ← Add to Slack، اختر قناة وانسخ Webhook URL.",
      discord: "في Discord: إعدادات القناة ← Integrations ← Webhooks ← New Webhook ← Copy Webhook URL.",
    },
    save: "حفظ واختبار", remove: "فصل", saved: "تم الربط! أرسلنا رسالة اختبار إلى القناة ✨", removed: "تم الفصل",
    badUrl: "هذا لا يبدو رابط Webhook صالحًا", unreachable: "لم تقبل القناة رسالة الاختبار. تحقق من الرابط.",
    notReady: "هذا الربط غير مفعّل على الخادم بعد (تحديث قاعدة البيانات مفقود).",
    figmaPlaceholder: "https://www.figma.com/design/…?node-id=…", importBtn: "استيراد وبناء",
    figmaSetup: "الاستيراد من فيغما يحتاج إعدادًا لمرة واحدة من مالك الموقع: سر FIGMA_ACCESS_TOKEN على الخادم. في الأثناء: صدّر الإطار كـ PNG واسحبه إلى شريط البناء (لقطة شاشة إلى تطبيق).",
    figmaErrors: { bad: "الصق رابط إطار من فيغما", noAccess: "لا وصول إلى الملف. شاركه كـ \"Anyone with the link can view\".", tooBig: "الإطار كبير جدًا للاستيراد. جرّب إطارًا أصغر.", failed: "فشل الاستيراد من فيغما" },
    githubHint: "الربط من داخل إبداع: افتحه ← زر GitHub.",
    discordAbout: "تنبيهات البناء والنشر في خادمك",
  },
  ru: {
    signIn: "Войдите, чтобы подключить", setUp: "Настроить", manage: "Управлять",
    webhookPlaceholder: { slack: "https://hooks.slack.com/services/…", discord: "https://discord.com/api/webhooks/…" },
    howTo: {
      slack: "В Slack: Apps → Incoming Webhooks → Add to Slack, выберите канал и скопируйте Webhook URL.",
      discord: "В Discord: настройки канала → Integrations → Webhooks → New Webhook → Copy Webhook URL.",
    },
    save: "Сохранить и проверить", remove: "Отключить", saved: "Подключено! Мы отправили тестовое сообщение в канал ✨", removed: "Отключено",
    badUrl: "Это не похоже на ссылку вебхука", unreachable: "Канал не принял тестовое сообщение. Проверьте ссылку.",
    notReady: "Подключение ещё не включено на сервере (нет обновления базы данных).",
    figmaPlaceholder: "https://www.figma.com/design/…?node-id=…", importBtn: "Импорт и сборка",
    figmaSetup: "Импорт из Figma требует разовой настройки владельцем сайта: секрет FIGMA_ACCESS_TOKEN на сервере. А пока: экспортируйте фрейм в PNG и перетащите его в строку сборки (Скриншот в приложение).",
    figmaErrors: { bad: "Вставьте ссылку на фрейм Figma", noAccess: "Нет доступа к файлу. Откройте его по ссылке «Anyone with the link can view».", tooBig: "Фрейм слишком большой. Попробуйте меньше.", failed: "Не удалось импортировать из Figma" },
    githubHint: "Подключается из работы: откройте её → кнопка GitHub.",
    discordAbout: "Уведомления о сборках и публикациях на вашем сервере",
  },
  es: {
    signIn: "Inicia sesión para conectar", setUp: "Configurar", manage: "Gestionar",
    webhookPlaceholder: { slack: "https://hooks.slack.com/services/…", discord: "https://discord.com/api/webhooks/…" },
    howTo: {
      slack: "En Slack: Apps → Incoming Webhooks → Add to Slack, elige un canal y copia la Webhook URL.",
      discord: "En Discord: ajustes del canal → Integrations → Webhooks → New Webhook → Copy Webhook URL.",
    },
    save: "Guardar y probar", remove: "Desconectar", saved: "¡Conectado! Enviamos un mensaje de prueba al canal ✨", removed: "Desconectado",
    badUrl: "Eso no parece un enlace de webhook válido", unreachable: "El canal no aceptó el mensaje de prueba. Revisa el enlace.",
    notReady: "Esta conexión aún no está activada en el servidor (falta la actualización de la base de datos).",
    figmaPlaceholder: "https://www.figma.com/design/…?node-id=…", importBtn: "Importar y construir",
    figmaSetup: "Importar desde Figma requiere una configuración única del dueño del sitio: el secreto FIGMA_ACCESS_TOKEN en el servidor. Mientras tanto: exporta el frame como PNG y arrástralo a la barra de creación (Captura a App).",
    figmaErrors: { bad: "Pega un enlace a un frame de Figma", noAccess: "Sin acceso al archivo. Compártelo como «Anyone with the link can view».", tooBig: "El frame es demasiado grande. Prueba uno más pequeño.", failed: "Falló la importación desde Figma" },
    githubHint: "Se conecta desde una creación: ábrela → botón GitHub.",
    discordAbout: "Avisos de compilaciones y publicaciones en tu servidor",
  },
});
export const liveConnectorCopy = (lang: string) => LIVE_CONNECTOR_COPY[lang as keyof typeof LIVE_CONNECTOR_COPY] ?? LIVE_CONNECTOR_COPY.en;
