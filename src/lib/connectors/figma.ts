import type { Lang } from "@/lib/langs";
import { CORE_LANGS, langName, localized, toLang } from "@/lib/langs";
// Figma import: a frame link becomes a picture the builder turns into a working app
// (the same path as Screenshot to App). Pure helpers, tested.

export type FigmaRef = { fileKey: string; nodeId: string | null };

/** Reads a Figma design/file/proto link. Node ids come as "1-23" in links and "1:23" in the API. */
export function parseFigmaUrl(raw: string): FigmaRef | null {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !/^(www\.)?figma\.com$/.test(u.hostname)) return null;
  const m = /^\/(?:file|design|proto|board)\/([A-Za-z0-9]{10,64})(?:\/|$)/.exec(u.pathname);
  if (!m) return null;
  const node = u.searchParams.get("node-id");
  const nodeId = node && /^\d+[-:]\d+$/.test(node) ? node.replace("-", ":") : null;
  return { fileKey: m[1]!, nodeId };
}

const PROMPT: Record<Lang, string> = localized({
  he: "בנה את העיצוב המצורף מפיגמה (\"{name}\") כאפליקציה עובדת: אותה פריסה, צבעים, טקסטים ומרווחים, רספונסיבי, עם כל הכפתורים והמסכים פעילים.",
  en: "Build the attached Figma design (\"{name}\") as a working app: same layout, colors, text and spacing, responsive, with every button and screen working.",
  ar: "ابنِ تصميم فيغما المرفق (\"{name}\") كتطبيق يعمل: نفس التخطيط والألوان والنصوص والمسافات، متجاوب، وكل الأزرار والشاشات تعمل.",
  ru: "Собери приложенный дизайн из Figma («{name}») как рабочее приложение: та же раскладка, цвета, тексты и отступы, адаптивно, все кнопки и экраны работают.",
  es: "Construye el diseño de Figma adjunto («{name}») como una app funcional: mismo diseño, colores, textos y espaciado, adaptable, con todos los botones y pantallas funcionando.",
});
export function figmaBuildPrompt(name: string, lang: string): string {
  const L = toLang(lang);
  const text = PROMPT[L].replace("{name}", name.replace(/[\r\n"«»]+/g, " ").trim().slice(0, 80) || "Figma");
  // Languages without their own wording get the English request plus the language to write in.
  return (CORE_LANGS as readonly string[]).includes(L) ? text : `${text} Write all of the app's text in ${langName(L)}.`;
}
