// Brand Kit (Pro): one tap restyles a creation with a coordinated theme. The theme is a single
// <style id="cravio-brand-kit"> block, so switching replaces it and "Original" removes it.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export const BRAND_KITS = ["neon", "minimal", "retro", "pastel", "luxury"] as const;
export type BrandKitId = (typeof BRAND_KITS)[number];

export type BrandKit = { bg: string; surface: string; text: string; accent: string; accent2: string; font: string; radius: string; glow: string };

export const BRAND_KIT: Record<BrandKitId, BrandKit> = {
  neon: { bg: "#090514", surface: "#140d24", text: "#f4f0ff", accent: "#a855f7", accent2: "#22d3ee", font: "'Inter', system-ui, sans-serif", radius: "14px", glow: "0 0 18px rgba(168,85,247,.55)" },
  minimal: { bg: "#ffffff", surface: "#f4f4f5", text: "#18181b", accent: "#18181b", accent2: "#71717a", font: "'Inter', 'Helvetica Neue', Arial, sans-serif", radius: "8px", glow: "none" },
  retro: { bg: "#1b1035", surface: "#2a1a4f", text: "#ffe9a8", accent: "#ff6ec7", accent2: "#ffd319", font: "'Courier New', ui-monospace, monospace", radius: "0px", glow: "4px 4px 0 #000" },
  pastel: { bg: "#fdf6ff", surface: "#ffffff", text: "#4a3b5c", accent: "#f9a8d4", accent2: "#a5b4fc", font: "'Nunito', 'Quicksand', system-ui, sans-serif", radius: "20px", glow: "0 6px 18px rgba(249,168,212,.35)" },
  luxury: { bg: "#0d0b08", surface: "#1a1610", text: "#f5ead2", accent: "#d4af37", accent2: "#b8860b", font: "'Playfair Display', Georgia, 'Times New Roman', serif", radius: "4px", glow: "0 0 14px rgba(212,175,55,.35)" },
};

const BLOCK_RE = /<style id="cravio-brand-kit"[^>]*>[\s\S]*?<\/style>\s*/i;

export function brandKitCss(id: BrandKitId): string {
  const k = BRAND_KIT[id];
  return `:root{--brand-bg:${k.bg};--brand-surface:${k.surface};--brand-text:${k.text};--brand-accent:${k.accent};--brand-accent-2:${k.accent2};--brand-radius:${k.radius}}
html,body{background:${k.bg}!important;color:${k.text}!important;font-family:${k.font}!important}
h1,h2,h3,h4{color:${k.text}!important;font-family:${k.font}!important}
a{color:${k.accent2}!important}
button,[role=button],input[type=submit],input[type=button]{background:${k.accent}!important;color:${id === "minimal" || id === "luxury" ? k.bg : "#fff"}!important;border:none!important;border-radius:${k.radius}!important;box-shadow:${k.glow}!important;font-family:${k.font}!important}
input:not([type=submit]):not([type=button]):not([type=range]):not([type=checkbox]):not([type=radio]),textarea,select{background:${k.surface}!important;color:${k.text}!important;border:1px solid ${k.accent}55!important;border-radius:${k.radius}!important}
.card,[class*=card],[class*=panel]{background:${k.surface}!important;border-radius:${k.radius}!important}`;
}

/** The kit a creation uses now, or null for its original look. */
export function currentBrandKit(code: string): BrandKitId | null {
  const id = code.match(/<style id="cravio-brand-kit" data-kit="([a-z]+)"/i)?.[1];
  return (BRAND_KITS as readonly string[]).includes(id ?? "") ? (id as BrandKitId) : null;
}

/** The creation with a kit applied (replacing any earlier one), or restored with null. */
export function applyBrandKit(code: string, id: BrandKitId | null): string {
  const clean = code.replace(BLOCK_RE, "");
  if (!id) return clean;
  const block = `<style id="cravio-brand-kit" data-kit="${id}">\n${brandKitCss(id)}\n</style>\n`;
  // Last in <head> so it wins over the creation's own styles.
  if (/<\/head>/i.test(clean)) return clean.replace(/<\/head>/i, `${block}</head>`);
  if (/<body[^>]*>/i.test(clean)) return clean.replace(/<body[^>]*>/i, (m) => `${block}${m}`);
  return block + clean;
}

export type BrandKitCopy = { title: string; sub: string; original: string; applied: string; names: Record<BrandKitId, string> };

export const BRAND_KIT_COPY: Record<Lang, BrandKitCopy> = localized({
  he: { title: "ערכת מותג", sub: "סגנון מלא בלחיצה: צבעים, גופנים, כפתורים ופינות. אפשר תמיד לחזור למקור.", original: "מקורי", applied: "ערכת המותג הוחלה", names: { neon: "ניאון", minimal: "מינימלי", retro: "רטרו", pastel: "פסטל", luxury: "יוקרה" } },
  en: { title: "Brand Kit", sub: "A full look in one tap: colors, fonts, buttons and corners. You can always go back to the original.", original: "Original", applied: "Brand Kit applied", names: { neon: "Neon", minimal: "Minimal", retro: "Retro", pastel: "Pastel", luxury: "Luxury" } },
  ar: { title: "هوية العلامة", sub: "مظهر كامل بنقرة: ألوان وخطوط وأزرار وزوايا. يمكنك دائمًا العودة للأصل.", original: "الأصلي", applied: "تم تطبيق الهوية", names: { neon: "نيون", minimal: "بسيط", retro: "ريترو", pastel: "باستيل", luxury: "فاخر" } },
  ru: { title: "Бренд-кит", sub: "Готовый стиль в одно касание: цвета, шрифты, кнопки и углы. Всегда можно вернуть оригинал.", original: "Оригинал", applied: "Бренд-кит применён", names: { neon: "Неон", minimal: "Минимализм", retro: "Ретро", pastel: "Пастель", luxury: "Люкс" } },
  es: { title: "Kit de marca", sub: "Un estilo completo con un toque: colores, fuentes, botones y esquinas. Siempre puedes volver al original.", original: "Original", applied: "Kit de marca aplicado", names: { neon: "Neón", minimal: "Minimal", retro: "Retro", pastel: "Pastel", luxury: "Lujo" } },
});
