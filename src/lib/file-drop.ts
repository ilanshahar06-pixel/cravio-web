// Dragging files anywhere over the window: which screen receives them. Pure and browser-safe, so
// the rules are tested. Several screens can be mounted at once (the builder and an open advisory
// sheet): the one registered last and still enabled gets the drop, like the topmost layer.

export type DropTarget = { id: number; enabled: () => boolean; onFiles: (files: File[]) => void };

/** A drag that carries files (not selected text or a link). */
export const dragHasFiles = (types: ReadonlyArray<string> | DOMStringList | null | undefined): boolean =>
  !!types && Array.from(types as ArrayLike<string>).includes("Files");

export function createDropRegistry() {
  let targets: DropTarget[] = [];
  let next = 1;
  return {
    add(enabled: () => boolean, onFiles: (files: File[]) => void): () => void {
      const t = { id: next++, enabled, onFiles };
      targets = [...targets, t];
      return () => {
        targets = targets.filter((x) => x.id !== t.id);
      };
    },
    /** The target that would take a drop right now. */
    active(): DropTarget | null {
      for (let i = targets.length - 1; i >= 0; i--) if (targets[i]!.enabled()) return targets[i]!;
      return null;
    },
    size: () => targets.length,
  };
}

/**
 * Counts dragenter/dragleave pairs: the browser fires them for every child element, so the
 * overlay stays up until the drag really leaves the window (or is dropped).
 */
export function createDragDepth() {
  let depth = 0;
  return {
    enter: () => ++depth > 0,
    leave: () => {
      depth = Math.max(0, depth - 1);
      return depth > 0;
    },
    reset: () => {
      depth = 0;
    },
  };
}
