// How Cravio reads attached images: what the model must pull out of a picture, and a written
// visual spec for models that cannot see (so a text-only fallback still builds what was shown).
import type { ModelMessage } from "ai";

/** Added to the builder's instructions when the request carries images. */
export const VISION_BUILD_RULES = `ATTACHED IMAGES — inspect every image closely before writing code. It may be a UI screenshot, a hand-drawn sketch, a game mock-up or a reference design. Extract and use:
1. Exact colour palette: primary, secondary, accent, background, surface and text colours as precise hex codes; define them once as CSS variables (--primary, --accent, --bg, --surface, --text) and use those variables everywhere.
2. Layout and structure: header, navigation, sidebars, grids and their column counts, cards, tables, lists, modals, footers; their order, alignment, spacing rhythm, corner radii, borders and shadows. Rebuild the same hierarchy with modern flex/grid.
3. Typography and copy: read every visible heading, label, button text, menu item, placeholder and microcopy, and put that exact text in the code (same language and direction). Match sizes, weights and font style (serif, sans, mono, rounded).
4. Interactive elements and game assets: buttons, inputs, forms, toggles, tabs, badges, icons, avatars, characters, enemies, items, score/HUD elements and controls. Make each one work.
Build a pixel-faithful, responsive version of what the image shows. A sketch becomes a polished real design that keeps its exact structure. When the text request and the image disagree, the text request wins.`;

/** Added to advisory and voice instructions when the person attached images. */
export const VISION_CHAT_RULES = `The person attached images. Look at them carefully: read visible text exactly, name the colours as hex codes when relevant, describe layout and components precisely, and refer to concrete details you see instead of guessing.`;

/** Asks a model that can see for a written spec of the images (for models that cannot). */
export const VISION_SPEC_PROMPT = `Inspect the attached image(s) for a developer who cannot see them and will rebuild them in code.
Reply with JSON only, no prose, in this shape:
{"images":[{"kind":"screenshot|sketch|game|photo|other","palette":{"primary":"#hex","secondary":"#hex","accent":"#hex","background":"#hex","surface":"#hex","text":"#hex"},"layout":["top-to-bottom list of regions with their contents, columns and alignment"],"components":["every button, input, card, table, modal, nav item, badge, character or control, with its label and position"],"text":["every visible piece of text, verbatim"],"typography":"font style, sizes and weights","style":"corner radius, shadows, borders, spacing, mood"}]}`;

type Part = { type: string; [k: string]: unknown };

/** Whether any message carries an image (or an image file part). */
export function hasImages(messages: ModelMessage[]): boolean {
  return messages.some(
    (m) =>
      Array.isArray(m.content) &&
      (m.content as unknown as Part[]).some(
        (p) =>
          p.type === "image" ||
          (p.type === "file" &&
            String((p as { mediaType?: unknown }).mediaType ?? "").startsWith("image/")),
      ),
  );
}

/** Only the parts of the messages a seeing model needs to write the spec: the images. */
export function imagesOnly(messages: ModelMessage[]): ModelMessage[] {
  const parts: Part[] = [];
  for (const m of messages) {
    if (m.role !== "user" || !Array.isArray(m.content)) continue;
    for (const p of m.content as unknown as Part[]) {
      if (
        p.type === "image" ||
        (p.type === "file" &&
          String((p as { mediaType?: unknown }).mediaType ?? "").startsWith("image/"))
      )
        parts.push(p);
    }
  }
  return parts.length
    ? [
        {
          role: "user",
          content: [{ type: "text", text: VISION_SPEC_PROMPT }, ...parts],
        } as unknown as ModelMessage,
      ]
    : [];
}

/**
 * The same conversation for a model that reads text only: each image is replaced by the written
 * spec (or, without one, a short note so the model does not pretend to see it).
 */
export function withVisualSpec(messages: ModelMessage[], spec: string | null): ModelMessage[] {
  let used = false;
  return messages.map((m) => {
    if (!Array.isArray(m.content)) return m;
    const out: Part[] = [];
    for (const p of m.content as Part[]) {
      const isImage =
        p.type === "image" ||
        (p.type === "file" &&
          String((p as { mediaType?: unknown }).mediaType ?? "").startsWith("image/"));
      if (!isImage) {
        out.push(p);
        continue;
      }
      if (used) continue;
      used = true;
      out.push({
        type: "text",
        text: spec
          ? `VISUAL SPECIFICATION of the attached image(s), written by a vision model. Build exactly what it describes:\n${spec}`
          : "(The person attached an image that could not be read right now. Build from the text request.)",
      });
    }
    return { ...m, content: out } as unknown as ModelMessage;
  });
}

/** The JSON part of a spec answer (models sometimes wrap it in a code fence). */
export function cleanSpec(text: string): string | null {
  const s = text.indexOf("{");
  const e = text.lastIndexOf("}");
  if (s < 0 || e <= s) return null;
  const body = text.slice(s, e + 1);
  try {
    JSON.parse(body);
    return body.slice(0, 12000);
  } catch {
    return null;
  }
}
