import type { Lang } from "@/lib/i18n";
import type { AuditArea } from "./audit";
import { localized } from "@/lib/langs";

export type AuditCopy = {
  areas: Record<AuditArea, string>;
  hints: Record<AuditArea, string>;
  fix: string;
  fixing: string;
  instant: string;
  aiRest: string;
  reached: string;
  free: string;
};

export const AUDIT_COPY: Record<Lang, AuditCopy> = localized({
  he: {
    areas: { speed: "מהירות טעינה", mobile: "מוכן למובייל", a11y: "נגישות וקריאות", stability: "יציבות ואבטחה" },
    hints: { speed: "משקל הקוד, סקריפטים חיצוניים, אנימציה", mobile: "מסך, אזורי לחיצה, גדלי טקסט", a11y: "ניגודיות, ARIA, כותרות", stability: "שגיאות, לולאות, https" },
    fix: "תקן הכל ל-100 ⚡",
    fixing: "מתקן…",
    instant: "תוקנו מיד {n} בעיות ✓",
    aiRest: "ה-AI מתקן את השאר – בחינם, בלי קרדיטים…",
    reached: "100! היצירה שלך מהירה, נגישה ויציבה 🎉",
    free: "חינם · בלי קרדיטים",
  },
  en: {
    areas: { speed: "Load speed", mobile: "Mobile ready", a11y: "Accessibility", stability: "Zero errors & security" },
    hints: { speed: "Code weight, external scripts, animation", mobile: "Screen fit, touch targets, text size", a11y: "Contrast, ARIA, headings", stability: "Errors, loops, https" },
    fix: "Auto-Fix to 100 ⚡",
    fixing: "Fixing…",
    instant: "{n} issues fixed instantly ✓",
    aiRest: "The AI is fixing the rest – free, no credits…",
    reached: "100! Your creation is fast, accessible and solid 🎉",
    free: "Free · no credits",
  },
  ar: {
    areas: { speed: "سرعة التحميل", mobile: "جاهز للجوال", a11y: "سهولة الوصول", stability: "بلا أخطاء وآمن" },
    hints: { speed: "حجم الكود، السكربتات الخارجية، الحركة", mobile: "ملاءمة الشاشة، مناطق اللمس، حجم النص", a11y: "التباين، ARIA، العناوين", stability: "الأخطاء، الحلقات، https" },
    fix: "أصلح الكل إلى 100 ⚡",
    fixing: "جارٍ الإصلاح…",
    instant: "تم إصلاح {n} مشكلات فورًا ✓",
    aiRest: "يصلح الذكاء الاصطناعي الباقي – مجانًا بلا أرصدة…",
    reached: "100! إبداعك سريع وسهل الوصول ومستقر 🎉",
    free: "مجاني · بلا أرصدة",
  },
  ru: {
    areas: { speed: "Скорость загрузки", mobile: "Готово для мобильных", a11y: "Доступность", stability: "Без ошибок и безопасно" },
    hints: { speed: "Вес кода, внешние скрипты, анимация", mobile: "Экран, зоны нажатия, размер текста", a11y: "Контраст, ARIA, заголовки", stability: "Ошибки, циклы, https" },
    fix: "Исправить всё до 100 ⚡",
    fixing: "Исправляю…",
    instant: "Мгновенно исправлено проблем: {n} ✓",
    aiRest: "ИИ исправляет остальное — бесплатно, без кредитов…",
    reached: "100! Ваша работа быстрая, доступная и надёжная 🎉",
    free: "Бесплатно · без кредитов",
  },
  es: {
    areas: { speed: "Velocidad de carga", mobile: "Listo para móvil", a11y: "Accesibilidad", stability: "Cero errores y seguridad" },
    hints: { speed: "Peso del código, scripts externos, animación", mobile: "Ajuste de pantalla, zonas táctiles, tamaño de texto", a11y: "Contraste, ARIA, encabezados", stability: "Errores, bucles, https" },
    fix: "Arreglar todo a 100 ⚡",
    fixing: "Arreglando…",
    instant: "{n} problemas arreglados al instante ✓",
    aiRest: "La IA arregla el resto: gratis, sin créditos…",
    reached: "¡100! Tu creación es rápida, accesible y estable 🎉",
    free: "Gratis · sin créditos",
  },
});
export const auditCopy = (lang: string): AuditCopy => AUDIT_COPY[lang as Lang] ?? AUDIT_COPY.en;
