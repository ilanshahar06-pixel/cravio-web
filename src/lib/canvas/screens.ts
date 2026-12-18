// Multi-screen canvas: finds the screens of a one-file app and the links between them, by reading
// the HTML without running it. Screens are marked by the convention the builder asks the AI to
// follow (data-screen="id" on each screen, data-go="id" on what navigates); older creations are
// read best-effort from ids like "home-screen" or "page-settings".

export type Screen = { id: string; label: string };
export type ScreenLink = { from: string; to: string; label: string; anchor: number | null };
export type ScreenMap = {
  screens: Screen[];
  links: ScreenLink[];
  /** true when the creation follows the data-screen convention. */
  marked: boolean;
};

export const MAX_SCREENS = 12;

type Tag = {
  name: string;
  attrs: Record<string, string>;
  /** Index of the "<" in the code. */
  start: number;
  /** Index just after the ">". */
  end: number;
  closing: boolean;
  selfClosing: boolean;
};

const VOID = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "track",
  "wbr",
]);
const RAW = new Set(["script", "style", "textarea", "title"]);

function parseAttrs(src: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    const key = m[1].toLowerCase();
    if (!(key in out)) out[key] = m[2] ?? m[3] ?? m[4] ?? "";
  }
  return out;
}

/** Every tag of the document in order, skipping comments and the inside of script/style. */
export function tokenize(code: string): Tag[] {
  const tags: Tag[] = [];
  let i = 0;
  while (i < code.length) {
    const lt = code.indexOf("<", i);
    if (lt < 0) break;
    if (code.startsWith("<!--", lt)) {
      const end = code.indexOf("-->", lt + 4);
      i = end < 0 ? code.length : end + 3;
      continue;
    }
    const m = /^<(\/?)([a-zA-Z][a-zA-Z0-9-]*)/.exec(code.slice(lt, lt + 40));
    if (!m) {
      i = lt + 1;
      continue;
    }
    // Find the end of the tag, honouring quoted attribute values.
    let j = lt + m[0].length;
    let quote = "";
    for (; j < code.length; j++) {
      const c = code[j];
      if (quote) {
        if (c === quote) quote = "";
      } else if (c === '"' || c === "'") quote = c;
      else if (c === ">") break;
    }
    if (j >= code.length) break;
    const name = m[2].toLowerCase();
    const inner = code.slice(lt + m[0].length, j);
    const tag: Tag = {
      name,
      attrs: m[1] ? {} : parseAttrs(inner),
      start: lt,
      end: j + 1,
      closing: !!m[1],
      selfClosing: /\/\s*$/.test(inner) || VOID.has(name),
    };
    tags.push(tag);
    i = j + 1;
    if (!tag.closing && RAW.has(name)) {
      const close = code.toLowerCase().indexOf(`</${name}`, i);
      i = close < 0 ? code.length : close;
    }
  }
  return tags;
}

/** A thing a person taps: buttons, links and anything with a click handler. */
export function isClickable(t: Tag): boolean {
  if (t.closing) return false;
  if (t.name === "button" || t.name === "a") return true;
  return "onclick" in t.attrs || t.attrs.role === "button" || "data-go" in t.attrs;
}

const FALLBACK_ID =
  /(^|[-_])(screen|page|view)([-_]|$)|^(screen|page|view)[A-Z0-9]|[a-z](Screen|Page|View)$/;
const CONTAINERS = new Set(["div", "section", "main", "article"]);

function cleanId(v: string): string {
  return v.trim().slice(0, 60);
}

export function prettyLabel(id: string): string {
  const s = id
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[-_]+/g, " ")
    .replace(/\b(screen|page|view)\b/gi, "")
    .trim();
  const word = s || id;
  return word.charAt(0).toUpperCase() + word.slice(1);
}

function textAfter(code: string, from: number): string {
  const slice = code.slice(from, from + 300);
  const close = slice.search(/<\/(button|a)\b/i);
  const raw = (close >= 0 ? slice.slice(0, close) : slice.slice(0, 80)).replace(/<[^>]*>/g, " ");
  return raw.replace(/\s+/g, " ").trim().slice(0, 30);
}

/** Reads the screens and the navigation links of a creation. */
export function scanScreens(code: string): ScreenMap {
  const tags = tokenize(code);
  const marked = tags.some((t) => !t.closing && "data-screen" in t.attrs);
  const screens: Screen[] = [];
  const seen = new Set<string>();
  const isScreen = (t: Tag): string | null => {
    if (t.closing) return null;
    if (marked) return t.attrs["data-screen"] ? cleanId(t.attrs["data-screen"]) : null;
    const id = t.attrs.id;
    return id && CONTAINERS.has(t.name) && FALLBACK_ID.test(id) ? cleanId(id) : null;
  };

  // Which screen each tag sits in, by keeping a stack of open elements.
  const stack: { name: string; screen: string | null }[] = [];
  const raw: { from: string | null; tag: Tag; anchor: number | null }[] = [];
  let clickIndex = 0;
  for (const t of tags) {
    if (t.closing) {
      const at = stack.map((s) => s.name).lastIndexOf(t.name);
      if (at >= 0) stack.length = at;
      continue;
    }
    const current = stack.length ? stack[stack.length - 1].screen : null;
    const own = isScreen(t);
    // Fallback screens are the outermost matches only.
    const screen = own && (marked || !current) ? own : null;
    if (screen && !seen.has(screen) && screens.length < MAX_SCREENS) {
      seen.add(screen);
      const title = t.attrs["data-title"] || t.attrs["aria-label"] || "";
      screens.push({ id: screen, label: title ? title.slice(0, 40) : prettyLabel(screen) });
    }
    const clickable = isClickable(t);
    if (clickable) raw.push({ from: current ?? screen, tag: t, anchor: clickIndex });
    if (clickable) clickIndex++;
    if (!t.selfClosing) stack.push({ name: t.name, screen: screen ?? current });
  }

  const ids = new Set(screens.map((s) => s.id));
  const links: ScreenLink[] = [];
  const key = new Set<string>();
  for (const r of raw) {
    if (!r.from) continue;
    const a = r.tag.attrs;
    let to: string | null = null;
    if (a["data-go"] && ids.has(cleanId(a["data-go"]))) to = cleanId(a["data-go"]);
    else if (a.href?.startsWith("#") && ids.has(a.href.slice(1))) to = a.href.slice(1);
    else if (a.onclick) {
      const lit = a.onclick.match(/['"`]([^'"`]{1,60})['"`]/g) ?? [];
      to = lit.map((s) => s.slice(1, -1)).find((s) => ids.has(s)) ?? null;
    }
    if (!to || to === r.from) continue;
    const k = `${r.from}>${to}>${r.anchor}`;
    if (key.has(k)) continue;
    key.add(k);
    links.push({ from: r.from, to, label: textAfter(code, r.tag.end), anchor: r.anchor });
  }
  return { screens, links, marked };
}

/** Marks every clickable of the source with its index, so a tap in a card names it exactly. */
export function annotateClickables(code: string): string {
  const tags = tokenize(code).filter(isClickable);
  let out = "";
  let last = 0;
  tags.forEach((t, i) => {
    const insertAt = t.start + 1 + t.name.length;
    out += code.slice(last, insertAt) + ` data-cv-i="${i}"`;
    last = insertAt;
  });
  return out + code.slice(last);
}

/** A tiny router added once to creations that get a link from the canvas. */
export const ROUTER_SCRIPT = `<script data-cravio-router>(function(){document.addEventListener("click",function(e){var el=e.target&&e.target.closest&&e.target.closest("[data-go]");if(!el)return;var id=el.getAttribute("data-go");if(el.tagName==="A")e.preventDefault();if(typeof window.cravioGo==="function"){window.cravioGo(id);return}var all=document.querySelectorAll("[data-screen]"),t=null;for(var i=0;i<all.length;i++){var s=all[i];if(s.getAttribute("data-screen")===id){t=s}else{s.style.display="none"}}if(t){t.classList.remove("hidden");t.style.display="";if(getComputedStyle(t).display==="none")t.style.display="block";window.scrollTo(0,0)}})})();</script>`;

const ATTR_SAFE = /^[A-Za-z0-9_-]{1,60}$/;

/**
 * Makes clickable number `anchor` open screen `target`: sets its data-go and adds the router once.
 * Returns null when there is no such clickable or the screen id is not safe to write.
 */
export function injectLink(code: string, anchor: number, target: string): string | null {
  if (!ATTR_SAFE.test(target) || !Number.isInteger(anchor) || anchor < 0) return null;
  const tag = tokenize(code).filter(isClickable)[anchor];
  if (!tag) return null;
  let open = code.slice(tag.start, tag.end);
  if (/\sdata-go\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i.test(open)) {
    open = open.replace(/\sdata-go\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/i, ` data-go="${target}"`);
  } else {
    const at = 1 + tag.name.length;
    open = open.slice(0, at) + ` data-go="${target}"` + open.slice(at);
  }
  let next = code.slice(0, tag.start) + open + code.slice(tag.end);
  if (!next.includes("data-cravio-router")) {
    const body = next.toLowerCase().lastIndexOf("</body>");
    next =
      body >= 0 ? next.slice(0, body) + ROUTER_SCRIPT + next.slice(body) : next + ROUTER_SCRIPT;
  }
  return next;
}

/** Where a screen card sits on the canvas when the creator has not moved it. */
export function autoLayout(
  count: number,
  cardW: number,
  cardH: number,
  gap = 220,
): { x: number; y: number }[] {
  const cols = Math.max(1, Math.min(4, Math.ceil(Math.sqrt(count * 1.6))));
  return Array.from({ length: count }, (_, i) => ({
    x: (i % cols) * (cardW + gap),
    y: Math.floor(i / cols) * (cardH + gap + 40),
  }));
}

/** A smooth wire between two card edges, as an SVG path. */
export function wirePath(a: { x: number; y: number }, b: { x: number; y: number }): string {
  const dx = Math.max(60, Math.abs(b.x - a.x) * 0.5);
  const dir = b.x >= a.x ? 1 : -1;
  return `M ${a.x} ${a.y} C ${a.x + dx * dir} ${a.y}, ${b.x - dx * dir} ${b.y}, ${b.x} ${b.y}`;
}

export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;
export function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number.isFinite(z) ? z : 1));
}

/** Zoom around a point on screen, keeping that point still. */
export function zoomAt(
  view: { x: number; y: number; z: number },
  px: number,
  py: number,
  nextZ: number,
): { x: number; y: number; z: number } {
  const z = clampZoom(nextZ);
  const wx = (px - view.x) / view.z;
  const wy = (py - view.y) / view.z;
  return { x: px - wx * z, y: py - wy * z, z };
}
