// Esc closes the topmost open window or menu. Radix dialogs, sheets, dropdowns and popovers close
// themselves; this covers Cravio's own overlays. Each open overlay pushes its close function; Esc
// closes only the newest one, and steps aside while a Radix layer (which handles Esc itself) is open.

type Entry = { id: number; close: () => void };
const stack: Entry[] = [];
let nextId = 1;
let listening = false;

/** An open Radix layer (menu, popover, listbox or dialog) takes Esc first. */
const RADIX_OPEN = '[data-radix-popper-content-wrapper], [role="menu"][data-state="open"], [role="listbox"][data-state="open"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

export function onEscapeKey(e: Pick<KeyboardEvent, "key" | "defaultPrevented" | "isComposing" | "preventDefault" | "stopPropagation">, doc: Pick<Document, "querySelector"> | null): boolean {
  if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return false;
  if (doc?.querySelector(RADIX_OPEN)) return false;
  const top = stack.at(-1);
  if (!top) return false;
  e.preventDefault();
  e.stopPropagation();
  top.close();
  return true;
}

/** Registers an open overlay's close function; returns the function that unregisters it. */
export function pushEscape(close: () => void): () => void {
  const entry = { id: nextId++, close };
  stack.push(entry);
  if (!listening && typeof window !== "undefined") {
    listening = true;
    window.addEventListener("keydown", (e) => void onEscapeKey(e, document));
  }
  return () => {
    const i = stack.findIndex((x) => x.id === entry.id);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** For tests. */
export const escapeStackSize = () => stack.length;
