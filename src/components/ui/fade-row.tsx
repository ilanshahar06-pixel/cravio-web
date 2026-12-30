import { useRef, type HTMLAttributes } from "react";
import { useScrollFades } from "@/hooks/useScrollFades";

/**
 * A sideways row of chips or tabs: no visible bar, a soft fade on a side with more to see, and a
 * mouse wheel scrolls it sideways. Keyboard focus scrolls chips into view as usual; RTL-safe.
 */
export function FadeRow({ className = "", children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollFades(ref, "x");
  return (
    <div ref={ref} {...rest} className={`scrollbar-none overflow-x-auto ${className}`}>
      {children}
    </div>
  );
}
