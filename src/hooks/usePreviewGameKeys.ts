import { useEffect, useRef, type RefObject } from "react";
import { isTyping, keyMessage, shouldForward } from "@/lib/preview-keys";

/**
 * Game keys for a preview iframe (which must include KEYBOARD_BRIDGE_HOOK). While the mouse is
 * over the preview, or after a tap in it, the arrows, Space, WASD and Enter go to the creation;
 * key up is sent too, so a held key keeps moving. The page around it doesn't scroll, and other
 * key listeners see the key as handled (`defaultPrevented`), so letter shortcuts wait.
 * A tap anywhere else gives the keys back. Typing in a field never goes to the game.
 */
export function usePreviewGameKeys(
  boxRef: RefObject<HTMLElement | null>,
  iframeRef: RefObject<HTMLIFrameElement | null>,
  /** True while the preview is used for something else (inspecting, drawing). */
  paused: () => boolean,
) {
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  useEffect(() => {
    const state = { hover: false, playing: false };
    const inPreview = (t: EventTarget | null) => !!boxRef.current?.contains(t as Node);
    const focusGame = () => {
      // Never pull focus out of the prompt bar or a field the person is typing in.
      if (isTyping(document.activeElement)) return;
      try {
        iframeRef.current?.contentWindow?.focus();
      } catch {
        /* not ready */
      }
    };
    const onOver = (e: PointerEvent) => {
      const over = inPreview(e.target);
      if (over && !state.hover && e.pointerType === "mouse") focusGame();
      state.hover = over;
    };
    const onDown = (e: PointerEvent) => {
      state.playing = inPreview(e.target);
      if (state.playing) focusGame();
    };
    const onKey = (e: KeyboardEvent) => {
      const active = (state.hover || state.playing) && !pausedRef.current();
      if (!shouldForward(e, active)) return;
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      e.preventDefault();
      win.postMessage(keyMessage(e), "*");
    };
    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("pointerdown", onDown, true);
    // Capture: runs before the page's own shortcuts.
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("keyup", onKey, true);
    return () => {
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("keyup", onKey, true);
    };
  }, [boxRef, iframeRef]);
}
