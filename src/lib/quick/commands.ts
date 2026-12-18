// Command palette plumbing: pages register what they can do (the builder adds "export code",
// "open capabilities"…) and the palette lists what is registered right now, ranked by a query.

export type CommandId =
  | "phone-frame"
  | "export-code"
  | "capabilities"
  | "rules"
  | "time-machine"
  | "canvas";

type Handler = () => void;
const handlers = new Map<CommandId, Handler>();

/** Registers a handler; returns the function that removes it (for effects). */
export function registerCommand(id: CommandId, run: Handler): () => void {
  handlers.set(id, run);
  return () => {
    if (handlers.get(id) === run) handlers.delete(id);
  };
}

export function availableCommands(): CommandId[] {
  return [...handlers.keys()];
}

export function runCommand(id: CommandId): boolean {
  const h = handlers.get(id);
  if (!h) return false;
  h();
  return true;
}

/** Lowercase, without accents or Hebrew/Arabic marks, for matching. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u0591-\u05c7\u064b-\u065f]/g, "")
    .trim();
}

/**
 * How well a label matches a query: 0 is no match. Whole-prefix beats word-prefix beats
 * substring beats letters-in-order. An empty query matches everything equally.
 */
export function matchScore(label: string, query: string): number {
  const q = normalize(query);
  if (!q) return 1;
  const l = normalize(label);
  if (l.startsWith(q)) return 100 - Math.min(50, l.length - q.length);
  if (l.split(/[\s\-_·/]+/).some((w) => w.startsWith(q))) return 70;
  if (l.includes(q)) return 50;
  let i = 0;
  for (const ch of l) if (ch === q[i]) i++;
  return i === q.length ? 20 : 0;
}

export type PaletteItem = {
  id: string;
  label: string;
  group: "actions" | "projects" | "pages";
  keywords?: string;
};

/** Items matching the query, best first; stable for equal scores. Capped at `max`. */
export function rankItems<T extends PaletteItem>(items: T[], query: string, max = 30): T[] {
  return items
    .map((it, i) => ({
      it,
      i,
      s: Math.max(
        matchScore(it.label, query),
        it.keywords ? matchScore(it.keywords, query) * 0.8 : 0,
      ),
    }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .slice(0, max)
    .map((x) => x.it);
}

/** ⌘K on Mac, Ctrl+K elsewhere (either works everywhere). */
export function isPaletteShortcut(e: {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
}): boolean {
  return (e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === "k";
}
