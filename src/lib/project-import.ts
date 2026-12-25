// Bringing an existing page into Cravio: a single HTML file (free) or a ZIP of a small static
// site (Pro), flattened into one self-contained page. Pure; unzipping happens in the browser.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

/** createProject accepts up to 200,000 characters of code. */
export const MAX_IMPORT_CHARS = 200_000;
export const MAX_IMPORT_FILE_BYTES = 8 * 1024 * 1024;

export type ImportResult = { ok: true; name: string; code: string } | { ok: false; error: "empty" | "notHtml" | "tooBig" | "noIndex" };

export const isHtmlName = (name: string) => /\.html?$/i.test(name);
export const isZipName = (name: string) => /\.zip$/i.test(name);

/** "My Game.html" → "My Game". */
export function importName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const n = base.replace(/\.(html?|zip)$/i, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  return (n || "Imported").slice(0, 120);
}

export const looksLikeHtml = (text: string) => /<(!doctype html|html|head|body|div|canvas|script|main|section)\b/i.test(text);

/** A single HTML file, checked and given a doctype. */
export function importHtml(fileName: string, text: string): ImportResult {
  const t = text.replace(/^\uFEFF/, "").trim();
  if (!t) return { ok: false, error: "empty" };
  if (!looksLikeHtml(t)) return { ok: false, error: "notHtml" };
  const code = /^<!doctype/i.test(t) ? t : `<!DOCTYPE html>\n${t}`;
  if (code.length > MAX_IMPORT_CHARS) return { ok: false, error: "tooBig" };
  return { ok: true, name: importName(fileName), code };
}

const decoder = () => new TextDecoder("utf-8");
const IMG_TYPES: Record<string, string> = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", svg: "image/svg+xml" };

function joinPath(dir: string, rel: string): string {
  const parts = (dir ? `${dir}/${rel}` : rel).split("/");
  const out: string[] = [];
  for (const p of parts) {
    if (!p || p === ".") continue;
    if (p === "..") out.pop();
    else out.push(p);
  }
  return out.join("/");
}

function base64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

const isExternal = (u: string) => /^(https?:|data:|\/\/|blob:|#|mailto:)/i.test(u);

/**
 * A ZIP's files (path → bytes) flattened into one page: the shallowest index.html (or the only
 * HTML file), with its local stylesheets, scripts and small images inlined. Remote links stay.
 */
export function importZipEntries(fileName: string, entries: Record<string, Uint8Array>): ImportResult {
  const files = Object.keys(entries).filter((p) => !p.endsWith("/") && !/(^|\/)(__MACOSX|\.)/.test(p));
  const htmls = files.filter(isHtmlName);
  const index =
    htmls.filter((p) => /(^|\/)index\.html?$/i.test(p)).sort((a, b) => a.split("/").length - b.split("/").length)[0] ??
    (htmls.length === 1 ? htmls[0] : undefined);
  if (!index) return { ok: false, error: "noIndex" };
  const dir = index.includes("/") ? index.slice(0, index.lastIndexOf("/")) : "";
  const text = (p: string) => (entries[p] ? decoder().decode(entries[p]) : null);
  let html = text(index) ?? "";

  html = html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, (tag) => {
    const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
    if (!href || isExternal(href)) return tag;
    const css = text(joinPath(dir, href.split(/[?#]/)[0]!));
    return css === null ? tag : `<style>\n${css.replace(/<\/style/gi, "<\\/style")}\n</style>`;
  });
  html = html.replace(/<script\b([^>]*)\bsrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (tag, a: string, src: string, b: string) => {
    if (isExternal(src)) return tag;
    const js = text(joinPath(dir, src.split(/[?#]/)[0]!));
    if (js === null) return tag;
    const attrs = `${a}${b}`.replace(/\s+/g, " ").trim();
    return `<script${attrs ? ` ${attrs}` : ""}>\n${js.replace(/<\/script/gi, "<\\/script")}\n</script>`;
  });
  html = html.replace(/(<img\b[^>]*\bsrc=["'])([^"']+)(["'])/gi, (tag, pre: string, src: string, post: string) => {
    if (isExternal(src)) return tag;
    const path = joinPath(dir, src.split(/[?#]/)[0]!);
    const ext = path.split(".").pop()?.toLowerCase() ?? "";
    const bytes = entries[path];
    if (!bytes || !IMG_TYPES[ext] || bytes.length > 400_000) return tag;
    return `${pre}data:${IMG_TYPES[ext]};base64,${base64(bytes)}${post}`;
  });
  return importHtml(fileName, html);
}

export type ImportCopy = {
  button: string;
  title: string;
  sub: string;
  html: string;
  htmlHint: string;
  zip: string;
  zipHint: string;
  working: string;
  done: string;
  errors: Record<"empty" | "notHtml" | "tooBig" | "noIndex" | "failed", string>;
};

export const IMPORT_COPY: Record<Lang, ImportCopy> = localized({
  he: {
    button: "ייבוא",
    title: "ייבוא יצירה",
    sub: "הביאו דף קיים ל-Cravio והמשיכו לבנות עליו.",
    html: "קובץ HTML",
    htmlHint: "קובץ ‎.html יחיד",
    zip: "פרויקט ZIP",
    zipHint: "אתר סטטי עם index.html, ‏CSS ו-JS",
    working: "מייבא…",
    done: "היצירה יובאה ✨",
    errors: { empty: "הקובץ ריק", notHtml: "זה לא נראה כמו קובץ HTML", tooBig: "הקובץ גדול מדי (עד 200,000 תווים)", noIndex: "לא נמצא index.html בקובץ ה-ZIP", failed: "הייבוא נכשל, נסו שוב" },
  },
  en: {
    button: "Import",
    title: "Import a creation",
    sub: "Bring an existing page into Cravio and keep building on it.",
    html: "HTML file",
    htmlHint: "A single .html file",
    zip: "ZIP project",
    zipHint: "A static site with index.html, CSS and JS",
    working: "Importing…",
    done: "Creation imported ✨",
    errors: { empty: "The file is empty", notHtml: "That doesn't look like an HTML file", tooBig: "The file is too big (up to 200,000 characters)", noIndex: "No index.html found in the ZIP", failed: "Import failed, please try again" },
  },
  ar: {
    button: "استيراد",
    title: "استيراد إبداع",
    sub: "أحضر صفحة موجودة إلى Cravio وتابع البناء عليها.",
    html: "ملف HTML",
    htmlHint: "ملف ‎.html واحد",
    zip: "مشروع ZIP",
    zipHint: "موقع ثابت فيه index.html و CSS و JS",
    working: "جارٍ الاستيراد…",
    done: "تم استيراد الإبداع ✨",
    errors: { empty: "الملف فارغ", notHtml: "لا يبدو هذا ملف HTML", tooBig: "الملف كبير جدًا (حتى 200,000 حرف)", noIndex: "لم يُعثر على index.html في ملف ZIP", failed: "فشل الاستيراد، حاول مجددًا" },
  },
  ru: {
    button: "Импорт",
    title: "Импорт творения",
    sub: "Перенесите готовую страницу в Cravio и продолжайте работу.",
    html: "HTML-файл",
    htmlHint: "Один файл .html",
    zip: "ZIP-проект",
    zipHint: "Статический сайт с index.html, CSS и JS",
    working: "Импорт…",
    done: "Творение импортировано ✨",
    errors: { empty: "Файл пуст", notHtml: "Это не похоже на HTML-файл", tooBig: "Файл слишком большой (до 200 000 символов)", noIndex: "В ZIP нет index.html", failed: "Импорт не удался, попробуйте ещё раз" },
  },
  es: {
    button: "Importar",
    title: "Importar una creación",
    sub: "Trae una página existente a Cravio y sigue construyendo.",
    html: "Archivo HTML",
    htmlHint: "Un único archivo .html",
    zip: "Proyecto ZIP",
    zipHint: "Un sitio estático con index.html, CSS y JS",
    working: "Importando…",
    done: "Creación importada ✨",
    errors: { empty: "El archivo está vacío", notHtml: "No parece un archivo HTML", tooBig: "El archivo es demasiado grande (hasta 200.000 caracteres)", noIndex: "No hay index.html en el ZIP", failed: "La importación falló, inténtalo de nuevo" },
  },
});
