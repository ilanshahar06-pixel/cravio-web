// Winter and New Year decorations. Purely decorative: aria-hidden, pointer-events none, drawn
// in absolutely or fixed positioned layers so nothing on the page moves. Original SVG art.
// Each piece renders nothing until the browser knows it is the season (see useSeason).

import { useEffect, useMemo, useState } from "react";
import { flakeCount } from "@/lib/seasonal/season";

/** A small six-armed snowflake. */
function Flake({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="-10 -10 20 20" fill="none" stroke="currentColor" strokeWidth={1.15} strokeLinecap="round">
      {[0, 60, 120].map((r) => (
        <g key={r} transform={`rotate(${r})`}>
          <path d="M0 -9V9" />
          <path d="M0 -6l-2.5 -2.5M0 -6l2.5 -2.5M0 6l-2.5 2.5M0 6l2.5 2.5" />
        </g>
      ))}
    </svg>
  );
}

/** A repeatable pseudo-random number in [0, 1) for flake i (stable between renders). */
const rnd = (i: number, salt: number) => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Slow snow behind the page: at most 25 pieces, 12 on a phone. Fills its positioned parent.
 * Mostly soft round dots with a faint glow, and a few translucent six-armed flakes. In light mode
 * they are white, pale blue and lilac at low strength; in dark mode soft white at mixed strength.
 */
export function Snowfall({ className = "" }: { className?: string }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const fit = () => setCount(flakeCount(window.innerWidth));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const flakes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        left: rnd(i, 1) * 100,
        size: 7 + rnd(i, 2) * 9,
        dur: 16 + rnd(i, 3) * 14,
        delay: -rnd(i, 4) * 30,
        sway: 10 + rnd(i, 5) * 24,
        opacity: 0.35 + rnd(i, 6) * 0.45,
        // Two of every three are soft dots; the rest are fine flakes.
        dot: rnd(i, 7) < 0.66,
        tint: Math.floor(rnd(i, 8) * 3),
      })),
    [count],
  );
  if (!count) return null;
  return (
    <div aria-hidden className={`cravio-decor pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      {flakes.map((f, i) => (
        <span
          key={i}
          data-tint={f.tint}
          className="cravio-flake absolute -top-6"
          style={{ left: `${f.left}%`, opacity: f.opacity, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, ["--sway" as string]: `${f.sway}px` }}
        >
          {f.dot ? (
            <span className="cravio-snow-dot block" style={{ width: f.size * 0.6, height: f.size * 0.6 }} />
          ) : (
            <span className="cravio-snow-star block">
              <Flake size={f.size + 2} />
            </span>
          )}
        </span>
      ))}
    </div>
  );
}

const BULBS = ["#a855f7", "#22d3ee", "#ec4899", "#fbbf24"] as const;

/** A thin string of lights along the top edge (purple, cyan, pink, gold). Scrolls with the page. */
export function HolidayLights() {
  // Enough 120px segments for a wide screen; the row is clipped to the page width.
  const segments = 24;
  return (
    <div aria-hidden className="cravio-decor pointer-events-none absolute inset-x-0 top-0 z-[41] flex h-5 overflow-hidden">
      {Array.from({ length: segments }, (_, s) => (
        <svg key={s} width={120} height={20} viewBox="0 0 120 20" className="shrink-0" fill="none">
          <path d="M0 2 Q30 9 60 2 T120 2" stroke="currentColor" strokeWidth={1} className="text-foreground/30" />
          {[0, 1, 2, 3].map((b) => {
            const x = 15 + b * 30;
            const y = b % 2 === 0 ? 6.2 : 4.6;
            const color = BULBS[(s * 4 + b) % 4];
            return (
              <g key={b} className="cravio-bulb" style={{ animationDelay: `${((s * 4 + b) % 7) * 0.45}s` }}>
                <rect x={x - 1.2} y={y - 1.5} width={2.4} height={2} rx={0.6} className="fill-foreground/40" />
                <ellipse cx={x} cy={y + 3.6} rx={2.4} ry={3.4} fill={color} style={{ filter: `drop-shadow(0 0 3px ${color})` }} />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

/**
 * Snow resting on the top edge of a box (the home composer). Place inside a relative parent.
 * A soft drift: rounded, uneven mounds that thin out to nothing at both ends, white fading to a
 * pale ice blue, slightly see-through, with a barely-there shadow.
 */
export function SnowCap() {
  return (
    <svg aria-hidden viewBox="0 0 400 16" preserveAspectRatio="none" className="cravio-decor pointer-events-none absolute inset-x-6 -top-[8px] z-10 h-[14px] w-[calc(100%-3rem)] opacity-[.93]">
      <defs>
        <linearGradient id="cravio-snowcap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="70%" stopColor="#f4f8ff" />
          <stop offset="100%" stopColor="#dbe8fb" />
        </linearGradient>
      </defs>
      <path
        d="M0 12.6 C7 11.4 11 8.8 19 7.8 C31 6.3 37 3.4 51 3.7 C63 4 67 7.1 79 6.5 C93 5.7 101 2.3 119 2.7 C133 3 139 6.3 153 6.1 C169 5.9 177 3.5 195 3.9 C211 4.3 215 7.5 231 6.9 C247 6.3 257 2.1 277 2.9 C293 3.5 299 6.7 313 6.3 C327 5.9 335 3.7 349 4.5 C363 5.3 373 8.3 385 9.5 C393 10.3 397 11.7 400 12.6 C381 13.7 361 13.3 341 12.9 C301 12.3 261 13.5 201 13.3 C141 13.1 101 12.5 61 13 C37 13.3 17 13.5 0 12.6 Z"
        fill="url(#cravio-snowcap)"
        style={{ filter: "drop-shadow(0 1px 1.5px rgba(110,130,190,.18))" }}
      />
      {/* A faint glint along the top of the mounds. */}
      <path
        d="M24 7.4 C36 5.4 42 3.8 52 4.3 M104 3.6 C110 3 116 3 122 3.4 M262 3.4 C268 2.8 274 2.8 281 3.4 M336 4.6 C342 4.2 347 4.4 352 5"
        stroke="#ffffff"
        strokeWidth={0.9}
        strokeLinecap="round"
        fill="none"
        opacity={0.9}
      />
    </svg>
  );
}

/** A small knitted winter hat for the logo. Place inside a relative parent the logo's size. */
export function WinterHat() {
  return (
    <svg aria-hidden viewBox="0 0 32 28" className="cravio-decor pointer-events-none absolute -end-2 -top-3.5 z-10 h-6 w-7 rotate-[14deg] rtl:-rotate-[14deg]">
      <path d="M4 21 C4 10 10 4 17 4 C24 4 28 11 28 21 Z" fill="#7c3aed" />
      <path d="M6.5 14 H26 M5.2 17.5 H27.3" stroke="#22d3ee" strokeWidth={2} />
      <rect x={2} y={19.5} width={28} height={6} rx={3} fill="#f8fafc" />
      <path d="M6 22.5 h20" stroke="#cbd5e1" strokeWidth={1} strokeDasharray="1.5 2" />
      <circle cx={17} cy={4} r={3.6} fill="#f8fafc" />
    </svg>
  );
}

/** A short snowflake celebration (1.2 s) when a build finished well. Fixed, over everything. */
export function SnowBurst({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDone, 1300);
    return () => window.clearTimeout(id);
  }, [onDone]);
  const flakes = Array.from({ length: 16 }, (_, i) => {
    const angle = (i / 16) * Math.PI * 2 + rnd(i, 7) * 0.4;
    const dist = 90 + rnd(i, 8) * 120;
    return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7 + 40, size: 9 + rnd(i, 9) * 9, delay: rnd(i, 10) * 0.15 };
  });
  return (
    <div aria-hidden className="cravio-decor pointer-events-none fixed inset-0 z-[90] grid place-items-center overflow-hidden">
      <div className="relative h-0 w-0">
        {flakes.map((f, i) => (
          <span
            key={i}
            className="cravio-burst absolute -ms-2 -mt-2 text-sky-300 dark:text-white"
            style={{ ["--x" as string]: `${f.x}px`, ["--y" as string]: `${f.y}px`, animationDelay: `${f.delay}s` }}
          >
            <Flake size={f.size} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Gentle New Year fireworks behind the page: a few soft bursts, one at a time. */
export function Fireworks() {
  const [shots, setShots] = useState<{ id: number; x: number; y: number; hue: number }[]>([]);
  useEffect(() => {
    let n = 0;
    const fire = () => {
      n += 1;
      const shot = { id: n, x: 12 + rnd(n, 11) * 76, y: 10 + rnd(n, 12) * 30, hue: [275, 190, 320, 45][n % 4]! };
      setShots((s) => [...s.slice(-2), shot]);
    };
    fire();
    const id = window.setInterval(fire, 2600);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div aria-hidden className="cravio-decor cravio-fireworks pointer-events-none absolute inset-0 overflow-hidden">
      {shots.map((s) => (
        <span key={s.id} className="absolute" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
          {Array.from({ length: 12 }, (_, i) => (
            <span
              key={i}
              className="cravio-spark absolute h-1 w-1 rounded-full"
              style={{
                background: `hsl(${s.hue} 90% 70%)`,
                boxShadow: `0 0 6px hsl(${s.hue} 90% 65%)`,
                ["--a" as string]: `${i * 30}deg`,
              }}
            />
          ))}
        </span>
      ))}
    </div>
  );
}
