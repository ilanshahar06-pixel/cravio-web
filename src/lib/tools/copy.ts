import type { Lang } from "@/lib/i18n";
import type { SfxId } from "./sfx";
import type { MysteryPrizeId } from "./mystery";

export type ToolsCopy = {
  tools: string;
  scan: string;
  scanHint: string;
  scanPrompt: string;
  sfxTitle: string;
  sfxSub: string;
  sfxNames: Record<SfxId, string>;
  sfxAdd: string;
  sfxAdded: string;
  sfxPick: string;
  roomTitle: string;
  roomSub: string;
  roomOpen: string;
  roomTeach: string;
  roomTeachHint: string;
  roomNeedsPublish: string;
  roomCopied: string;
  worldTitle: string;
  worldSub: string;
  worldButton: string;
  worldDone: string;
  working: string;
  close: string;
  mysteryTitle: string;
  mysterySub: string;
  mysteryOpen: string;
  mysteryOpening: string;
  mysteryLater: string;
  mysteryPrizes: Record<MysteryPrizeId, string>;
  mysteryCoupon: string;
  mysteryCreditsNote: string;
  mysteryProNote: string;
  mysteryAwesome: string;
  slugFree: string;
  slugTaken: string;
  slugShort: string;
  slugReserved: string;
  slugChecking: string;
  domainTitle: string;
  domainSoon: string;
  domainSteps: string[];
  domainButton: string;
  githubTitle: string;
  githubSub: string;
  githubConnect: string;
  githubPickRepo: string;
  githubSynced: string;
  githubSyncNow: string;
  githubUnlink: string;
  githubNotConfigured: string;
  githubLinked: string;
  githubAuto: string;
};

const he: ToolsCopy = {
  tools: "כלים",
  scan: "סריקת סקיצה",
  scanHint: "צלמו ציור על נייר – והוא יהפוך לאפליקציה",
  scanPrompt:
    "הפוך את הסקיצה המצורפת לאפליקציה אמיתית ועובדת: שמור על הפריסה, הכפתורים והטקסטים שבציור, ועצב אותה יפה.",
  sfxTitle: "יוצר אפקטים קוליים",
  sfxSub: "צלילי 8-ביט שנוצרים בדפדפן – בלי קבצים. בחרו, האזינו והוסיפו למשחק.",
  sfxNames: {
    jump: "קפיצה",
    laser: "לייזר",
    coin: "מטבע",
    fanfare: "פנפרה",
    explosion: "פיצוץ",
    powerup: "שדרוג",
    hit: "פגיעה",
    click: "קליק",
  },
  sfxAdd: "הוסף למשחק וחבר אוטומטית",
  sfxAdded: "האפקטים נוספו! קרביו מחבר אותם לרגעים הנכונים במשחק…",
  sfxPick: "בחרו לפחות אפקט אחד",
  roomTitle: "חדר לשני שחקנים",
  roomSub: "שני טלפונים, קישור אחד. שלחו לחבר או תנו לו לסרוק.",
  roomOpen: "פתחו את החדר",
  roomTeach: "הפוך את המשחק לשני שחקנים",
  roomTeachHint: "מוסיף למשחק חיבור בזמן אמת ומבקש מקרביו לסנכרן את שני השחקנים.",
  roomNeedsPublish: "חדרים עובדים על יצירות שפורסמו. פרסמו קודם 🌍",
  roomCopied: "קישור החדר הועתק!",
  worldTitle: "מצב עולמי",
  worldSub: "כפתור 🌐 ביצירה ותרגום של כל הטקסטים ל-5 שפות, כולל ימין-לשמאל.",
  worldButton: "תרגם ל-5 שפות (2 קרדיטים)",
  worldDone: "היצירה מדברת עכשיו 5 שפות 🌐",
  working: "עובדים על זה…",
  close: "סגירה",
  mysteryTitle: "תיבת ההפתעה שלך!",
  mysterySub: "מתנת ברוכים הבאים – פתחו וגלו מה מחכה לכם.",
  mysteryOpen: "פתחו את התיבה 🎁",
  mysteryOpening: "פותחים…",
  mysteryLater: "אחר כך",
  mysteryPrizes: {
    credits5: "5 קרדיטים מתנה",
    credits10: "10 קרדיטים מתנה",
    discount10: "10% הנחה על Pro",
    discount50: "50% הנחה על Pro!",
    credits100: "100 קרדיטים! 🤯",
    proDay: "יום Pro מלא – חינם!",
  },
  mysteryCoupon: "ההנחה שמורה בחשבון ותופעל אוטומטית ברכישה הראשונה.",
  mysteryCreditsNote: "הקרדיטים כבר בחשבון שלכם.",
  mysteryProNote: "Pro פעיל ל-24 השעות הקרובות.",
  mysteryAwesome: "מדהים, בואו ניצור!",
  slugFree: "הכתובת פנויה!",
  slugTaken: "הכתובת תפוסה – נסו אחרת",
  slugShort: "לפחות 3 תווים באנגלית או מספרים",
  slugReserved: "השם הזה שמור",
  slugChecking: "בודקים…",
  domainTitle: "דומיין משלכם",
  domainSoon: "בקרוב",
  domainSteps: [
    "היכנסו לניהול ה-DNS אצל רשם הדומיין שלכם.",
    "צרו רשומת CNAME: שם ‎app‎ (או www) ← ערך ‎cravio-web.lovable.app‎.",
    "חכו לעדכון ה-DNS (עד 24 שעות).",
    "כשהחיבור ייפתח – הזינו כאן את הדומיין ונאמת אותו.",
  ],
  domainButton: "דומיין משלכם",
  githubTitle: "סנכרון GitHub",
  githubSub: "כל בנייה נשמרת כקומיט במאגר שלכם.",
  githubConnect: "חברו את GitHub",
  githubPickRepo: "בחרו מאגר",
  githubSynced: "נשמר ב-GitHub ✓",
  githubSyncNow: "סנכרן עכשיו",
  githubUnlink: "נתק",
  githubNotConfigured: "סנכרון GitHub יופעל בקרוב.",
  githubLinked: "מחובר אל",
  githubAuto: "כל בנייה מוצלחת תישמר אוטומטית.",
};

const en: ToolsCopy = {
  tools: "Tools",
  scan: "Scan a sketch",
  scanHint: "Snap a drawing on paper – it becomes an app",
  scanPrompt:
    "Turn the attached sketch into a real, working app: keep the layout, buttons and text from the drawing, and style it beautifully.",
  sfxTitle: "Game SFX Maker",
  sfxSub: "8-bit sounds made in the browser – no files. Pick, listen and add them to your game.",
  sfxNames: {
    jump: "Jump",
    laser: "Laser",
    coin: "Coin",
    fanfare: "Fanfare",
    explosion: "Explosion",
    powerup: "Power-up",
    hit: "Hit",
    click: "Click",
  },
  sfxAdd: "Add to game & wire up",
  sfxAdded: "Sounds added! Cravio is wiring them to the right moments…",
  sfxPick: "Pick at least one sound",
  roomTitle: "2-player room",
  roomSub: "Two phones, one link. Send it to a friend or let them scan it.",
  roomOpen: "Open the room",
  roomTeach: "Make the game 2-player",
  roomTeachHint: "Adds a live connection to the game and asks Cravio to sync both players.",
  roomNeedsPublish: "Rooms work on published creations. Publish first 🌍",
  roomCopied: "Room link copied!",
  worldTitle: "World Mode",
  worldSub:
    "A 🌐 button in your creation and every text translated into 5 languages, right-to-left included.",
  worldButton: "Translate to 5 languages (2 credits)",
  worldDone: "Your creation now speaks 5 languages 🌐",
  working: "Working on it…",
  close: "Close",
  mysteryTitle: "Your Mystery Box!",
  mysterySub: "A welcome gift – open it and see what's inside.",
  mysteryOpen: "Open the box 🎁",
  mysteryOpening: "Opening…",
  mysteryLater: "Later",
  mysteryPrizes: {
    credits5: "5 bonus credits",
    credits10: "10 bonus credits",
    discount10: "10% off Pro",
    discount50: "50% off Pro!",
    credits100: "100 credits! 🤯",
    proDay: "A full Pro day – free!",
  },
  mysteryCoupon:
    "The discount is saved to your account and applies automatically at your first purchase.",
  mysteryCreditsNote: "The credits are already in your account.",
  mysteryProNote: "Pro is on for the next 24 hours.",
  mysteryAwesome: "Awesome, let's create!",
  slugFree: "This address is free!",
  slugTaken: "Taken – try another",
  slugShort: "At least 3 latin letters or digits",
  slugReserved: "This name is reserved",
  slugChecking: "Checking…",
  domainTitle: "Your own domain",
  domainSoon: "Coming soon",
  domainSteps: [
    "Open DNS settings at your domain registrar.",
    "Add a CNAME record: name app (or www) → value cravio-web.lovable.app.",
    "Wait for DNS to update (up to 24 hours).",
    "When connecting opens, enter your domain here and we'll verify it.",
  ],
  domainButton: "Custom domain",
  githubTitle: "GitHub sync",
  githubSub: "Every build is saved as a commit in your repository.",
  githubConnect: "Connect GitHub",
  githubPickRepo: "Pick a repository",
  githubSynced: "Saved to GitHub ✓",
  githubSyncNow: "Sync now",
  githubUnlink: "Unlink",
  githubNotConfigured: "GitHub sync is coming soon.",
  githubLinked: "Linked to",
  githubAuto: "Every successful build is saved automatically.",
};

const ar: ToolsCopy = {
  tools: "أدوات",
  scan: "مسح رسم",
  scanHint: "صوّر رسمًا على ورق – ويصبح تطبيقًا",
  scanPrompt:
    "حوّل الرسم المرفق إلى تطبيق حقيقي يعمل: حافظ على التخطيط والأزرار والنصوص من الرسم، وصمّمه بشكل جميل.",
  sfxTitle: "صانع المؤثرات الصوتية",
  sfxSub: "أصوات 8-بت تُصنع في المتصفح – بلا ملفات. اختر واستمع وأضفها إلى لعبتك.",
  sfxNames: {
    jump: "قفزة",
    laser: "ليزر",
    coin: "عملة",
    fanfare: "احتفال",
    explosion: "انفجار",
    powerup: "تقوية",
    hit: "ضربة",
    click: "نقرة",
  },
  sfxAdd: "أضف إلى اللعبة واربطها",
  sfxAdded: "تمت إضافة الأصوات! Cravio يربطها باللحظات المناسبة…",
  sfxPick: "اختر صوتًا واحدًا على الأقل",
  roomTitle: "غرفة للاعبَين",
  roomSub: "هاتفان ورابط واحد. أرسله لصديق أو دعه يمسحه.",
  roomOpen: "افتح الغرفة",
  roomTeach: "اجعل اللعبة للاعبَين",
  roomTeachHint: "يضيف اتصالًا مباشرًا إلى اللعبة ويطلب من Cravio مزامنة اللاعبَين.",
  roomNeedsPublish: "الغرف تعمل على الأعمال المنشورة. انشر أولًا 🌍",
  roomCopied: "تم نسخ رابط الغرفة!",
  worldTitle: "الوضع العالمي",
  worldSub: "زر 🌐 في عملك وترجمة كل النصوص إلى 5 لغات، بما فيها من اليمين لليسار.",
  worldButton: "ترجم إلى 5 لغات (2 رصيد)",
  worldDone: "عملك يتحدث الآن 5 لغات 🌐",
  working: "جارٍ العمل…",
  close: "إغلاق",
  mysteryTitle: "صندوق المفاجآت!",
  mysterySub: "هدية ترحيب – افتحه واكتشف ما بداخله.",
  mysteryOpen: "افتح الصندوق 🎁",
  mysteryOpening: "جارٍ الفتح…",
  mysteryLater: "لاحقًا",
  mysteryPrizes: {
    credits5: "5 أرصدة هدية",
    credits10: "10 أرصدة هدية",
    discount10: "خصم 10% على Pro",
    discount50: "خصم 50% على Pro!",
    credits100: "100 رصيد! 🤯",
    proDay: "يوم Pro كامل مجانًا!",
  },
  mysteryCoupon: "الخصم محفوظ في حسابك ويُطبّق تلقائيًا عند أول شراء.",
  mysteryCreditsNote: "الأرصدة موجودة الآن في حسابك.",
  mysteryProNote: "Pro مفعّل لمدة 24 ساعة.",
  mysteryAwesome: "رائع، لنبدأ الإبداع!",
  slugFree: "العنوان متاح!",
  slugTaken: "العنوان محجوز – جرّب غيره",
  slugShort: "3 أحرف لاتينية أو أرقام على الأقل",
  slugReserved: "هذا الاسم محجوز",
  slugChecking: "جارٍ التحقق…",
  domainTitle: "نطاقك الخاص",
  domainSoon: "قريبًا",
  domainSteps: [
    "افتح إعدادات DNS لدى مسجّل النطاق.",
    "أضف سجل CNAME: الاسم app (أو www) ← القيمة cravio-web.lovable.app.",
    "انتظر تحديث DNS (حتى 24 ساعة).",
    "عند فتح الربط أدخل نطاقك هنا وسنتحقق منه.",
  ],
  domainButton: "نطاق خاص",
  githubTitle: "مزامنة GitHub",
  githubSub: "كل بناء يُحفظ كـ commit في مستودعك.",
  githubConnect: "اربط GitHub",
  githubPickRepo: "اختر مستودعًا",
  githubSynced: "حُفظ في GitHub ✓",
  githubSyncNow: "زامن الآن",
  githubUnlink: "فصل",
  githubNotConfigured: "مزامنة GitHub قريبًا.",
  githubLinked: "مرتبط بـ",
  githubAuto: "كل بناء ناجح يُحفظ تلقائيًا.",
};

const ru: ToolsCopy = {
  tools: "Инструменты",
  scan: "Скан эскиза",
  scanHint: "Сфотографируйте рисунок на бумаге – он станет приложением",
  scanPrompt:
    "Преврати приложенный эскиз в настоящее работающее приложение: сохрани расположение, кнопки и тексты с рисунка и красиво оформи.",
  sfxTitle: "Конструктор звуков",
  sfxSub: "8-битные звуки прямо в браузере – без файлов. Выберите, послушайте и добавьте в игру.",
  sfxNames: {
    jump: "Прыжок",
    laser: "Лазер",
    coin: "Монета",
    fanfare: "Фанфары",
    explosion: "Взрыв",
    powerup: "Усиление",
    hit: "Удар",
    click: "Клик",
  },
  sfxAdd: "Добавить в игру и подключить",
  sfxAdded: "Звуки добавлены! Cravio подключает их к нужным моментам…",
  sfxPick: "Выберите хотя бы один звук",
  roomTitle: "Комната на двоих",
  roomSub: "Два телефона, одна ссылка. Отправьте другу или дайте отсканировать.",
  roomOpen: "Открыть комнату",
  roomTeach: "Сделать игру на двоих",
  roomTeachHint: "Добавляет живое соединение и просит Cravio синхронизировать обоих игроков.",
  roomNeedsPublish: "Комнаты работают с опубликованными работами. Сначала опубликуйте 🌍",
  roomCopied: "Ссылка на комнату скопирована!",
  worldTitle: "Мировой режим",
  worldSub: "Кнопка 🌐 в работе и перевод всех текстов на 5 языков, включая справа налево.",
  worldButton: "Перевести на 5 языков (2 кредита)",
  worldDone: "Ваша работа теперь говорит на 5 языках 🌐",
  working: "Работаем…",
  close: "Закрыть",
  mysteryTitle: "Ваша коробка-сюрприз!",
  mysterySub: "Подарок новичку – откройте и узнайте, что внутри.",
  mysteryOpen: "Открыть 🎁",
  mysteryOpening: "Открываем…",
  mysteryLater: "Позже",
  mysteryPrizes: {
    credits5: "5 бонусных кредитов",
    credits10: "10 бонусных кредитов",
    discount10: "Скидка 10% на Pro",
    discount50: "Скидка 50% на Pro!",
    credits100: "100 кредитов! 🤯",
    proDay: "Целый день Pro бесплатно!",
  },
  mysteryCoupon: "Скидка сохранена в аккаунте и применится при первой покупке.",
  mysteryCreditsNote: "Кредиты уже на вашем счёте.",
  mysteryProNote: "Pro включён на 24 часа.",
  mysteryAwesome: "Супер, создаём!",
  slugFree: "Адрес свободен!",
  slugTaken: "Адрес занят – попробуйте другой",
  slugShort: "Минимум 3 латинские буквы или цифры",
  slugReserved: "Это имя зарезервировано",
  slugChecking: "Проверяем…",
  domainTitle: "Свой домен",
  domainSoon: "Скоро",
  domainSteps: [
    "Откройте настройки DNS у регистратора домена.",
    "Добавьте запись CNAME: имя app (или www) → значение cravio-web.lovable.app.",
    "Дождитесь обновления DNS (до 24 часов).",
    "Когда подключение откроется, введите домен здесь, и мы его проверим.",
  ],
  domainButton: "Свой домен",
  githubTitle: "Синхронизация с GitHub",
  githubSub: "Каждая сборка сохраняется коммитом в вашем репозитории.",
  githubConnect: "Подключить GitHub",
  githubPickRepo: "Выберите репозиторий",
  githubSynced: "Сохранено в GitHub ✓",
  githubSyncNow: "Синхронизировать",
  githubUnlink: "Отключить",
  githubNotConfigured: "Синхронизация с GitHub скоро появится.",
  githubLinked: "Подключено к",
  githubAuto: "Каждая успешная сборка сохраняется автоматически.",
};

const es: ToolsCopy = {
  tools: "Herramientas",
  scan: "Escanear boceto",
  scanHint: "Fotografía un dibujo en papel y se convierte en app",
  scanPrompt:
    "Convierte el boceto adjunto en una app real que funcione: conserva la distribución, los botones y los textos del dibujo, y dale un diseño precioso.",
  sfxTitle: "Creador de efectos de sonido",
  sfxSub:
    "Sonidos de 8 bits hechos en el navegador, sin archivos. Elige, escucha y añádelos a tu juego.",
  sfxNames: {
    jump: "Salto",
    laser: "Láser",
    coin: "Moneda",
    fanfare: "Fanfarria",
    explosion: "Explosión",
    powerup: "Potenciador",
    hit: "Golpe",
    click: "Clic",
  },
  sfxAdd: "Añadir al juego y conectar",
  sfxAdded: "¡Sonidos añadidos! Cravio los está conectando a los momentos justos…",
  sfxPick: "Elige al menos un sonido",
  roomTitle: "Sala para 2 jugadores",
  roomSub: "Dos móviles, un enlace. Envíalo a un amigo o deja que lo escanee.",
  roomOpen: "Abrir la sala",
  roomTeach: "Hacer el juego para 2",
  roomTeachHint:
    "Añade una conexión en vivo al juego y pide a Cravio que sincronice a ambos jugadores.",
  roomNeedsPublish: "Las salas funcionan con creaciones publicadas. Publica primero 🌍",
  roomCopied: "¡Enlace de la sala copiado!",
  worldTitle: "Modo Mundo",
  worldSub:
    "Un botón 🌐 en tu creación y todos los textos traducidos a 5 idiomas, de derecha a izquierda incluido.",
  worldButton: "Traducir a 5 idiomas (2 créditos)",
  worldDone: "Tu creación ya habla 5 idiomas 🌐",
  working: "Trabajando…",
  close: "Cerrar",
  mysteryTitle: "¡Tu caja sorpresa!",
  mysterySub: "Un regalo de bienvenida: ábrela y descubre qué hay dentro.",
  mysteryOpen: "Abrir la caja 🎁",
  mysteryOpening: "Abriendo…",
  mysteryLater: "Luego",
  mysteryPrizes: {
    credits5: "5 créditos de regalo",
    credits10: "10 créditos de regalo",
    discount10: "10% de descuento en Pro",
    discount50: "¡50% de descuento en Pro!",
    credits100: "¡100 créditos! 🤯",
    proDay: "¡Un día Pro completo gratis!",
  },
  mysteryCoupon: "El descuento queda guardado en tu cuenta y se aplica solo en tu primera compra.",
  mysteryCreditsNote: "Los créditos ya están en tu cuenta.",
  mysteryProNote: "Pro activo durante las próximas 24 horas.",
  mysteryAwesome: "¡Genial, a crear!",
  slugFree: "¡Dirección disponible!",
  slugTaken: "Ocupada: prueba otra",
  slugShort: "Al menos 3 letras latinas o dígitos",
  slugReserved: "Este nombre está reservado",
  slugChecking: "Comprobando…",
  domainTitle: "Tu propio dominio",
  domainSoon: "Muy pronto",
  domainSteps: [
    "Abre la configuración DNS de tu registrador.",
    "Añade un registro CNAME: nombre app (o www) → valor cravio-web.lovable.app.",
    "Espera a que se actualice el DNS (hasta 24 horas).",
    "Cuando se abra la conexión, escribe aquí tu dominio y lo verificaremos.",
  ],
  domainButton: "Dominio propio",
  githubTitle: "Sincronizar con GitHub",
  githubSub: "Cada compilación se guarda como commit en tu repositorio.",
  githubConnect: "Conectar GitHub",
  githubPickRepo: "Elige un repositorio",
  githubSynced: "Guardado en GitHub ✓",
  githubSyncNow: "Sincronizar",
  githubUnlink: "Desvincular",
  githubNotConfigured: "La sincronización con GitHub llegará pronto.",
  githubLinked: "Vinculado a",
  githubAuto: "Cada compilación correcta se guarda automáticamente.",
};

export const TOOLS_COPY: Record<Lang, ToolsCopy> = { he, en, ar, ru, es };
