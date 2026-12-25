import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** Words for the share page, the install banner, native export and the Pro badge. */
export type GrowthCopy = {
  upgrade: string;
  appButton: string;
  editCode: string;
  saveCode: string;
  cancel: string;
  codeSaved: string;
  upgradeHint: string;
  proOnly: string;
  // Share page
  remix: string;
  remixLocked: string;
  remixing: string;
  remixNeedsSignIn: string;
  copyLink: string;
  linkCopied: string;
  share: string;
  shareText: string;
  qr: string;
  qrHint: string;
  phone: string;
  tablet: string;
  desktop: string;
  by: string;
  followers: string;
  creations: string;
  views: string;
  follow: string;
  following: string;
  makeYourOwn: string;
  unavailable: string;
  // Install banner
  installTitle: string;
  installAndroid: string;
  installAndroidManual: string;
  installButton: string;
  installIos1: string;
  installIos2: string;
  installIos3: string;
  close: string;
  // Native export
  nativeTitle: string;
  nativeSub: string;
  nativePreviewTitle: string;
  nativePreviewBody: string;
  android: string;
  androidBody: string;
  buildAndroid: string;
  buildingAndroid: string;
  androidReady: string;
  androidFailed: string;
  androidManual: string;
  needsPublish: string;
  ios: string;
  iosBody: string;
  downloadXcode: string;
  iosSteps: string[];
  assets: string;
  assetsBody: string;
  downloadAssets: string;
  listing: string;
  listingName: string;
  listingTagline: string;
  listingDescription: string;
  listingKeywords: string;
  privacy: string;
  copied: string;
  copy: string;
  appStoreNote: string;
};

const he: GrowthCopy = {
  appButton: "אפליקציה",
  editCode: "ערוך קוד",
  saveCode: "שמור",
  cancel: "ביטול",
  codeSaved: "הקוד נשמר – הגרסה הקודמת נשמרה בהיסטוריה",
  upgrade: "שדרג ל-Pro",
  upgradeHint: "פתחו ייצוא לחנויות, עריכת קוד ומדיה ללא הגבלה",
  proOnly: "זמין במנוי Pro",
  remix: "רמיקס ב-Cravio",
  remixLocked: "היוצר נעל את היצירה לרמיקס",
  remixing: "יוצר עותק…",
  remixNeedsSignIn: "התחברו כדי לעשות רמיקס",
  copyLink: "העתק קישור",
  linkCopied: "הקישור הועתק!",
  share: "שתפו",
  shareText: "תראו מה יצרתי עם AI ב-Cravio ⚡",
  qr: "קוד QR",
  qrHint: "סרקו כדי לפתוח בטלפון",
  phone: "טלפון",
  tablet: "טאבלט",
  desktop: "מחשב",
  by: "מאת",
  followers: "עוקבים",
  creations: "יצירות",
  views: "צפיות",
  follow: "עקבו",
  following: "עוקבים ✓",
  makeYourOwn: "✨ צרו משלכם",
  unavailable: "😕 הפרויקט לא זמין",
  installTitle: "התקינו את האפליקציה",
  installAndroid: "הוסיפו למסך הבית בלחיצה אחת – נפתח כמו אפליקציה אמיתית.",
  installAndroidManual: "פתחו את תפריט הדפדפן ⋮ ובחרו ״התקנת אפליקציה״.",
  installButton: "התקנה",
  installIos1: "הקישו על כפתור השיתוף",
  installIos2: "גללו ובחרו ״הוספה למסך הבית״",
  installIos3: "הקישו ״הוסף״ – וזהו!",
  close: "סגירה",
  nativeTitle: "ייצוא לאפליקציה אמיתית",
  nativeSub: "Google Play ו-App Store – אייקונים, מסך פתיחה ותיאור לחנות מוכנים.",
  nativePreviewTitle: "ייצוא לחנויות – בלעדי ל-Pro",
  nativePreviewBody: "קבלו קובץ APK להתקנה ישירה, AAB חתום ל-Google Play ופרויקט Xcode ל-App Store.",
  android: "Android",
  androidBody: "APK להתקנה ישירה + AAB חתום להעלאה ל-Google Play.",
  buildAndroid: "בנו חבילת Android",
  buildingAndroid: "בונים את החבילה… (עד 2 דקות)",
  androidReady: "חבילת Android ירדה! בתוך ה-ZIP: APK, AAB ומפתח החתימה – שמרו אותו.",
  androidFailed: "שירות הבנייה לא הגיב. אפשר לבנות ידנית ב-PWABuilder עם הקישור:",
  androidManual: "פתחו ב-PWABuilder",
  needsPublish: "קודם פרסמו את היצירה – החבילה נבנית מהכתובת הציבורית שלה.",
  ios: "iPhone ו-iPad",
  iosBody: "פרויקט Xcode מוכן: היצירה ארוזה בפנים ועובדת גם בלי אינטרנט.",
  downloadXcode: "הורידו פרויקט Xcode",
  iosSteps: [
    "פתחו את הקובץ ‎.xcodeproj‎ ב-Xcode (על Mac).",
    "בחרו Team בלשונית Signing & Capabilities.",
    "Product → Archive, ואז Distribute App → TestFlight.",
    "אחרי בדיקה ב-TestFlight – שלחו לאישור App Store.",
  ],
  assets: "נכסי חנות",
  assetsBody: "כל גדלי האייקונים (1024 עד התראות), מסך פתיחה ותיאור ב-5 שפות.",
  downloadAssets: "הורידו נכסי חנות",
  listing: "תיאור לחנות",
  listingName: "שם",
  listingTagline: "שורת תיאור",
  listingDescription: "תיאור",
  listingKeywords: "מילות מפתח",
  privacy: "מדיניות פרטיות (טיוטה)",
  copied: "הועתק!",
  copy: "העתק",
  appStoreNote: "Apple דורשת ערך מעבר לאתר עטוף – יצירות אינטראקטיביות (משחקים, כלים) עוברות הכי טוב.",
};

const en: GrowthCopy = {
  appButton: "App",
  editCode: "Edit code",
  saveCode: "Save",
  cancel: "Cancel",
  codeSaved: "Code saved – the previous version is in history",
  upgrade: "Upgrade to Pro",
  upgradeHint: "Unlock store export, code editing and unlimited media",
  proOnly: "Available on Pro",
  remix: "Remix on Cravio",
  remixLocked: "The creator locked this for remix",
  remixing: "Making your copy…",
  remixNeedsSignIn: "Sign in to remix",
  copyLink: "Copy link",
  linkCopied: "Link copied!",
  share: "Share",
  shareText: "Look what I made with AI on Cravio ⚡",
  qr: "QR code",
  qrHint: "Scan to open on your phone",
  phone: "Phone",
  tablet: "Tablet",
  desktop: "Desktop",
  by: "by",
  followers: "followers",
  creations: "creations",
  views: "views",
  follow: "Follow",
  following: "Following ✓",
  makeYourOwn: "✨ Make your own",
  unavailable: "😕 This project isn't available",
  installTitle: "Install this app",
  installAndroid: "Add it to your home screen in one tap – it opens like a real app.",
  installAndroidManual: "Open the browser menu ⋮ and choose “Install app”.",
  installButton: "Install",
  installIos1: "Tap the Share button",
  installIos2: "Scroll and choose “Add to Home Screen”",
  installIos3: "Tap “Add” – that's it!",
  close: "Close",
  nativeTitle: "Export as a real app",
  nativeSub: "Google Play and App Store – icons, splash screen and store listing ready.",
  nativePreviewTitle: "Store export – Pro exclusive",
  nativePreviewBody: "Get an APK for direct install, a signed AAB for Google Play and an Xcode project for the App Store.",
  android: "Android",
  androidBody: "APK for direct install + signed AAB to upload to Google Play.",
  buildAndroid: "Build Android package",
  buildingAndroid: "Building your package… (up to 2 minutes)",
  androidReady: "Android package downloaded! Inside the ZIP: APK, AAB and your signing key – keep it safe.",
  androidFailed: "The build service didn't respond. You can build it manually on PWABuilder with:",
  androidManual: "Open in PWABuilder",
  needsPublish: "Publish the creation first – the package is built from its public address.",
  ios: "iPhone & iPad",
  iosBody: "A ready Xcode project: your creation is bundled inside and works offline.",
  downloadXcode: "Download Xcode project",
  iosSteps: [
    "Open the .xcodeproj file in Xcode (on a Mac).",
    "Pick your Team under Signing & Capabilities.",
    "Product → Archive, then Distribute App → TestFlight.",
    "After testing in TestFlight, submit for App Store review.",
  ],
  assets: "Store assets",
  assetsBody: "Every icon size (1024 down to notification), splash screen and listing in 5 languages.",
  downloadAssets: "Download store assets",
  listing: "Store listing",
  listingName: "Name",
  listingTagline: "Tagline",
  listingDescription: "Description",
  listingKeywords: "Keywords",
  privacy: "Privacy policy (draft)",
  copied: "Copied!",
  copy: "Copy",
  appStoreNote: "Apple expects more than a wrapped website – interactive creations (games, tools) pass best.",
};

const ar: GrowthCopy = {
  appButton: "تطبيق",
  editCode: "تحرير الكود",
  saveCode: "حفظ",
  cancel: "إلغاء",
  codeSaved: "تم حفظ الكود – النسخة السابقة محفوظة في السجل",
  upgrade: "الترقية إلى Pro",
  upgradeHint: "افتح التصدير للمتاجر وتحرير الكود والوسائط بلا حدود",
  proOnly: "متاح في Pro",
  remix: "ريمكس على Cravio",
  remixLocked: "قفل المبدع هذا العمل أمام الريمكس",
  remixing: "جارٍ إنشاء نسختك…",
  remixNeedsSignIn: "سجّل الدخول لعمل ريمكس",
  copyLink: "نسخ الرابط",
  linkCopied: "تم نسخ الرابط!",
  share: "مشاركة",
  shareText: "شاهد ما صنعته بالذكاء الاصطناعي على Cravio ⚡",
  qr: "رمز QR",
  qrHint: "امسح لفتحه على هاتفك",
  phone: "هاتف",
  tablet: "جهاز لوحي",
  desktop: "حاسوب",
  by: "بواسطة",
  followers: "متابعون",
  creations: "إبداعات",
  views: "مشاهدات",
  follow: "متابعة",
  following: "تتابعه ✓",
  makeYourOwn: "✨ اصنع الخاص بك",
  unavailable: "😕 المشروع غير متاح",
  installTitle: "ثبّت التطبيق",
  installAndroid: "أضفه إلى الشاشة الرئيسية بلمسة واحدة – يفتح كتطبيق حقيقي.",
  installAndroidManual: "افتح قائمة المتصفح ⋮ واختر «تثبيت التطبيق».",
  installButton: "تثبيت",
  installIos1: "اضغط زر المشاركة",
  installIos2: "مرّر واختر «إضافة إلى الشاشة الرئيسية»",
  installIos3: "اضغط «إضافة» – هذا كل شيء!",
  close: "إغلاق",
  nativeTitle: "تصدير كتطبيق حقيقي",
  nativeSub: "Google Play وApp Store – الأيقونات وشاشة البداية ووصف المتجر جاهزة.",
  nativePreviewTitle: "التصدير للمتاجر – حصري لـ Pro",
  nativePreviewBody: "احصل على APK للتثبيت المباشر وAAB موقّع لـ Google Play ومشروع Xcode لـ App Store.",
  android: "Android",
  androidBody: "APK للتثبيت المباشر + AAB موقّع للرفع إلى Google Play.",
  buildAndroid: "بناء حزمة Android",
  buildingAndroid: "جارٍ بناء الحزمة… (حتى دقيقتين)",
  androidReady: "تم تنزيل حزمة Android! داخل الملف: APK وAAB ومفتاح التوقيع – احتفظ به.",
  androidFailed: "خدمة البناء لم تستجب. يمكنك البناء يدويًا في PWABuilder عبر:",
  androidManual: "افتح في PWABuilder",
  needsPublish: "انشر العمل أولًا – تُبنى الحزمة من عنوانه العام.",
  ios: "iPhone وiPad",
  iosBody: "مشروع Xcode جاهز: عملك مضمّن بالداخل ويعمل دون إنترنت.",
  downloadXcode: "تنزيل مشروع Xcode",
  iosSteps: [
    "افتح ملف ‎.xcodeproj‎ في Xcode (على Mac).",
    "اختر Team في Signing & Capabilities.",
    "Product ← Archive ثم Distribute App ← TestFlight.",
    "بعد الاختبار في TestFlight أرسله لمراجعة App Store.",
  ],
  assets: "أصول المتجر",
  assetsBody: "كل مقاسات الأيقونات (من 1024 حتى الإشعارات) وشاشة البداية والوصف بخمس لغات.",
  downloadAssets: "تنزيل أصول المتجر",
  listing: "وصف المتجر",
  listingName: "الاسم",
  listingTagline: "سطر تعريفي",
  listingDescription: "الوصف",
  listingKeywords: "كلمات مفتاحية",
  privacy: "سياسة الخصوصية (مسودة)",
  copied: "تم النسخ!",
  copy: "نسخ",
  appStoreNote: "تتوقع Apple أكثر من موقع مغلّف – الأعمال التفاعلية (ألعاب وأدوات) تُقبل بسهولة أكبر.",
};

const ru: GrowthCopy = {
  appButton: "Приложение",
  editCode: "Редактировать код",
  saveCode: "Сохранить",
  cancel: "Отмена",
  codeSaved: "Код сохранён – прежняя версия в истории",
  upgrade: "Перейти на Pro",
  upgradeHint: "Экспорт в магазины, редактирование кода и безлимитные медиа",
  proOnly: "Доступно в Pro",
  remix: "Ремикс в Cravio",
  remixLocked: "Автор закрыл ремикс",
  remixing: "Создаём копию…",
  remixNeedsSignIn: "Войдите, чтобы сделать ремикс",
  copyLink: "Копировать ссылку",
  linkCopied: "Ссылка скопирована!",
  share: "Поделиться",
  shareText: "Смотри, что я создал с ИИ в Cravio ⚡",
  qr: "QR-код",
  qrHint: "Отсканируйте, чтобы открыть на телефоне",
  phone: "Телефон",
  tablet: "Планшет",
  desktop: "Компьютер",
  by: "автор",
  followers: "подписчиков",
  creations: "работ",
  views: "просмотров",
  follow: "Подписаться",
  following: "Вы подписаны ✓",
  makeYourOwn: "✨ Создать своё",
  unavailable: "😕 Проект недоступен",
  installTitle: "Установите приложение",
  installAndroid: "Добавьте на главный экран одним касанием – откроется как настоящее приложение.",
  installAndroidManual: "Откройте меню браузера ⋮ и выберите «Установить приложение».",
  installButton: "Установить",
  installIos1: "Нажмите кнопку «Поделиться»",
  installIos2: "Прокрутите и выберите «На экран Домой»",
  installIos3: "Нажмите «Добавить» – готово!",
  close: "Закрыть",
  nativeTitle: "Экспорт в настоящее приложение",
  nativeSub: "Google Play и App Store – иконки, заставка и описание для магазина готовы.",
  nativePreviewTitle: "Экспорт в магазины – только для Pro",
  nativePreviewBody: "APK для прямой установки, подписанный AAB для Google Play и проект Xcode для App Store.",
  android: "Android",
  androidBody: "APK для прямой установки + подписанный AAB для Google Play.",
  buildAndroid: "Собрать пакет Android",
  buildingAndroid: "Собираем пакет… (до 2 минут)",
  androidReady: "Пакет Android скачан! В ZIP: APK, AAB и ключ подписи – сохраните его.",
  androidFailed: "Сервис сборки не ответил. Соберите вручную в PWABuilder по ссылке:",
  androidManual: "Открыть в PWABuilder",
  needsPublish: "Сначала опубликуйте работу – пакет собирается по её публичному адресу.",
  ios: "iPhone и iPad",
  iosBody: "Готовый проект Xcode: работа упакована внутрь и работает офлайн.",
  downloadXcode: "Скачать проект Xcode",
  iosSteps: [
    "Откройте файл .xcodeproj в Xcode (на Mac).",
    "Выберите Team в Signing & Capabilities.",
    "Product → Archive, затем Distribute App → TestFlight.",
    "После проверки в TestFlight отправьте на ревью App Store.",
  ],
  assets: "Материалы для магазина",
  assetsBody: "Все размеры иконок (от 1024 до уведомлений), заставка и описание на 5 языках.",
  downloadAssets: "Скачать материалы",
  listing: "Описание для магазина",
  listingName: "Название",
  listingTagline: "Слоган",
  listingDescription: "Описание",
  listingKeywords: "Ключевые слова",
  privacy: "Политика конфиденциальности (черновик)",
  copied: "Скопировано!",
  copy: "Копировать",
  appStoreNote: "Apple ждёт большего, чем обёрнутый сайт – интерактивные работы (игры, инструменты) проходят лучше.",
};

const es: GrowthCopy = {
  appButton: "App",
  editCode: "Editar código",
  saveCode: "Guardar",
  cancel: "Cancelar",
  codeSaved: "Código guardado: la versión anterior queda en el historial",
  upgrade: "Mejorar a Pro",
  upgradeHint: "Desbloquea exportación a tiendas, edición de código y medios ilimitados",
  proOnly: "Disponible en Pro",
  remix: "Remix en Cravio",
  remixLocked: "El creador bloqueó el remix",
  remixing: "Creando tu copia…",
  remixNeedsSignIn: "Inicia sesión para hacer remix",
  copyLink: "Copiar enlace",
  linkCopied: "¡Enlace copiado!",
  share: "Compartir",
  shareText: "Mira lo que creé con IA en Cravio ⚡",
  qr: "Código QR",
  qrHint: "Escanéalo para abrirlo en tu móvil",
  phone: "Móvil",
  tablet: "Tableta",
  desktop: "Escritorio",
  by: "por",
  followers: "seguidores",
  creations: "creaciones",
  views: "vistas",
  follow: "Seguir",
  following: "Siguiendo ✓",
  makeYourOwn: "✨ Crea la tuya",
  unavailable: "😕 Este proyecto no está disponible",
  installTitle: "Instala esta app",
  installAndroid: "Añádela a tu pantalla de inicio con un toque: se abre como una app real.",
  installAndroidManual: "Abre el menú del navegador ⋮ y elige «Instalar app».",
  installButton: "Instalar",
  installIos1: "Toca el botón Compartir",
  installIos2: "Desliza y elige «Añadir a pantalla de inicio»",
  installIos3: "Toca «Añadir» – ¡listo!",
  close: "Cerrar",
  nativeTitle: "Exportar como app real",
  nativeSub: "Google Play y App Store: iconos, pantalla de inicio y ficha de tienda listos.",
  nativePreviewTitle: "Exportación a tiendas – exclusivo Pro",
  nativePreviewBody: "Obtén un APK para instalar directamente, un AAB firmado para Google Play y un proyecto Xcode para la App Store.",
  android: "Android",
  androidBody: "APK para instalación directa + AAB firmado para subir a Google Play.",
  buildAndroid: "Generar paquete Android",
  buildingAndroid: "Generando tu paquete… (hasta 2 minutos)",
  androidReady: "¡Paquete Android descargado! En el ZIP: APK, AAB y tu clave de firma – guárdala bien.",
  androidFailed: "El servicio de compilación no respondió. Puedes generarlo a mano en PWABuilder con:",
  androidManual: "Abrir en PWABuilder",
  needsPublish: "Publica primero la creación: el paquete se genera desde su dirección pública.",
  ios: "iPhone y iPad",
  iosBody: "Un proyecto Xcode listo: tu creación va incluida y funciona sin conexión.",
  downloadXcode: "Descargar proyecto Xcode",
  iosSteps: [
    "Abre el archivo .xcodeproj en Xcode (en un Mac).",
    "Elige tu Team en Signing & Capabilities.",
    "Product → Archive y luego Distribute App → TestFlight.",
    "Tras probar en TestFlight, envíala a revisión de la App Store.",
  ],
  assets: "Recursos de tienda",
  assetsBody: "Todos los tamaños de icono (de 1024 a notificación), pantalla de inicio y ficha en 5 idiomas.",
  downloadAssets: "Descargar recursos",
  listing: "Ficha de tienda",
  listingName: "Nombre",
  listingTagline: "Eslogan",
  listingDescription: "Descripción",
  listingKeywords: "Palabras clave",
  privacy: "Política de privacidad (borrador)",
  copied: "¡Copiado!",
  copy: "Copiar",
  appStoreNote: "Apple espera más que una web envuelta: las creaciones interactivas (juegos, herramientas) pasan mejor.",
};

export const GROWTH_COPY: Record<Lang, GrowthCopy> = localized({ he, en, ar, ru, es });
