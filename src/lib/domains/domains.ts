// Custom domains for a published creation: checking the name, the DNS records to add, and reading
// what DNS answered. Pure and tested; lookups are in domains.functions.ts.

import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const CRAVIO_HOST = "cravio-web.lovable.app";
/** Lovable's address for apex domains (A record), from its custom-domain guide. */
export const CRAVIO_A_RECORD = "185.158.133.1";
export const VERIFY_LABEL = "_cravio-verify";

// Second-level suffixes where the "apex" has three labels (example.co.il).
const TWO_PART = new Set(["co.il", "org.il", "ac.il", "co.uk", "org.uk", "com.au", "co.za", "com.br", "com.mx", "co.jp", "com.tr", "com.ar"]);
const OURS = /(^|\.)(lovable\.app|lovableproject\.com|cravio\.app)$/i;

/** A clean domain (lower case, no scheme, path or port) or null if it can't be one. */
export function normalizeDomain(input: string): string | null {
  let d = input.trim().toLowerCase();
  d = d.replace(/^[a-z]+:\/\//, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "").replace(/\.$/, "");
  if (d.length > 253 || !d.includes(".")) return null;
  const labels = d.split(".");
  if (!labels.every((l) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(l))) return null;
  if (!/^[a-z]{2,}$/.test(labels[labels.length - 1]!) && !labels[labels.length - 1]!.startsWith("xn--")) return null;
  if (OURS.test(d)) return null;
  return d;
}

/** Whether the domain is the root of its zone (needs an A record) rather than a subdomain (CNAME). */
export function isApex(domain: string): boolean {
  const labels = domain.split(".");
  const suffix = labels.slice(-2).join(".");
  return labels.length === (TWO_PART.has(suffix) ? 3 : 2);
}

export type DnsRecord = { type: "CNAME" | "A" | "TXT"; name: string; value: string };

/** The records to add at the registrar. */
export function dnsRecordsFor(domain: string, token: string): DnsRecord[] {
  const apex = isApex(domain);
  const host = apex ? "@" : domain.split(".").slice(0, -(TWO_PART.has(domain.split(".").slice(-2).join(".")) ? 3 : 2)).join(".");
  return [
    apex ? { type: "A", name: "@", value: CRAVIO_A_RECORD } : { type: "CNAME", name: host, value: CRAVIO_HOST },
    { type: "TXT", name: apex ? VERIFY_LABEL : `${VERIFY_LABEL}.${host}`, value: `cravio-verify=${token}` },
  ];
}

export type DnsAnswers = { cname: string[]; a: string[]; txt: string[] };
export type DomainCheck = { pointing: boolean; verified: boolean; ok: boolean };

/** Reads DNS answers: the domain must point at Cravio and carry this creation's token. */
export function evaluateDns(domain: string, token: string, ans: DnsAnswers): DomainCheck {
  const clean = (v: string) => v.toLowerCase().replace(/\.$/, "");
  const pointing = ans.cname.map(clean).includes(CRAVIO_HOST) || ans.a.includes(CRAVIO_A_RECORD) || (isApex(domain) ? false : ans.a.includes(CRAVIO_A_RECORD));
  const verified = ans.txt.some((t) => t.replace(/^"|"$/g, "").trim() === `cravio-verify=${token}`);
  return { pointing, verified, ok: pointing && verified };
}

export type DomainCopy = {
  title: string;
  sub: string;
  placeholder: string;
  save: string;
  invalid: string;
  taken: string;
  records: string;
  check: string;
  checking: string;
  ok: string;
  notPointing: string;
  notVerified: string;
  propagation: string;
  remove: string;
  open: string;
  publishFirst: string;
  notReady: string;
  copied: string;
};

export const DOMAIN_COPY: Record<Lang, DomainCopy> = localized({
  he: {
    title: "דומיין משלכם 🌐",
    sub: "חברו כתובת כמו mygame.com ליצירה הזו.",
    placeholder: "mygame.com או play.mysite.co.il",
    save: "שמור דומיין",
    invalid: "כתובת דומיין לא תקינה",
    taken: "הדומיין כבר מחובר ליצירה אחרת",
    records: "הוסיפו את הרשומות האלה בהגדרות ה-DNS אצל רשם הדומיין:",
    check: "בדוק חיבור",
    checking: "בודק רשומות…",
    ok: "הדומיין מחובר ומאומת! ✓",
    notPointing: "רשומת ה-CNAME / A עדיין לא מפנה ל-Cravio.",
    notVerified: "רשומת ה-TXT לאימות עדיין לא נמצאה.",
    propagation: "שינויי DNS יכולים לקחת עד כמה שעות להתעדכן.",
    remove: "הסר דומיין",
    open: "פתח",
    publishFirst: "קודם פרסמו את היצירה, ואז חברו דומיין.",
    notReady: "חיבור דומיינים יפעל אחרי עדכון מסד הנתונים.",
    copied: "הועתק!",
  },
  en: {
    title: "Your own domain 🌐",
    sub: "Connect an address like mygame.com to this creation.",
    placeholder: "mygame.com or play.mysite.com",
    save: "Save domain",
    invalid: "That isn't a valid domain",
    taken: "That domain is already connected to another creation",
    records: "Add these records in your domain registrar's DNS settings:",
    check: "Check connection",
    checking: "Checking records…",
    ok: "Domain connected and verified! ✓",
    notPointing: "The CNAME / A record doesn't point to Cravio yet.",
    notVerified: "The TXT verification record wasn't found yet.",
    propagation: "DNS changes can take a few hours to update.",
    remove: "Remove domain",
    open: "Open",
    publishFirst: "Publish the creation first, then connect a domain.",
    notReady: "Custom domains work after the database update.",
    copied: "Copied!",
  },
  ar: {
    title: "نطاقك الخاص 🌐",
    sub: "اربط عنوانًا مثل mygame.com بهذا العمل.",
    placeholder: "mygame.com أو play.mysite.com",
    save: "حفظ النطاق",
    invalid: "هذا ليس نطاقًا صالحًا",
    taken: "هذا النطاق مرتبط بعمل آخر",
    records: "أضف هذه السجلات في إعدادات DNS لدى مسجّل النطاق:",
    check: "تحقق من الاتصال",
    checking: "جارٍ فحص السجلات…",
    ok: "النطاق متصل وتم التحقق منه! ✓",
    notPointing: "سجل CNAME / A لا يشير إلى Cravio بعد.",
    notVerified: "لم يُعثر على سجل TXT للتحقق بعد.",
    propagation: "قد تستغرق تغييرات DNS بضع ساعات.",
    remove: "إزالة النطاق",
    open: "فتح",
    publishFirst: "انشر العمل أولًا، ثم اربط نطاقًا.",
    notReady: "تعمل النطاقات الخاصة بعد تحديث قاعدة البيانات.",
    copied: "تم النسخ!",
  },
  ru: {
    title: "Свой домен 🌐",
    sub: "Подключите адрес вроде mygame.com к этой работе.",
    placeholder: "mygame.com или play.mysite.ru",
    save: "Сохранить домен",
    invalid: "Неверный домен",
    taken: "Этот домен уже подключён к другой работе",
    records: "Добавьте эти записи в настройках DNS у регистратора:",
    check: "Проверить подключение",
    checking: "Проверяю записи…",
    ok: "Домен подключён и подтверждён! ✓",
    notPointing: "Запись CNAME / A ещё не указывает на Cravio.",
    notVerified: "TXT-запись для подтверждения пока не найдена.",
    propagation: "Изменения DNS могут обновляться несколько часов.",
    remove: "Удалить домен",
    open: "Открыть",
    publishFirst: "Сначала опубликуйте работу, затем подключите домен.",
    notReady: "Свои домены заработают после обновления базы данных.",
    copied: "Скопировано!",
  },
  es: {
    title: "Tu propio dominio 🌐",
    sub: "Conecta una dirección como mygame.com a esta creación.",
    placeholder: "mygame.com o play.misitio.es",
    save: "Guardar dominio",
    invalid: "Ese dominio no es válido",
    taken: "Ese dominio ya está conectado a otra creación",
    records: "Añade estos registros en la configuración DNS de tu registrador:",
    check: "Comprobar conexión",
    checking: "Comprobando registros…",
    ok: "¡Dominio conectado y verificado! ✓",
    notPointing: "El registro CNAME / A aún no apunta a Cravio.",
    notVerified: "Aún no se encontró el registro TXT de verificación.",
    propagation: "Los cambios de DNS pueden tardar unas horas.",
    remove: "Quitar dominio",
    open: "Abrir",
    publishFirst: "Publica primero la creación y luego conecta un dominio.",
    notReady: "Los dominios propios funcionan tras la actualización de la base de datos.",
    copied: "¡Copiado!",
  },
});
export const domainCopy = (lang: string): DomainCopy => DOMAIN_COPY[lang as Lang] ?? DOMAIN_COPY.en;
