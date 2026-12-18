// The prompt wand: turns a short idea into a rich build specification.

export const MAX_ENHANCE_INPUT = 1500;
export const MAX_ENHANCED = 2400;

const LANG_NAME: Record<string, string> = {
  he: "Hebrew",
  en: "English",
  ar: "Arabic",
  ru: "Russian",
  es: "Spanish",
};

export function enhanceSystem(lang: string): string {
  return `You turn a short idea for an app, game or site into a rich, creative, ready-to-build specification for an AI builder.
Write in ${LANG_NAME[lang] ?? "the same language as the idea"} (match the idea's language if it differs).
Keep the person's intent; never change what they asked for, only enrich it.
Structure (plain text, no markdown headings, no code):
- One opening line naming the product and its feel.
- 5 to 8 short lines starting with "• " covering: screens/flow, core features or game mechanics, visual style (premium dark glass, neon accents unless the idea says otherwise), motion and sound, mobile touch controls, and one delightful extra touch.
Under 170 words. Reply with the specification only.`;
}

/** Strips quotes, code fences and markdown noise from the model's answer. */
export function cleanEnhanced(text: string): string {
  return text
    .replace(/^```[a-z]*\n?|```$/gim, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/^["“”']+|["“”']+$/g, "")
    .trim()
    .slice(0, MAX_ENHANCED);
}

/** The wand only needs an idea of a couple of words. */
export function canEnhance(text: string): boolean {
  const t = text.trim();
  return t.length >= 2 && t.length <= MAX_ENHANCE_INPUT;
}

/** Frames of the typing animation: how much of the text shows at each step. */
export function typingFrames(length: number, frames = 40): number[] {
  if (length <= 0) return [0];
  const n = Math.max(1, Math.min(frames, length));
  return Array.from({ length: n }, (_, i) => Math.ceil(((i + 1) / n) * length));
}
