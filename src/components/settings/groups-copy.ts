// Words for the settings window's list of sections and the browser-only settings in them.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type SettingsSection =
  | "profile" | "language" | "security" | "plan" | "notifications"
  | "appearance" | "accessibility" | "start"
  | "sounds" | "voice"
  | "building" | "personal"
  | "privacy" | "help";
export type SettingsHeading = "account" | "display" | "sound" | "create" | "more";

type GroupCopy = {
  headings: Record<SettingsHeading, string>;
  sections: Record<SettingsSection, { title: string; sub: string }>;
  back: string;
  browserOnly: string;
  signInCta: string;
  signInAccount: string;
  accessibility: string;
  reduceMotion: string;
  reduceMotionHint: string;
  highContrast: string;
  highContrastHint: string;
  accent: string;
  accentHint: string;
  accents: Record<"purple" | "cyan" | "pink" | "gold", string>;
  arcade: string;
  arcadeMute: string;
  arcadeMuteHint: string;
  startScreen: string;
  startScreenHint: string;
  starts: Record<"home" | "projects" | "arcade", string>;
  startNeedsSignIn: string;
  building: string;
  defaultModel: string;
  defaultModelHint: string;
  turboPro: string;
  followUps: string;
  followUpsHint: string;
  enterKey: string;
  enterKeyHint: string;
  enters: Record<"send" | "newline", string>;
  privacy: string;
  clearTemp: string;
  clearTempHint: string;
  clearTempDone: string;
  cookies: string;
  cookiesHint: string;
  cookiesSaved: string;
  resetPrefs: string;
  resetPrefsHint: string;
  resetPrefsDone: string;
  info: string;
  support: string;
  privacyPolicy: string;
  terms: string;
};

export const GROUPS_COPY: Record<Lang, GroupCopy> = localized<GroupCopy>({
  he: {
    headings: { account: "חשבון", display: "תצוגה", sound: "צליל", create: "בנייה", more: "עוד" },
    sections: {
      profile: { title: "פרופיל", sub: "שם, תמונה ובאנר" },
      language: { title: "שפת הממשק", sub: "" },
      security: { title: "חשבון ואבטחה", sub: "סיסמה, היסטוריית שיחות ומכשירים" },
      plan: { title: "מנוי וקרדיטים", sub: "המנוי, הקרדיטים והתיקונים שלכם" },
      notifications: { title: "התראות", sub: "מתי Cravio מעדכן אתכם" },
      appearance: { title: "מראה", sub: "ערכת נושא וצבע הדגשה" },
      accessibility: { title: "נגישות", sub: "גודל טקסט, תנועה, ניגודיות וסוללה" },
      start: { title: "מסך פתיחה", sub: "לאן להגיע כשפותחים את Cravio" },
      sounds: { title: "צלילים", sub: "צלילי האפליקציה, רטט וארקייד" },
      voice: { title: "הקול של Cravio", sub: "" },
      building: { title: "בנייה ו-AI", sub: "מודל, הצעות ומקש Enter" },
      personal: { title: "הוראות וזיכרון", sub: "מה Cravio יודע עליכם" },
      privacy: { title: "פרטיות", sub: "עוגיות ונתונים בדפדפן הזה" },
      help: { title: "מידע ועזרה", sub: "תמיכה, פרטיות ותנאי שימוש" },
    },
    back: "חזרה",
    browserOnly: "נשמר בדפדפן הזה בלבד, גם בלי להתחבר.",
    signInCta: "התחברות",
    signInAccount: "התחברו כדי לנהל את ההגדרות של החשבון שלכם.",
    accessibility: "נגישות",
    reduceMotion: "הפחתת תנועה",
    reduceMotionHint: "עוצר אנימציות, מעברים וקישוטים זזים",
    highContrast: "ניגודיות גבוהה",
    highContrastHint: "טקסט משני וקווי מסגרת חזקים יותר",
    accent: "צבע הדגשה",
    accentHint: "הצבע של הכפתורים הראשיים וההדגשות",
    accents: { purple: "סגול", cyan: "טורקיז", pink: "ורוד", gold: "זהב" },
    arcade: "ארקייד",
    arcadeMute: "השתקת צלילי הארקייד",
    arcadeMuteHint: "משחקים בארקייד ובקישורים משותפים מתחילים בלי צליל",
    startScreen: "מסך פתיחה",
    startScreenHint: "לאן להגיע כשפותחים את Cravio",
    starts: { home: "דף הבית", projects: "היצירות שלי", arcade: "ארקייד" },
    startNeedsSignIn: "״היצירות שלי״ נפתח אחרי התחברות; עד אז נפתח דף הבית.",
    building: "בנייה",
    defaultModel: "מודל ברירת מחדל",
    defaultModelHint: "המודל שנבחר כשפותחים את תיבת הבנייה",
    turboPro: "למנויי Pro",
    followUps: "הצעות המשך אחרי בנייה",
    followUpsHint: "רעיונות קצרים למה לשפר, מתחת לסיכום הבנייה",
    enterKey: "מקש Enter",
    enterKeyHint: "במחשב. בטלפון Enter תמיד יורד שורה.",
    enters: { send: "Enter שולח", newline: "Enter יורד שורה (Ctrl+Enter שולח)" },
    privacy: "פרטיות ונתונים בדפדפן",
    clearTemp: "ניקוי היסטוריית חיפוש ונתונים זמניים",
    clearTempHint: "חיפושים בארקייד ובחירות אחרונות במכשיר הזה",
    clearTempDone: "ההיסטוריה נוקתה",
    cookies: "העדפות עוגיות",
    cookiesHint: "אפשר לשנות בכל רגע",
    cookiesSaved: "העדפות העוגיות נשמרו",
    resetPrefs: "איפוס העדפות הדפדפן",
    resetPrefsHint: "מחזיר מראה, צלילים ונגישות לברירת המחדל. יצירות, טיוטות והתחברות לא נפגעות.",
    resetPrefsDone: "העדפות הדפדפן אופסו",
    info: "מידע ועזרה",
    support: "תמיכה",
    privacyPolicy: "מדיניות פרטיות",
    terms: "תנאי שימוש",
  },
  en: {
    headings: { account: "Account", display: "Display", sound: "Sound", create: "Building", more: "More" },
    sections: {
      profile: { title: "Profile", sub: "Name, picture and banner" },
      language: { title: "Interface language", sub: "" },
      security: { title: "Account & security", sub: "Password, chat history and devices" },
      plan: { title: "Plan & credits", sub: "Your plan, credits and fixes" },
      notifications: { title: "Notifications", sub: "When Cravio lets you know" },
      appearance: { title: "Appearance", sub: "Theme and accent colour" },
      accessibility: { title: "Accessibility", sub: "Text size, motion, contrast and battery" },
      start: { title: "Start screen", sub: "Where to go when you open Cravio" },
      sounds: { title: "Sounds", sub: "App sounds, vibration and arcade" },
      voice: { title: "Cravio's voice", sub: "" },
      building: { title: "Building & AI", sub: "Model, suggestions and the Enter key" },
      personal: { title: "Instructions & memory", sub: "What Cravio knows about you" },
      privacy: { title: "Privacy", sub: "Cookies and data in this browser" },
      help: { title: "Info & help", sub: "Support, privacy and terms" },
    },
    back: "Back",
    browserOnly: "Kept in this browser only, no sign-in needed.",
    signInCta: "Sign in",
    signInAccount: "Sign in to manage your account settings.",
    accessibility: "Accessibility",
    reduceMotion: "Reduce motion",
    reduceMotionHint: "Stops animations, transitions and moving decorations",
    highContrast: "High contrast",
    highContrastHint: "Stronger secondary text and outlines",
    accent: "Accent colour",
    accentHint: "The colour of the main buttons and highlights",
    accents: { purple: "Purple", cyan: "Cyan", pink: "Pink", gold: "Gold" },
    arcade: "Arcade",
    arcadeMute: "Mute arcade sounds",
    arcadeMuteHint: "Games in the Arcade and in shared links start silent",
    startScreen: "Start screen",
    startScreenHint: "Where Cravio opens",
    starts: { home: "Home", projects: "My creations", arcade: "Arcade" },
    startNeedsSignIn: "“My creations” opens once you sign in; until then, Home.",
    building: "Building",
    defaultModel: "Default model",
    defaultModelHint: "The model picked when the build box opens",
    turboPro: "Pro members",
    followUps: "Follow-up suggestions after a build",
    followUpsHint: "Short ideas for what to improve, under the build summary",
    enterKey: "Enter key",
    enterKeyHint: "On a computer. On a phone, Enter always adds a line.",
    enters: { send: "Enter sends", newline: "Enter adds a line (Ctrl+Enter sends)" },
    privacy: "Privacy & browser data",
    clearTemp: "Clear search history and temporary data",
    clearTempHint: "Arcade searches and recent picks on this device",
    clearTempDone: "History cleared",
    cookies: "Cookie preferences",
    cookiesHint: "Change them any time",
    cookiesSaved: "Cookie preferences saved",
    resetPrefs: "Reset browser preferences",
    resetPrefsHint: "Look, sounds and accessibility go back to the defaults. Creations, drafts and sign-in stay.",
    resetPrefsDone: "Browser preferences reset",
    info: "Info & help",
    support: "Support",
    privacyPolicy: "Privacy policy",
    terms: "Terms of use",
  },
  ar: {
    headings: { account: "الحساب", display: "العرض", sound: "الصوت", create: "البناء", more: "المزيد" },
    sections: {
      profile: { title: "الملف الشخصي", sub: "الاسم والصورة والغلاف" },
      language: { title: "لغة الواجهة", sub: "" },
      security: { title: "الحساب والأمان", sub: "كلمة المرور وسجل المحادثات والأجهزة" },
      plan: { title: "الاشتراك والرصيد", sub: "اشتراكك ورصيدك وإصلاحاتك" },
      notifications: { title: "الإشعارات", sub: "متى يُعلمك Cravio" },
      appearance: { title: "المظهر", sub: "السمة ولون التمييز" },
      accessibility: { title: "إمكانية الوصول", sub: "حجم النص والحركة والتباين والبطارية" },
      start: { title: "شاشة البداية", sub: "أين تصل عند فتح Cravio" },
      sounds: { title: "الأصوات", sub: "أصوات التطبيق والاهتزاز والأركيد" },
      voice: { title: "صوت Cravio", sub: "" },
      building: { title: "البناء والذكاء الاصطناعي", sub: "النموذج والاقتراحات ومفتاح Enter" },
      personal: { title: "التعليمات والذاكرة", sub: "ما يعرفه Cravio عنك" },
      privacy: { title: "الخصوصية", sub: "ملفات الارتباط والبيانات في هذا المتصفح" },
      help: { title: "معلومات ومساعدة", sub: "الدعم والخصوصية والشروط" },
    },
    back: "رجوع",
    browserOnly: "يُحفظ في هذا المتصفح فقط، دون الحاجة لتسجيل الدخول.",
    signInCta: "تسجيل الدخول",
    signInAccount: "سجّل الدخول لإدارة إعدادات حسابك.",
    accessibility: "إمكانية الوصول",
    reduceMotion: "تقليل الحركة",
    reduceMotionHint: "يوقف الرسوم المتحركة والانتقالات والزينة المتحركة",
    highContrast: "تباين عالٍ",
    highContrastHint: "نص ثانوي وحدود أوضح",
    accent: "لون التمييز",
    accentHint: "لون الأزرار الرئيسية والتمييزات",
    accents: { purple: "بنفسجي", cyan: "سماوي", pink: "وردي", gold: "ذهبي" },
    arcade: "الأركيد",
    arcadeMute: "كتم أصوات الأركيد",
    arcadeMuteHint: "تبدأ الألعاب في الأركيد والروابط المشتركة بلا صوت",
    startScreen: "شاشة البدء",
    startScreenHint: "أين يفتح Cravio",
    starts: { home: "الرئيسية", projects: "إبداعاتي", arcade: "الأركيد" },
    startNeedsSignIn: "تُفتح «إبداعاتي» بعد تسجيل الدخول؛ حتى ذلك الحين الرئيسية.",
    building: "البناء",
    defaultModel: "النموذج الافتراضي",
    defaultModelHint: "النموذج المختار عند فتح مربع البناء",
    turboPro: "لمشتركي Pro",
    followUps: "اقتراحات متابعة بعد البناء",
    followUpsHint: "أفكار قصيرة للتحسين تحت ملخص البناء",
    enterKey: "مفتاح Enter",
    enterKeyHint: "على الكمبيوتر. على الهاتف يضيف Enter سطرًا دائمًا.",
    enters: { send: "Enter يرسل", newline: "Enter يضيف سطرًا (Ctrl+Enter يرسل)" },
    privacy: "الخصوصية وبيانات المتصفح",
    clearTemp: "مسح سجل البحث والبيانات المؤقتة",
    clearTempHint: "عمليات البحث في الأركيد والاختيارات الأخيرة على هذا الجهاز",
    clearTempDone: "تم مسح السجل",
    cookies: "تفضيلات ملفات تعريف الارتباط",
    cookiesHint: "يمكنك تغييرها في أي وقت",
    cookiesSaved: "تم حفظ التفضيلات",
    resetPrefs: "إعادة تعيين تفضيلات المتصفح",
    resetPrefsHint: "يعود المظهر والأصوات وإمكانية الوصول إلى الإعدادات الافتراضية. الإبداعات والمسودات وتسجيل الدخول تبقى.",
    resetPrefsDone: "تمت إعادة تعيين تفضيلات المتصفح",
    info: "معلومات ومساعدة",
    support: "الدعم",
    privacyPolicy: "سياسة الخصوصية",
    terms: "شروط الاستخدام",
  },
  ru: {
    headings: { account: "Аккаунт", display: "Экран", sound: "Звук", create: "Создание", more: "Ещё" },
    sections: {
      profile: { title: "Профиль", sub: "Имя, фото и баннер" },
      language: { title: "Язык интерфейса", sub: "" },
      security: { title: "Аккаунт и безопасность", sub: "Пароль, история чатов и устройства" },
      plan: { title: "Подписка и кредиты", sub: "Ваша подписка, кредиты и исправления" },
      notifications: { title: "Уведомления", sub: "Когда Cravio сообщает вам" },
      appearance: { title: "Оформление", sub: "Тема и цвет акцента" },
      accessibility: { title: "Доступность", sub: "Размер текста, движение, контраст и батарея" },
      start: { title: "Стартовый экран", sub: "Куда попадать при открытии Cravio" },
      sounds: { title: "Звуки", sub: "Звуки приложения, вибрация и аркада" },
      voice: { title: "Голос Cravio", sub: "" },
      building: { title: "Создание и ИИ", sub: "Модель, подсказки и клавиша Enter" },
      personal: { title: "Инструкции и память", sub: "Что Cravio знает о вас" },
      privacy: { title: "Конфиденциальность", sub: "Cookie и данные в этом браузере" },
      help: { title: "Информация и помощь", sub: "Поддержка, конфиденциальность и условия" },
    },
    back: "Назад",
    browserOnly: "Хранится только в этом браузере, вход не нужен.",
    signInCta: "Войти",
    signInAccount: "Войдите, чтобы управлять настройками аккаунта.",
    accessibility: "Доступность",
    reduceMotion: "Меньше движения",
    reduceMotionHint: "Отключает анимации, переходы и движущиеся украшения",
    highContrast: "Высокий контраст",
    highContrastHint: "Более чёткий второстепенный текст и рамки",
    accent: "Акцентный цвет",
    accentHint: "Цвет главных кнопок и выделений",
    accents: { purple: "Фиолетовый", cyan: "Бирюзовый", pink: "Розовый", gold: "Золотой" },
    arcade: "Аркада",
    arcadeMute: "Без звука в аркаде",
    arcadeMuteHint: "Игры в аркаде и по общим ссылкам начинаются без звука",
    startScreen: "Стартовый экран",
    startScreenHint: "Где открывается Cravio",
    starts: { home: "Главная", projects: "Мои творения", arcade: "Аркада" },
    startNeedsSignIn: "«Мои творения» откроются после входа; до тех пор — главная.",
    building: "Создание",
    defaultModel: "Модель по умолчанию",
    defaultModelHint: "Модель, выбранная при открытии поля создания",
    turboPro: "Для Pro",
    followUps: "Подсказки после сборки",
    followUpsHint: "Короткие идеи для улучшения под итогом сборки",
    enterKey: "Клавиша Enter",
    enterKeyHint: "На компьютере. На телефоне Enter всегда переносит строку.",
    enters: { send: "Enter отправляет", newline: "Enter — новая строка (Ctrl+Enter отправляет)" },
    privacy: "Приватность и данные браузера",
    clearTemp: "Очистить историю поиска и временные данные",
    clearTempHint: "Поиски в аркаде и недавний выбор на этом устройстве",
    clearTempDone: "История очищена",
    cookies: "Настройки cookie",
    cookiesHint: "Можно изменить в любой момент",
    cookiesSaved: "Настройки cookie сохранены",
    resetPrefs: "Сбросить настройки браузера",
    resetPrefsHint: "Вид, звуки и доступность вернутся к стандартным. Творения, черновики и вход сохранятся.",
    resetPrefsDone: "Настройки браузера сброшены",
    info: "Информация и помощь",
    support: "Поддержка",
    privacyPolicy: "Политика конфиденциальности",
    terms: "Условия использования",
  },
  es: {
    headings: { account: "Cuenta", display: "Pantalla", sound: "Sonido", create: "Creación", more: "Más" },
    sections: {
      profile: { title: "Perfil", sub: "Nombre, foto y portada" },
      language: { title: "Idioma de la interfaz", sub: "" },
      security: { title: "Cuenta y seguridad", sub: "Contraseña, historial de chats y dispositivos" },
      plan: { title: "Plan y créditos", sub: "Tu plan, créditos y arreglos" },
      notifications: { title: "Notificaciones", sub: "Cuándo te avisa Cravio" },
      appearance: { title: "Apariencia", sub: "Tema y color de acento" },
      accessibility: { title: "Accesibilidad", sub: "Tamaño del texto, movimiento, contraste y batería" },
      start: { title: "Pantalla de inicio", sub: "Adónde ir al abrir Cravio" },
      sounds: { title: "Sonidos", sub: "Sonidos de la app, vibración y arcade" },
      voice: { title: "La voz de Cravio", sub: "" },
      building: { title: "Creación e IA", sub: "Modelo, sugerencias y la tecla Enter" },
      personal: { title: "Instrucciones y memoria", sub: "Lo que Cravio sabe de ti" },
      privacy: { title: "Privacidad", sub: "Cookies y datos en este navegador" },
      help: { title: "Información y ayuda", sub: "Soporte, privacidad y condiciones" },
    },
    back: "Atrás",
    browserOnly: "Se guarda solo en este navegador, sin iniciar sesión.",
    signInCta: "Iniciar sesión",
    signInAccount: "Inicia sesión para gestionar los ajustes de tu cuenta.",
    accessibility: "Accesibilidad",
    reduceMotion: "Reducir movimiento",
    reduceMotionHint: "Detiene animaciones, transiciones y adornos en movimiento",
    highContrast: "Alto contraste",
    highContrastHint: "Texto secundario y bordes más marcados",
    accent: "Color de acento",
    accentHint: "El color de los botones principales y los resaltados",
    accents: { purple: "Morado", cyan: "Cian", pink: "Rosa", gold: "Dorado" },
    arcade: "Arcade",
    arcadeMute: "Silenciar el arcade",
    arcadeMuteHint: "Los juegos del Arcade y de enlaces compartidos empiezan sin sonido",
    startScreen: "Pantalla de inicio",
    startScreenHint: "Dónde se abre Cravio",
    starts: { home: "Inicio", projects: "Mis creaciones", arcade: "Arcade" },
    startNeedsSignIn: "«Mis creaciones» se abre al iniciar sesión; hasta entonces, Inicio.",
    building: "Creación",
    defaultModel: "Modelo predeterminado",
    defaultModelHint: "El modelo elegido al abrir el cuadro de creación",
    turboPro: "Para Pro",
    followUps: "Sugerencias tras crear",
    followUpsHint: "Ideas breves para mejorar, bajo el resumen de la creación",
    enterKey: "Tecla Enter",
    enterKeyHint: "En el ordenador. En el móvil, Enter siempre añade una línea.",
    enters: { send: "Enter envía", newline: "Enter añade una línea (Ctrl+Enter envía)" },
    privacy: "Privacidad y datos del navegador",
    clearTemp: "Borrar historial de búsqueda y datos temporales",
    clearTempHint: "Búsquedas del Arcade y elecciones recientes en este dispositivo",
    clearTempDone: "Historial borrado",
    cookies: "Preferencias de cookies",
    cookiesHint: "Puedes cambiarlas cuando quieras",
    cookiesSaved: "Preferencias de cookies guardadas",
    resetPrefs: "Restablecer preferencias del navegador",
    resetPrefsHint: "Apariencia, sonidos y accesibilidad vuelven a lo predeterminado. Creaciones, borradores y sesión se mantienen.",
    resetPrefsDone: "Preferencias del navegador restablecidas",
    info: "Información y ayuda",
    support: "Soporte",
    privacyPolicy: "Política de privacidad",
    terms: "Términos de uso",
  },
});

export const groupsCopy = (lang: Lang): GroupCopy => GROUPS_COPY[lang] ?? GROUPS_COPY.en;
