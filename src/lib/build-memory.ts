// The creation's conversation, given to the builder as memory: what the person asked before and
// what Cravio answered, so a new request is read in context ("make it faster", "like before").

const MAX_TURNS = 14;
const MAX_TURN_CHARS = 700;
const MAX_TOTAL_CHARS = 8000;

export function conversationMemory(chat: unknown): string {
  if (!Array.isArray(chat)) return "";
  const turns = chat
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        !!m &&
        typeof m === "object" &&
        ((m as { role?: unknown }).role === "user" || (m as { role?: unknown }).role === "assistant") &&
        typeof (m as { content?: unknown }).content === "string" &&
        (m as { content: string }).content.trim() !== "",
    )
    .slice(-MAX_TURNS)
    .map((m) => {
      const text = m.content.replace(/\s+/g, " ").trim();
      const short = text.length > MAX_TURN_CHARS ? `${text.slice(0, MAX_TURN_CHARS)}…` : text;
      return `${m.role === "user" ? "Person" : "Cravio"}: ${short}`;
    });
  // Newest turns matter most: drop the oldest ones first when it gets long.
  while (turns.join("\n").length > MAX_TOTAL_CHARS && turns.length > 1) turns.shift();
  return turns.join("\n");
}

/** The builder's standing rules for memory and the default look. */
export const MEMORY_AND_STYLE_RULES = `Project memory:
- The conversation so far is your memory of this creation. Read every new request in its light: keep earlier decisions, names, features and fixes unless the person asks to change them.
- Never drop or reset something that was built before just because the new request does not mention it.

Look:
- When the creation already has a look, keep it exactly (colors, fonts, spacing, components) and only change what is asked.
- When it has no look yet and the person did not ask for a style, use Cravio's signature style: dark glass surfaces (translucent panels, backdrop blur, soft borders) on a deep near-black background, with purple and cyan neon accents and glows.`;
