import { EXTRA } from "./i18n-extra";
import { SETTINGS_COPY } from "./settings-copy";
import { PUBLISH_COPY } from "./publish-copy";
import { Button } from "@/components/ui/button";
import { Globe, ChevronDown, Check } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";

export type Lang = "he" | "en" | "ar" | "ru" | "es";

export const LANGS: { code: Lang; label: string; flag: string; dir: "rtl" | "ltr"; locale: string }[] = [
  { code: "he", label: "עברית", flag: "🇮🇱", dir: "rtl", locale: "he-IL" },
  { code: "en", label: "English", flag: "🇺🇸", dir: "ltr", locale: "en-US" },
  { code: "ar", label: "العربية", flag: "🇸🇦", dir: "rtl", locale: "ar" },
  { code: "ru", label: "Русский", flag: "🇷🇺", dir: "ltr", locale: "ru-RU" },
  { code: "es", label: "Español", flag: "🇪🇸", dir: "ltr", locale: "es-ES" },
];

type Entry = Partial<Record<Exclude<Lang, "he">, string>>;

/** Keys are the Hebrew source strings. */
const DICT: Record<string, Entry> = {
  // ---- landing ----
  "התחברות": { en: "Sign in", ar: "تسجيل الدخول", ru: "Вход", es: "Iniciar sesión" },
  "תיאור טקסטואלי → אפליקציה מוכנה": {
    en: "A text description → a finished app",
    ar: "وصف نصي ← تطبيق جاهز",
    ru: "Текстовое описание → готовое приложение",
    es: "Una descripción → una app lista",
  },
  "כתבו מה שבא לכם.": { en: "Write whatever you want.", ar: "اكتب ما تريد.", ru: "Напишите что хотите.", es: "Escribe lo que quieras." },
  "Cravio בונה.": { en: "Cravio builds it.", ar: "‏Cravio يبنيه.", ru: "Cravio построит.", es: "Cravio lo construye." },
  "אפליקציות, משחקים, עיצובים, עמודים — הכל מתיאור אחד קטן. שתפו עם חברים, פרסמו לעולם, או הורידו לקובץ HTML שנפתח בכל דפדפן.": {
    en: "Apps, games, designs, pages — all from one short description. Share with friends, publish to the world, or download an HTML file that opens in any browser.",
    ar: "تطبيقات وألعاب وتصاميم وصفحات — كل ذلك من وصف قصير. شاركها مع أصدقائك، انشرها للعالم، أو نزّلها كملف HTML يعمل في أي متصفح.",
    ru: "Приложения, игры, дизайны, страницы — всё из одного короткого описания. Делитесь с друзьями, публикуйте или скачайте HTML-файл, который открывается в любом браузере.",
    es: "Apps, juegos, diseños y páginas — todo desde una breve descripción. Comparte, publica o descarga un archivo HTML que abre en cualquier navegador.",
  },
  "✨ בואו נתחיל": { en: "✨ Let's start", ar: "✨ لنبدأ", ru: "✨ Начнём", es: "✨ Empecemos" },
  "איך זה עובד?": { en: "How does it work?", ar: "كيف يعمل؟", ru: "Как это работает?", es: "¿Cómo funciona?" },
  "כותבים בקשה": { en: "Write a request", ar: "اكتب طلبك", ru: "Пишете запрос", es: "Escribe una idea" },
  "בבר יצירה מגניב עם קבצים, תמונות ומה שאתם צריכים.": {
    en: "In a fun creation bar with files, images and anything you need.",
    ar: "في شريط إنشاء ممتع مع ملفات وصور وكل ما تحتاجه.",
    ru: "В удобной строке создания с файлами, картинками и всем нужным.",
    es: "En una barra divertida con archivos, imágenes y lo que necesites.",
  },
  "ה-AI בונה": { en: "The AI builds", ar: "الذكاء الاصطناعي يبني", ru: "ИИ строит", es: "La IA construye" },
  "רואים את התוצאה חיה. משנים ומשפרים בפרומפט הבא.": {
    en: "See the result live. Tweak and improve with the next prompt.",
    ar: "شاهد النتيجة مباشرة. عدّلها وحسّنها بالطلب التالي.",
    ru: "Смотрите результат вживую. Улучшайте следующим запросом.",
    es: "Ves el resultado en vivo. Mejóralo con el siguiente mensaje.",
  },
  "משתפים ומפרסמים": { en: "Share and publish", ar: "شارك وانشر", ru: "Делитесь и публикуйте", es: "Comparte y publica" },
  "לינק שיתוף עם הרשאות, פרסום ציבורי, או הורדה לקובץ.": {
    en: "A share link with permissions, public publishing, or a file download.",
    ar: "رابط مشاركة بصلاحيات، نشر عام، أو تنزيل كملف.",
    ru: "Ссылка с правами доступа, публикация или скачивание файла.",
    es: "Enlace con permisos, publicación pública o descarga.",
  },

  // ---- auth ----
  "ברוכים השבים": { en: "Welcome back", ar: "أهلاً بعودتك", ru: "С возвращением", es: "Bienvenido de nuevo" },
  "הצטרפות ל-Cravio": { en: "Join Cravio", ar: "انضم إلى Cravio", ru: "Присоединиться к Cravio", es: "Únete a Cravio" },
  "מתגעגעים אליכם. נכנסים ומתחילים ליצור.": {
    en: "We missed you. Sign in and start creating.",
    ar: "اشتقنا إليك. سجّل الدخول وابدأ الإنشاء.",
    ru: "Мы скучали. Войдите и начните творить.",
    es: "Te extrañamos. Entra y empieza a crear.",
  },
  "משאירים אימייל וסיסמה, ותוך שנייה יוצרים.": {
    en: "Leave an email and password and start in a second.",
    ar: "أدخل بريدك وكلمة المرور وابدأ خلال ثانية.",
    ru: "Введите почту и пароль — и начинайте.",
    es: "Deja tu correo y contraseña y empieza en un segundo.",
  },
  "המשך עם Google": { en: "Continue with Google", ar: "المتابعة مع Google", ru: "Продолжить с Google", es: "Continuar con Google" },
  "או": { en: "or", ar: "أو", ru: "или", es: "o" },
  "אימייל": { en: "Email", ar: "البريد الإلكتروني", ru: "Эл. почта", es: "Correo" },
  "סיסמה": { en: "Password", ar: "كلمة المرور", ru: "Пароль", es: "Contraseña" },
  "רגע...": { en: "One moment…", ar: "لحظة…", ru: "Секунду…", es: "Un momento…" },
  "יצירת חשבון": { en: "Create account", ar: "إنشاء حساب", ru: "Создать аккаунт", es: "Crear cuenta" },
  "אין עדיין חשבון? הצטרפו": { en: "No account yet? Join", ar: "ليس لديك حساب؟ انضم", ru: "Нет аккаунта? Регистрация", es: "¿Sin cuenta? Únete" },
  "כבר יש חשבון? התחברו": { en: "Already have an account? Sign in", ar: "لديك حساب؟ سجّل الدخول", ru: "Уже есть аккаунт? Войти", es: "¿Ya tienes cuenta? Inicia sesión" },
  "נרשמת! בדוק את המייל אם נדרש אימות.": { en: "Signed up! Check your email if verification is needed.", ar: "تم التسجيل! تحقق من بريدك إذا لزم التأكيد.", ru: "Готово! Проверьте почту, если нужно подтверждение.", es: "¡Registrado! Revisa tu correo si hace falta verificar." },
  "ברוך הבא 👋": { en: "Welcome 👋", ar: "أهلاً 👋", ru: "Добро пожаловать 👋", es: "Bienvenido 👋" },
  "משהו השתבש": { en: "Something went wrong", ar: "حدث خطأ ما", ru: "Что-то пошло не так", es: "Algo salió mal" },
  "ההתחברות ל-Google נכשלה": { en: "Google sign-in failed", ar: "فشل تسجيل الدخول عبر Google", ru: "Вход через Google не удался", es: "Fallo al entrar con Google" },

  // ---- projects ----
  "הגדרות": { en: "Settings", ar: "الإعدادات", ru: "Настройки", es: "Ajustes" },
  "חשבון": { en: "Account", ar: "الحساب", ru: "Аккаунт", es: "Cuenta" },
  "קיצורי מקלדת": { en: "Keyboard shortcuts", ar: "اختصارات لوحة المفاتيح", ru: "Горячие клавиши", es: "Atajos de teclado" },
  "שליחה": { en: "Send", ar: "إرسال", ru: "Отправить", es: "Enviar" },
  "ירידת שורה": { en: "New line", ar: "سطر جديد", ru: "Новая строка", es: "Nueva línea" },
  "עצירה": { en: "Stop", ar: "إيقاف", ru: "Стоп", es: "Detener" },
  "סגירה": { en: "Close", ar: "إغلاق", ru: "Закрыть", es: "Cerrar" },
  "התנתקות": { en: "Sign out", ar: "تسجيل الخروج", ru: "Выйти", es: "Cerrar sesión" },
  "ארקייד": { en: "Arcade", ar: "أركيد", ru: "Аркада", es: "Arcade" },
  "היצירות שלי 🎨": { en: "My creations 🎨", ar: "إبداعاتي 🎨", ru: "Мои творения 🎨", es: "Mis creaciones 🎨" },
  "בואו נבנה עוד משהו מגניב.": { en: "Let's build something cool.", ar: "لنبنِ شيئاً رائعاً.", ru: "Давайте создадим что-то классное.", es: "Construyamos algo genial." },
  "✨ יצירה חדשה": { en: "✨ New creation", ar: "✨ إنشاء جديد", ru: "✨ Новый проект", es: "✨ Nueva creación" },
  "עודכן": { en: "Updated", ar: "تم التحديث", ru: "Обновлено", es: "Actualizado" },
  "מפורסם": { en: "Published", ar: "منشور", ru: "Опубликовано", es: "Publicado" },
  "משותף": { en: "Shared", ar: "مشترك", ru: "Общий доступ", es: "Compartido" },
  "למחוק את הפרויקט?": { en: "Delete this project?", ar: "حذف المشروع؟", ru: "Удалить проект?", es: "¿Eliminar el proyecto?" },
  "נמחק": { en: "Deleted", ar: "تم الحذف", ru: "Удалено", es: "Eliminado" },
  "יצירה נכשלה": { en: "Creation failed", ar: "فشل الإنشاء", ru: "Не удалось создать", es: "Error al crear" },
  "עדיין אין יצירות. בואו נתחיל!": { en: "No creations yet. Let's start!", ar: "لا توجد إبداعات بعد. لنبدأ!", ru: "Пока пусто. Начнём!", es: "Aún no hay creaciones. ¡Empecemos!" },

  // ---- builder ----
  "← חזרה": { en: "← Back", ar: "← رجوع", ru: "← Назад", es: "← Volver" },
  "💬 ייעוץ": { en: "💬 Advice", ar: "💬 استشارة", ru: "💬 Совет", es: "💬 Consejo" },
  "🕘 גרסאות": { en: "🕘 Versions", ar: "🕘 الإصدارات", ru: "🕘 Версии", es: "🕘 Versiones" },
  "📝 מה כתבתי": { en: "📝 My prompts", ar: "📝 ما كتبته", ru: "📝 Мои запросы", es: "📝 Mis mensajes" },
  "הקוד": { en: "Code", ar: "الكود", ru: "Код", es: "Código" },
  "🔗 שיתוף": { en: "🔗 Share", ar: "🔗 مشاركة", ru: "🔗 Поделиться", es: "🔗 Compartir" },
  "🚀 פרסם": { en: "🚀 Publish", ar: "🚀 انشر", ru: "🚀 Опубликовать", es: "🚀 Publicar" },
  "בטל פרסום": { en: "Unpublish", ar: "إلغاء النشر", ru: "Снять с публикации", es: "Despublicar" },
  "⬇ הורדה": { en: "⬇ Download", ar: "⬇ تنزيل", ru: "⬇ Скачать", es: "⬇ Descargar" },
  "טוען…": { en: "Loading…", ar: "جارٍ التحميل…", ru: "Загрузка…", es: "Cargando…" },
  "מה נבנה היום?": { en: "What are we building today?", ar: "ماذا نبني اليوم؟", ru: "Что построим сегодня?", es: "¿Qué construimos hoy?" },
  "כתוב תיאור בבר למטה. אתה יכול לצרף תמונות או קבצים.": {
    en: "Write a description in the bar below. You can attach images or files.",
    ar: "اكتب وصفاً في الشريط أدناه. يمكنك إرفاق صور أو ملفات.",
    ru: "Напишите описание в строке ниже. Можно прикрепить файлы и картинки.",
    es: "Escribe una descripción abajo. Puedes adjuntar imágenes o archivos.",
  },
  "⚠️ נכשל:": { en: "⚠️ Failed:", ar: "⚠️ فشل:", ru: "⚠️ Ошибка:", es: "⚠️ Falló:" },
  "🔁 נסה שוב": { en: "🔁 Retry", ar: "🔁 حاول مجدداً", ru: "🔁 Повторить", es: "🔁 Reintentar" },
  "סגור": { en: "Close", ar: "إغلاق", ru: "Закрыть", es: "Cerrar" },
  "שגיאה": { en: "Error", ar: "خطأ", ru: "Ошибка", es: "Error" },
  "היצירה בוטלה": { en: "Generation cancelled", ar: "تم إلغاء الإنشاء", ru: "Генерация отменена", es: "Generación cancelada" },
  "שוחזר! ✨": { en: "Restored! ✨", ar: "تمت الاستعادة! ✨", ru: "Восстановлено! ✨", es: "¡Restaurado! ✨" },
  "בוטל הפרסום": { en: "Unpublished", ar: "تم إلغاء النشر", ru: "Публикация снята", es: "Despublicado" },
  "פורסם! 🚀": { en: "Published! 🚀", ar: "تم النشر! 🚀", ru: "Опубликовано! 🚀", es: "¡Publicado! 🚀" },
  "שיתוף": { en: "Share", ar: "مشاركة", ru: "Поделиться", es: "Compartir" },
  "בחר איזו הרשאה יש למי שיקבל את הלינק:": {
    en: "Choose what people with the link can do:",
    ar: "اختر صلاحية من يملك الرابط:",
    ru: "Выберите права для тех, у кого есть ссылка:",
    es: "Elige qué pueden hacer quienes tengan el enlace:",
  },
  "👁 צפייה": { en: "👁 View", ar: "👁 عرض", ru: "👁 Просмотр", es: "👁 Ver" },
  "✏ עריכה (רמיקס)": { en: "✏ Edit (remix)", ar: "✏ تعديل (ريمكس)", ru: "✏ Редактирование (ремикс)", es: "✏ Editar (remix)" },
  "🚫 סגור": { en: "🚫 Closed", ar: "🚫 مغلق", ru: "🚫 Закрыто", es: "🚫 Cerrado" },
  "העתק": { en: "Copy", ar: "نسخ", ru: "Копировать", es: "Copiar" },
  "הועתק!": { en: "Copied!", ar: "تم النسخ!", ru: "Скопировано!", es: "¡Copiado!" },
  "הקוד של היצירה": { en: "Creation code", ar: "كود الإبداع", ru: "Код проекта", es: "Código de la creación" },
  "📝 מה כתבתי ל‑AI": { en: "📝 What I told the AI", ar: "📝 ما كتبته للذكاء الاصطناعي", ru: "📝 Что я писал ИИ", es: "📝 Lo que le pedí a la IA" },
  "עדיין לא שלחת בקשות.": { en: "You haven't sent any prompts yet.", ar: "لم ترسل أي طلبات بعد.", ru: "Вы ещё не отправляли запросов.", es: "Aún no has enviado mensajes." },
  "🕘 גרסאות קודמות": { en: "🕘 Previous versions", ar: "🕘 الإصدارات السابقة", ru: "🕘 Прошлые версии", es: "🕘 Versiones anteriores" },
  "כל בקשה שומרת גרסה. סמן ⭐ מועדף כדי לשמור לצמיתות, או שחזר כדי לחזור לגרסה קודמת.": {
    en: "Every prompt saves a version. Star ⭐ to keep it forever, or restore to go back.",
    ar: "كل طلب يحفظ إصداراً. ضع ⭐ للاحتفاظ به دائماً، أو استعد إصداراً سابقاً.",
    ru: "Каждый запрос сохраняет версию. Звезда ⭐ — оставить навсегда, восстановить — вернуться.",
    es: "Cada mensaje guarda una versión. Marca ⭐ para conservarla o restaura una anterior.",
  },
  "אין עדיין גרסאות קודמות.": { en: "No previous versions yet.", ar: "لا توجد إصدارات سابقة بعد.", ru: "Прошлых версий пока нет.", es: "Aún no hay versiones anteriores." },
  "בטל מועדף": { en: "Remove favorite", ar: "إزالة المفضلة", ru: "Убрать из избранного", es: "Quitar favorito" },
  "סמן כמועדף": { en: "Mark as favorite", ar: "وضع علامة مفضلة", ru: "В избранное", es: "Marcar favorito" },
  "שחזר": { en: "Restore", ar: "استعادة", ru: "Восстановить", es: "Restaurar" },
  "לשחזר לגרסה הזאת? הגרסה הנוכחית תישמר בהיסטוריה.": {
    en: "Restore this version? The current one will be kept in history.",
    ar: "استعادة هذا الإصدار؟ سيُحفظ الحالي في السجل.",
    ru: "Восстановить эту версию? Текущая сохранится в истории.",
    es: "¿Restaurar esta versión? La actual se guardará en el historial.",
  },

  // ---- advisory chat ----
  "💬 צ'אט ייעוץ": { en: "💬 Advice chat", ar: "💬 دردشة استشارية", ru: "💬 Чат-советник", es: "💬 Chat de consejo" },
  "שלום! אני כאן לייעץ 🎯 שאל אותי כל דבר על היצירה הזו — עיצוב, תכונות, השוואות.": {
    en: "Hi! I'm here to advise 🎯 Ask me anything about this creation — design, features, comparisons.",
    ar: "مرحباً! أنا هنا للنصيحة 🎯 اسألني أي شيء عن هذا الإبداع — التصميم، الميزات، المقارنات.",
    ru: "Привет! Я здесь, чтобы советовать 🎯 Спрашивайте о дизайне, функциях, сравнениях.",
    es: "¡Hola! Estoy para aconsejarte 🎯 Pregúntame sobre diseño, funciones o comparaciones.",
  },
  "חושב…": { en: "Thinking…", ar: "أفكر…", ru: "Думаю…", es: "Pensando…" },
  "שאל אותי משהו…": { en: "Ask me something…", ar: "اسألني شيئاً…", ru: "Спросите меня…", es: "Pregúntame algo…" },
  "שלח": { en: "Send", ar: "إرسال", ru: "Отправить", es: "Enviar" },

  // ---- shared / published ----
  "😕 הפרויקט לא זמין": { en: "😕 Project unavailable", ar: "😕 المشروع غير متاح", ru: "😕 Проект недоступен", es: "😕 Proyecto no disponible" },
  "😕 היצירה לא זמינה": { en: "😕 Creation unavailable", ar: "😕 الإبداع غير متاح", ru: "😕 Творение недоступно", es: "😕 Creación no disponible" },
  "✨ צרו משלכם": { en: "✨ Make your own", ar: "✨ أنشئ خاصتك", ru: "✨ Создать своё", es: "✨ Crea el tuyo" },
  "יוצר...": { en: "Creating…", ar: "جارٍ الإنشاء…", ru: "Создаю…", es: "Creando…" },
  "✏ רמיקס לעריכה": { en: "✏ Remix to edit", ar: "✏ ريمكس للتعديل", ru: "✏ Ремикс для правки", es: "✏ Remix para editar" },
  "התחבר לרמיקס": { en: "Sign in to remix", ar: "سجّل الدخول للريمكس", ru: "Войти для ремикса", es: "Inicia sesión para remix" },

  // ---- prompt bar ----
  "מה בא לך ליצור? למשל: משחק סנייק צבעוני עם ניקוד…": {
    en: "What do you want to create? E.g. a colorful snake game with score…",
    ar: "ماذا تريد أن تنشئ؟ مثلاً: لعبة ثعبان ملونة مع نقاط…",
    ru: "Что создать? Например: цветная игра «змейка» со счётом…",
    es: "¿Qué quieres crear? Ej.: un juego de la serpiente con puntuación…",
  },
  "📎 קבצים": { en: "📎 Files", ar: "📎 ملفات", ru: "📎 Файлы", es: "📎 Archivos" },
  "💸 תקציב": { en: "💸 Budget", ar: "💸 الميزانية", ru: "💸 Бюджет", es: "💸 Presupuesto" },
  "✨ צור": { en: "✨ Create", ar: "✨ أنشئ", ru: "✨ Создать", es: "✨ Crear" },
  "עצור": { en: "Stop", ar: "إيقاف", ru: "Стоп", es: "Detener" },
  "מהיר": { en: "Fast", ar: "سريع", ru: "Быстрый", es: "Rápido" },
  "חכם": { en: "Smart", ar: "ذكي", ru: "Умный", es: "Inteligente" },
  "פרו": { en: "Pro", ar: "برو", ru: "Про", es: "Pro" },
  "יצירה מהירה למשחקים ואפליקציות פשוטות": { en: "Quick generation for simple games and apps", ar: "إنشاء سريع للألعاب والتطبيقات البسيطة", ru: "Быстро для простых игр и приложений", es: "Rápido para juegos y apps simples" },
  "מודל חזק יותר, תוצאה מדויקת ומפורטת": { en: "Stronger model, more accurate and detailed", ar: "نموذج أقوى ونتيجة أدق", ru: "Мощнее, точнее и подробнее", es: "Modelo más potente y detallado" },
  "המודל הכי מתקדם — לפרויקטים מורכבים": { en: "The most advanced model — for complex projects", ar: "أكثر النماذج تقدماً — للمشاريع المعقدة", ru: "Самая продвинутая модель — для сложных проектов", es: "El modelo más avanzado — proyectos complejos" },
  "זול 💚": { en: "Cheap 💚", ar: "رخيص 💚", ru: "Дёшево 💚", es: "Barato 💚" },
  "בינוני 💛": { en: "Medium 💛", ar: "متوسط 💛", ru: "Средне 💛", es: "Medio 💛" },
  "יקר ❤️": { en: "Expensive ❤️", ar: "غالٍ ❤️", ru: "Дорого ❤️", es: "Caro ❤️" },
  "קרדיט": { en: "credits", ar: "رصيد", ru: "кредита", es: "créditos" },
  "חריגה מהתקציב": { en: "Over budget", ar: "تجاوز الميزانية", ru: "Превышен бюджет", es: "Fuera de presupuesto" },
  "להמשיך בכל זאת?": { en: "Continue anyway?", ar: "المتابعة على أي حال؟", ru: "Всё равно продолжить?", es: "¿Continuar igualmente?" },
  "כן, המשך": { en: "Yes, continue", ar: "نعم، تابع", ru: "Да, продолжить", es: "Sí, continuar" },
  "עבור למודל זול יותר ⚡": { en: "Switch to a cheaper model ⚡", ar: "التبديل إلى نموذج أرخص ⚡", ru: "Перейти на дешевле ⚡", es: "Cambiar a un modelo más barato ⚡" },
  "ביטול": { en: "Cancel", ar: "إلغاء", ru: "Отмена", es: "Cancelar" },
  "עברנו למודל המהיר ⚡": { en: "Switched to the fast model ⚡", ar: "تم التبديل للنموذج السريع ⚡", ru: "Перешли на быструю модель ⚡", es: "Cambiamos al modelo rápido ⚡" },
  "👑 ללא הגבלה": { en: "👑 Unlimited", ar: "👑 غير محدود", ru: "👑 Без лимита", es: "👑 Ilimitado" },
  "היום": { en: "today", ar: "اليوم", ru: "сегодня", es: "hoy" },
  "מנוי פרו — ללא הגבלה": { en: "Pro plan — unlimited", ar: "اشتراك برو — غير محدود", ru: "Подписка Pro — без лимита", es: "Plan Pro — ilimitado" },
  "4 קרדיטים ליום, מתאפס בחצות": { en: "4 credits a day, resets at midnight", ar: "4 أرصدة يومياً، تتجدد منتصف الليل", ru: "4 кредита в день, сброс в полночь", es: "4 créditos al día, se reinicia a medianoche" },
  "מגבלת עלות": { en: "Cost limit", ar: "حد التكلفة", ru: "Лимит расходов", es: "Límite de coste" },
  "זמן": { en: "Time", ar: "الوقت", ru: "Время", es: "Tiempo" },
  "עלות": { en: "Cost", ar: "التكلفة", ru: "Стоимость", es: "Coste" },
  "שפה": { en: "Language", ar: "اللغة", ru: "Язык", es: "Idioma" },
};

function translate(key: string, lang: Lang): string {
  if (lang === "he") return key;
  return SETTINGS_COPY[key]?.[lang] ?? PUBLISH_COPY[key]?.[lang] ?? DICT[key]?.[lang] ?? EXTRA[key]?.[lang] ?? key;
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string; dir: "rtl" | "ltr"; locale: string };
const I18nContext = createContext<Ctx>({ lang: "he", setLang: () => {}, t: (k) => k, dir: "rtl", locale: "he-IL" });

const STORAGE_KEY = "cravio_lang";

function isLang(value: unknown): value is Lang {
  return typeof value === "string" && LANGS.some((l) => l.code === value);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("he");

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch { /* blocked storage */ }
    if (isLang(saved)) setLangState(saved);
    else {
      const nav = navigator.language?.slice(0, 2);
      const match = LANGS.find((l) => l.code === nav);
      if (match) setLangState(match.code);
    }

    // The choice is also kept on the account, so it survives cleared browser
    // data and follows the person to other devices.
    const applyAccountLang = (metaLang: unknown) => {
      if (!isLang(metaLang)) return;
      setLangState(metaLang);
      try { localStorage.setItem(STORAGE_KEY, metaLang); } catch { /* ignore */ }
    };
    void supabase.auth.getSession().then(({ data }) => applyAccountLang(data.session?.user.user_metadata?.lang));
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN") applyAccountLang(session?.user.user_metadata?.lang);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const meta = LANGS.find((l) => l.code === lang)!;

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;
  }, [lang, meta.dir]);

  function setLang(l: Lang) {
    setLangState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
    void supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user && user.user_metadata?.lang !== l) void supabase.auth.updateUser({ data: { lang: l } });
    });
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t: (k) => translate(k, lang), dir: meta.dir, locale: meta.locale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() { return useContext(I18nContext); }

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const active = LANGS.find((l) => l.code === lang)!;
  return (
    <div className={`relative ${className}`}>
      <Button variant="secondary"
        type="button"
        onClick={() => setOpen((v) => !v)}
        title={t("שפה")}
        aria-label={t("שפה")}
        className="whitespace-nowrap rounded-xl border border-border bg-card px-2 py-1.5 text-sm font-semibold transition hover:-translate-y-0.5 sm:px-3"
      >
        <Globe size={16} /> {active.label} <ChevronDown size={14} />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute end-0 top-full z-50 mt-2 w-44 rounded-2xl border border-border bg-card p-2 neon">
            {LANGS.map((l) => (
              <Button variant="ghost"
                key={l.code}
                type="button"
                onClick={() => { setLang(l.code); setOpen(false); }}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm transition hover:bg-cream ${l.code === lang ? "bg-cream font-bold" : ""}`}
              >
                {l.label}{l.code === lang && <Check className="ms-auto" />}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
