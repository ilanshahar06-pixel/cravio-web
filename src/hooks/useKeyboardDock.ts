import { useEffect } from "react";
import { dockBox, keyboardOpen } from "@/lib/keyboard/dock";

/**
 * While mounted, keeps `--app-vh` and `--app-vtop` on the page equal to the visible area,
 * so a layout with `height: var(--app-vh)` and `top: var(--app-vtop)` ends right at the
 * keyboard. Also marks `data-keyboard="open"` on <html> while the keyboard is up.
 */
export function useKeyboardDock() {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport ?? null;
    let frame = 0;
    const apply = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = dockBox(vv, window.innerHeight);
        root.style.setProperty("--app-vh", `${box.height}px`);
        root.style.setProperty("--app-vtop", `${box.top}px`);
        const open = keyboardOpen(vv, window.innerHeight);
        if (open) root.dataset.keyboard = "open";
        else delete root.dataset.keyboard;
        // iOS sometimes scrolls the page behind a fixed layout; keep it at the top.
        if (open && window.scrollY !== 0 && box.top === 0) window.scrollTo(0, 0);
      });
    };
    apply();
    vv?.addEventListener("resize", apply);
    vv?.addEventListener("scroll", apply);
    window.addEventListener("resize", apply);
    return () => {
      cancelAnimationFrame(frame);
      vv?.removeEventListener("resize", apply);
      vv?.removeEventListener("scroll", apply);
      window.removeEventListener("resize", apply);
      root.style.removeProperty("--app-vh");
      root.style.removeProperty("--app-vtop");
      delete root.dataset.keyboard;
    };
  }, []);
}
