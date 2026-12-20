// Labels for the builder header's grouped menus and the queue card, in every language.
import type { Lang } from "./i18n";

export type BuilderCopy = {
  back: string;
  advisory: string;
  creationCode: string;
  creationCodeTip: string;
  toolsHub: string;
  toolsHubTip: string;
  sharePublish: string;
  sharePublishTip: string;
  details: string;
  timeMachine: string;
  code: string;
  rules: string;
  rulesActive: string;
  hub: string;
  powerTools: string;
  appStores: string;
  share: string;
  publish: string;
  published: string;
  viewToggle: string;
  queueTitle: string;
  healed: string;
  queueNext: string;
  queueRemove: string;
  projectMenu: string;
  rename: string;
  projectSettings: string;
  hideChat: string;
  showChat: string;
};

const he: BuilderCopy = {
  back: "חזרה",
  advisory: "ייעוץ",
  creationCode: "יצירה וקוד",
  creationCodeTip: "פרטי היצירה, מכונת הזמן והקוד",
  toolsHub: "יכולות וכלים",
  toolsHubTip: "חוקי הפרויקט, מרכז היכולות, ארגז הכלים וייצוא לחנויות",
  sharePublish: "שיתוף ופרסום",
  sharePublishTip: "קישור שיתוף, רמיקס ופרסום לארקייד",
  details: "פרטי יצירה",
  timeMachine: "מכונת זמן",
  code: "הקוד",
  rules: "חוקי הפרויקט",
  rulesActive: "חוקי הפרויקט פעילים",
  hub: "מרכז יכולות",
  powerTools: "ארגז כלים",
  appStores: "אפליקציה לחנויות 📲",
  share: "שיתוף ורמיקס",
  publish: "פרסם לעולם 🌍",
  published: "מפורסם בארקייד ⚡",
  viewToggle: "תצוגת מסכים",
  queueTitle: "בתור",
  healed: "קרביו ייצב את האפליקציה שלך בהצלחה ⚡",
  queueNext: "הבא בתור",
  queueRemove: "הסר מהתור",
  projectMenu: "תפריט הפרויקט",
  rename: "שינוי שם",
  projectSettings: "הגדרות הפרויקט וייצוא",
  hideChat: "הסתר את הצ'אט",
  showChat: "הצג את הצ'אט",
};

const en: BuilderCopy = {
  back: "Back",
  advisory: "Advisory",
  creationCode: "Creation & Code",
  creationCodeTip: "Creation details, time machine and code",
  toolsHub: "Tools & Hub",
  toolsHubTip: "Project rules, capabilities hub, power tools and app store export",
  sharePublish: "Share & Publish",
  sharePublishTip: "Share link, remix and publish to the Arcade",
  details: "Creation details",
  timeMachine: "Time machine",
  code: "View code",
  rules: "Project rules",
  rulesActive: "Project rules are on",
  hub: "Capabilities hub",
  powerTools: "Power tools",
  appStores: "App for the stores 📲",
  share: "Share & remix",
  publish: "Publish to world 🌍",
  published: "Live in the Arcade ⚡",
  viewToggle: "Screen view",
  queueTitle: "Queued",
  healed: "Cravio stabilized your app successfully ⚡",
  queueNext: "Up next",
  queueRemove: "Remove from queue",
  projectMenu: "Project menu",
  rename: "Rename",
  projectSettings: "Project settings & export",
  hideChat: "Hide chat",
  showChat: "Show chat",
};

const ar: BuilderCopy = {
  back: "رجوع",
  advisory: "استشارة",
  creationCode: "الإبداع والكود",
  creationCodeTip: "تفاصيل الإبداع وآلة الزمن والكود",
  toolsHub: "القدرات والأدوات",
  toolsHubTip: "قواعد المشروع ومركز القدرات وصندوق الأدوات والتصدير للمتاجر",
  sharePublish: "المشاركة والنشر",
  sharePublishTip: "رابط المشاركة والريمكس والنشر في الأركيد",
  details: "تفاصيل الإبداع",
  timeMachine: "آلة الزمن",
  code: "الكود",
  rules: "قواعد المشروع",
  rulesActive: "قواعد المشروع مفعّلة",
  hub: "مركز القدرات",
  powerTools: "صندوق الأدوات",
  appStores: "تطبيق للمتاجر 📲",
  share: "المشاركة والريمكس",
  publish: "انشر للعالم 🌍",
  published: "منشور في الأركيد ⚡",
  viewToggle: "عرض الشاشات",
  queueTitle: "في الانتظار",
  healed: "ثبّت Cravio تطبيقك بنجاح ⚡",
  queueNext: "التالي",
  queueRemove: "إزالة من الانتظار",
  projectMenu: "قائمة المشروع",
  rename: "إعادة التسمية",
  projectSettings: "إعدادات المشروع والتصدير",
  hideChat: "إخفاء المحادثة",
  showChat: "إظهار المحادثة",
};

const ru: BuilderCopy = {
  back: "Назад",
  advisory: "Советник",
  creationCode: "Проект и код",
  creationCodeTip: "Детали проекта, машина времени и код",
  toolsHub: "Возможности и инструменты",
  toolsHubTip: "Правила проекта, центр возможностей, инструменты и экспорт в магазины",
  sharePublish: "Поделиться и опубликовать",
  sharePublishTip: "Ссылка, ремикс и публикация в Аркаде",
  details: "Детали проекта",
  timeMachine: "Машина времени",
  code: "Код",
  rules: "Правила проекта",
  rulesActive: "Правила проекта включены",
  hub: "Центр возможностей",
  powerTools: "Инструменты",
  appStores: "Приложение для магазинов 📲",
  share: "Поделиться и ремикс",
  publish: "Опубликовать 🌍",
  published: "В Аркаде ⚡",
  viewToggle: "Вид экранов",
  queueTitle: "В очереди",
  healed: "Cravio успешно стабилизировал ваше приложение ⚡",
  queueNext: "Следующий",
  queueRemove: "Убрать из очереди",
  projectMenu: "Меню проекта",
  rename: "Переименовать",
  projectSettings: "Настройки и экспорт проекта",
  hideChat: "Скрыть чат",
  showChat: "Показать чат",
};

const es: BuilderCopy = {
  back: "Volver",
  advisory: "Asesor",
  creationCode: "Creación y código",
  creationCodeTip: "Detalles, máquina del tiempo y código",
  toolsHub: "Herramientas y centro",
  toolsHubTip: "Reglas del proyecto, centro de capacidades, herramientas y exportación a tiendas",
  sharePublish: "Compartir y publicar",
  sharePublishTip: "Enlace para compartir, remix y publicación en el Arcade",
  details: "Detalles de la creación",
  timeMachine: "Máquina del tiempo",
  code: "Ver código",
  rules: "Reglas del proyecto",
  rulesActive: "Reglas del proyecto activas",
  hub: "Centro de capacidades",
  powerTools: "Herramientas pro",
  appStores: "App para las tiendas 📲",
  share: "Compartir y remix",
  publish: "Publicar al mundo 🌍",
  published: "Publicado en el Arcade ⚡",
  viewToggle: "Vista de pantallas",
  queueTitle: "En cola",
  healed: "Cravio estabilizó tu app con éxito ⚡",
  queueNext: "Siguiente",
  queueRemove: "Quitar de la cola",
  projectMenu: "Menú del proyecto",
  rename: "Cambiar nombre",
  projectSettings: "Ajustes y exportación del proyecto",
  hideChat: "Ocultar chat",
  showChat: "Mostrar chat",
};

export const BUILDER_COPY: Record<Lang, BuilderCopy> = { he, en, ar, ru, es };
export const builderCopy = (lang: Lang): BuilderCopy => BUILDER_COPY[lang] ?? en;
