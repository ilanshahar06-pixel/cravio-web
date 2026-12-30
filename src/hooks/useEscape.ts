import { useEffect, useRef } from "react";
import { pushEscape } from "@/lib/escape-stack";

/** While `open`, Esc calls `onClose` (only for the topmost open overlay). */
export function useEscape(open: boolean, onClose: () => void) {
  const ref = useRef(onClose);
  ref.current = onClose;
  useEffect(() => {
    if (!open) return;
    return pushEscape(() => ref.current());
  }, [open]);
}
