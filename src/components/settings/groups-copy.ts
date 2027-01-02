// Words for the settings window's six groups and the browser-only settings in them.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type SettingsGroup = "profile" | "appearance" | "experience" | "ai" | "security" | "usage";

type GroupCopy = {
  groups: Record<SettingsGroup, { title: string; sub: string; /** On a phone, under the icon. */ short: string }>;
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
    groups: {
      profile: { title: "פרופיל ושפה", sub: "שם, תמונה, באנר ושפת הממשק", short: "פרופיל ושפה" },
      appearance: { title: "מראה ונגישות", sub: "ערכת נושא, גודל טקסט, תנועה, ניגודיות וצבע", short: "מראה" },
      experience: { title: "חוויה וצלילים", sub: "צלילים, רטט, חיסכון בסוללה ומסך פתיחה", short: "צלילים" },
      ai: { title: "בנייה ו-AI", sub: "הוראות אישיות, מודל, הצעות ומקש Enter", short: "בנייה ו-AI" },
      security: { title: "חשבון ואבטחה", sub: "סיסמה, היסטוריית שיחות ומכשירים", short: "אבטחה" },
      usage: { title: "שימוש, פרטיות ומידע", sub: "קרדיטים, התראות, עוגיות ונתונים בדפדפן", short: "פרטיות" },
    },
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
    groups: {
      profile: { title: "Profile & language", sub: "Name, picture, banner and app language", short: "Profile & language" },
      appearance: { title: "Appearance & accessibility", sub: "Theme, text size, motion, contrast and colour", short: "Appearance" },
      experience: { title: "Experience & sounds", sub: "Sounds, vibration, battery saver and start screen", short: "Sounds" },
      ai: { title: "Building & AI", sub: "Personal instructions, model, suggestions and Enter", short: "Building & AI" },
      security: { title: "Account & security", sub: "Password, chat history and devices", short: "Security" },
      usage: { title: "Usage, privacy & info", sub: "Credits, alerts, cookies and browser data", short: "Privacy" },
    },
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
    groups: {
      profile: { title: "الملف الشخصي واللغة", sub: "الاسم والصورة واللافتة ولغة التطبيق", short: "الملف واللغة" },
      appearance: { title: "المظهر وإمكانية الوصول", sub: "السمة وحجم النص والحركة والتباين واللون", short: "المظهر" },
      experience: { title: "التجربة والأصوات", sub: "الأصوات والاهتزاز وتوفير البطارية وشاشة البدء", short: "الأصوات" },
      ai: { title: "البناء والذكاء الاصطناعي", sub: "التعليمات الشخصية والنموذج والاقتراحات ومفتاح Enter", short: "البناء والذكاء" },
      security: { title: "الحساب والأمان", sub: "كلمة المرور وسجل المحادثات والأجهزة", short: "الأمان" },
      usage: { title: "الاستخدام والخصوصية والمعلومات", sub: "الأرصدة والتنبيهات وملفات تعريف الارتباط وبيانات المتصفح", short: "الخصوصية" },
    },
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
    groups: {
      profile: { title: "Профиль и язык", sub: "Имя, фото, баннер и язык интерфейса", short: "Профиль и язык" },
      appearance: { title: "Вид и доступность", sub: "Тема, размер текста, движение, контраст и цвет", short: "Вид" },
      experience: { title: "Опыт и звуки", sub: "Звуки, вибрация, экономия заряда и стартовый экран", short: "Звуки" },
      ai: { title: "Создание и ИИ", sub: "Личные инструкции, модель, подсказки и Enter", short: "Создание и ИИ" },
      security: { title: "Аккаунт и безопасность", sub: "Пароль, история чатов и устройства", short: "Защита" },
      usage: { title: "Использование, приватность и информация", sub: "Кредиты, уведомления, cookie и данные браузера", short: "Приватность" },
    },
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
    groups: {
      profile: { title: "Perfil e idioma", sub: "Nombre, foto, banner e idioma de la app", short: "Perfil e idioma" },
      appearance: { title: "Apariencia y accesibilidad", sub: "Tema, tamaño de texto, movimiento, contraste y color", short: "Apariencia" },
      experience: { title: "Experiencia y sonidos", sub: "Sonidos, vibración, ahorro de batería y pantalla de inicio", short: "Sonidos" },
      ai: { title: "Creación e IA", sub: "Instrucciones personales, modelo, sugerencias y Enter", short: "Creación e IA" },
      security: { title: "Cuenta y seguridad", sub: "Contraseña, historial de chats y dispositivos", short: "Seguridad" },
      usage: { title: "Uso, privacidad e información", sub: "Créditos, avisos, cookies y datos del navegador", short: "Privacidad" },
    },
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
