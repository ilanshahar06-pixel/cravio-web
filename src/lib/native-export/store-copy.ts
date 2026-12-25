import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** Text for the "Export to the stores" button and the tabs of the export window. */
export type StoreCopy = {
  button: string;
  buttonShort: string;
  tabIos: string;
  tabAndroid: string;
  tabAssets: string;
  iosIncludes: string;
  apk: string;
  aab: string;
  keystoreNote: string;
  manifest: string;
  subtitle: string;
  shortDesc: string;
  fullDesc: string;
  privacyTemplate: string;
};

export const STORE_COPY: Record<Lang, StoreCopy> = localized({
  he: {
    button: "ייצוא לחנויות (App Store & Google Play)",
    buttonShort: "ייצוא לחנויות",
    tabIos: "App Store",
    tabAndroid: "Google Play",
    tabAssets: "נכסי חנות",
    iosIncludes: "כולל את כל גדלי האייקון (20–1024), Info.plist עם שם, מסך פתיחה והרשאות, ו-README בעברית ובאנגלית: Xcode, סימולטור, TestFlight ו-App Store Connect.",
    apk: "APK – התקנה ישירה בטלפון",
    aab: "AAB חתום – להעלאה ל-Play Console",
    keystoreNote: "ה-ZIP כולל גם את מפתח החתימה. שמרו אותו במקום בטוח – תצטרכו אותו לכל עדכון בחנות.",
    manifest: "קובץ ה-Manifest",
    subtitle: "סלוגן (עד 30 תווים)",
    shortDesc: "תיאור קצר (עד 80 תווים)",
    fullDesc: "תיאור מלא",
    privacyTemplate: "תבנית מדיניות פרטיות",
  },
  en: {
    button: "Export to the stores (App Store & Google Play)",
    buttonShort: "Export to stores",
    tabIos: "App Store",
    tabAndroid: "Google Play",
    tabAssets: "Store assets",
    iosIncludes: "Includes every icon size (20–1024), an Info.plist with name, launch screen and permissions, and a Hebrew/English README: Xcode, simulator, TestFlight and App Store Connect.",
    apk: "APK – install directly on a phone",
    aab: "Signed AAB – upload to Play Console",
    keystoreNote: "The ZIP also holds the signing key. Keep it safe – you need it for every store update.",
    manifest: "The manifest",
    subtitle: "Slogan (up to 30 characters)",
    shortDesc: "Short description (up to 80 characters)",
    fullDesc: "Full description",
    privacyTemplate: "Privacy policy template",
  },
  ar: {
    button: "التصدير إلى المتاجر (App Store و Google Play)",
    buttonShort: "التصدير إلى المتاجر",
    tabIos: "App Store",
    tabAndroid: "Google Play",
    tabAssets: "أصول المتجر",
    iosIncludes: "يتضمن كل مقاسات الأيقونة (20–1024)، وملف Info.plist بالاسم وشاشة البدء والأذونات، وملف README بالعبرية والإنجليزية: Xcode والمحاكي وTestFlight وApp Store Connect.",
    apk: "APK – تثبيت مباشر على الهاتف",
    aab: "AAB موقّع – للرفع إلى Play Console",
    keystoreNote: "يحتوي ملف ZIP أيضًا على مفتاح التوقيع. احفظه بأمان – ستحتاجه لكل تحديث في المتجر.",
    manifest: "ملف الـ Manifest",
    subtitle: "الشعار (حتى 30 حرفًا)",
    shortDesc: "وصف قصير (حتى 80 حرفًا)",
    fullDesc: "الوصف الكامل",
    privacyTemplate: "نموذج سياسة الخصوصية",
  },
  ru: {
    button: "Экспорт в магазины (App Store и Google Play)",
    buttonShort: "Экспорт в магазины",
    tabIos: "App Store",
    tabAndroid: "Google Play",
    tabAssets: "Материалы для магазина",
    iosIncludes: "Все размеры иконки (20–1024), Info.plist с названием, экраном запуска и разрешениями, и README на иврите и английском: Xcode, симулятор, TestFlight и App Store Connect.",
    apk: "APK – установка прямо на телефон",
    aab: "Подписанный AAB – для Play Console",
    keystoreNote: "В ZIP также лежит ключ подписи. Сохраните его – он нужен для каждого обновления в магазине.",
    manifest: "Файл manifest",
    subtitle: "Слоган (до 30 символов)",
    shortDesc: "Краткое описание (до 80 символов)",
    fullDesc: "Полное описание",
    privacyTemplate: "Шаблон политики конфиденциальности",
  },
  es: {
    button: "Exportar a las tiendas (App Store y Google Play)",
    buttonShort: "Exportar a tiendas",
    tabIos: "App Store",
    tabAndroid: "Google Play",
    tabAssets: "Recursos de tienda",
    iosIncludes: "Incluye todos los tamaños de icono (20–1024), un Info.plist con nombre, pantalla de inicio y permisos, y un README en hebreo e inglés: Xcode, simulador, TestFlight y App Store Connect.",
    apk: "APK – instalar directo en el móvil",
    aab: "AAB firmado – subir a Play Console",
    keystoreNote: "El ZIP también trae la clave de firma. Guárdala bien: la necesitas para cada actualización.",
    manifest: "El manifest",
    subtitle: "Eslogan (hasta 30 caracteres)",
    shortDesc: "Descripción corta (hasta 80 caracteres)",
    fullDesc: "Descripción completa",
    privacyTemplate: "Plantilla de política de privacidad",
  },
});
