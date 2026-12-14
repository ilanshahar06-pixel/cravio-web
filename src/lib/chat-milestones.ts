/** Picks the points worth jumping to in a chat, for the floating timeline. Browser-safe, no DOM. */

export type MilestoneKind = "start" | "prompt" | "build" | "fix";

export type Milestone = {
  /** Index of the message in the conversation. */
  index: number;
  kind: MilestoneKind;
  /** Short text for "prompt" milestones; the other kinds get a translated name. */
  text: string;
};

export const MAX_MILESTONES = 10;
const LABEL_WORDS = 5;
const LABEL_CHARS = 32;

type ChatLike = { role: "user" | "assistant"; content: string; files?: { name: string }[] };

/** The first few words of a message, without markdown marks. */
export function shortLabel(text: string): string {
  const words = text
    .replace(/[`*_#>[\]()~|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean)
    .slice(0, LABEL_WORDS)
    .join(" ");
  return words.length > LABEL_CHARS ? `${words.slice(0, LABEL_CHARS).trimEnd()}…` : words;
}

/** Builder answers start with 🎨 for a build (🎵 for a song) and 🛠️ for an automatic fix. */
function actionKind(content: string): "build" | "fix" | null {
  const start = content.trimStart();
  if (start.startsWith("🛠")) return "fix";
  if (start.startsWith("🎨") || start.startsWith("🎵")) return "build";
  return null;
}

/** Keeps the first and last milestones and spreads the rest evenly. */
function thin(list: Milestone[], max: number): Milestone[] {
  if (list.length <= max) return list;
  const picked: Milestone[] = [];
  for (let i = 0; i < max; i++) {
    const item = list[Math.round((i * (list.length - 1)) / (max - 1))];
    if (item && picked.at(-1) !== item) picked.push(item);
  }
  return picked;
}

/**
 * The conversation's milestones: where it started, each question the person asked,
 * and each build or fix Cravio made. Ordinary answers are not milestones.
 */
export function extractMilestones(messages: ChatLike[], max = MAX_MILESTONES): Milestone[] {
  const list: Milestone[] = [];
  messages.forEach((m, index) => {
    if (index === 0) {
      list.push({ index, kind: "start", text: "" });
      return;
    }
    if (m.role === "user") {
      const text = shortLabel(m.content) || m.files?.[0]?.name || "";
      if (text) list.push({ index, kind: "prompt", text });
      return;
    }
    const kind = actionKind(m.content);
    if (kind) list.push({ index, kind, text: "" });
  });
  return thin(list, Math.max(2, max));
}
