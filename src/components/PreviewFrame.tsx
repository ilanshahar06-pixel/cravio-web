import { useEffect, useRef, useState, type ReactNode } from "react";
import { RotateCw } from "lucide-react";
import { quickCopy } from "@/lib/quick/copy";
import { BEZEL, phoneScreenSize } from "@/lib/quick/phone-frame";

/**
 * Apple-style phone mockup around the builder preview on desktop: a dark titanium bezel with
 * curved corners, a Dynamic Island, side buttons and a soft glass reflection. The children
 * (the preview and its overlays) fill the screen; a floating button rotates the phone.
 */
export function PhoneFrame({
  lang,
  landscape,
  onRotate,
  maxHeight,
  children,
}: {
  lang: string;
  landscape: boolean;
  onRotate: () => void;
  /** CSS height the phone may take, e.g. "65vh". */
  maxHeight: string;
  children: ReactNode;
}) {
  const c = quickCopy(lang).frame;
  const boxRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 360, h: 700 });
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const s = phoneScreenSize(box.clientWidth, box.clientHeight, landscape);
      setSize({ w: s.w, h: s.h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, [landscape]);
  const radius = Math.round(Math.min(size.w, size.h) * 0.13);

  return (
    <div
      ref={boxRef}
      className="relative flex w-full items-center justify-center"
      style={{ height: maxHeight }}
    >
      <div
        className="phone-bezel relative transition-[width,height] duration-500 ease-out"
        style={{
          width: size.w + BEZEL * 2,
          height: size.h + BEZEL * 2,
          borderRadius: radius + BEZEL,
          padding: BEZEL,
        }}
      >
        {/* Side buttons */}
        <span
          aria-hidden
          className={`phone-btn ${landscape ? "left-[22%] -top-[3px] h-[3px] w-12" : "-left-[3px] top-[18%] h-12 w-[3px]"}`}
        />
        <span
          aria-hidden
          className={`phone-btn ${landscape ? "left-[34%] -top-[3px] h-[3px] w-16" : "-left-[3px] top-[30%] h-16 w-[3px]"}`}
        />
        <span
          aria-hidden
          className={`phone-btn ${landscape ? "left-[30%] -bottom-[3px] h-[3px] w-20" : "-right-[3px] top-[24%] h-20 w-[3px]"}`}
        />
        <div
          className="relative h-full w-full overflow-hidden bg-black"
          style={{ borderRadius: radius }}
        >
          {children}
          {/* Dynamic Island */}
          <div
            aria-hidden
            className={`pointer-events-none absolute z-30 rounded-full bg-black shadow-[0_0_0_1px_rgba(255,255,255,.06)] ${landscape ? "left-2 top-1/2 h-[26%] w-[18px] -translate-y-1/2" : "left-1/2 top-2 h-[18px] w-[28%] -translate-x-1/2"}`}
          >
            <span
              className={`absolute rounded-full bg-[#1b2238] ${landscape ? "bottom-[22%] left-1/2 h-2 w-2 -translate-x-1/2" : "right-[18%] top-1/2 h-2 w-2 -translate-y-1/2"}`}
            />
          </div>
          {/* Glass reflection */}
          <div
            aria-hidden
            className="phone-glass pointer-events-none absolute inset-0 z-20"
            style={{ borderRadius: radius }}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={onRotate}
        aria-label={c.rotate}
        title={`${c.rotate} · ${landscape ? c.portrait : c.landscape}`}
        className="absolute end-2 top-2 z-30 flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0e0919]/80 px-3 py-1.5 text-xs font-semibold text-white/85 shadow-[0_0_16px_rgba(124,58,237,.35)] backdrop-blur-xl transition hover:border-purple-400/60 hover:text-white"
      >
        <RotateCw
          className={`h-3.5 w-3.5 transition-transform duration-500 ${landscape ? "rotate-90" : ""}`}
          aria-hidden
        />
        {landscape ? c.portrait : c.landscape}
      </button>
    </div>
  );
}
