import { BOLT, nameHue } from "./png";

/** Every icon a store build needs, from the 1024 store icon down to the Android notification glyph. */
export type IconSpec = { path: string; size: number; kind: "icon" | "maskable" | "notification" };

export const ICON_SPECS: IconSpec[] = [
  // App Store / Xcode
  ...[1024, 180, 167, 152, 120, 87, 80, 76, 60, 58, 40, 29, 20].map((size) => ({
    path: `ios/AppIcon-${size}.png`,
    size,
    kind: "icon" as const,
  })),
  // Google Play listing + launcher densities
  { path: "android/play-store-512.png", size: 512, kind: "icon" },
  ...(
    [
      ["mdpi", 48],
      ["hdpi", 72],
      ["xhdpi", 96],
      ["xxhdpi", 144],
      ["xxxhdpi", 192],
    ] as const
  ).map(([d, size]) => ({
    path: `android/mipmap-${d}/ic_launcher.png`,
    size,
    kind: "icon" as const,
  })),
  { path: "android/maskable-512.png", size: 512, kind: "maskable" },
  ...(
    [
      ["mdpi", 24],
      ["hdpi", 36],
      ["xhdpi", 48],
      ["xxhdpi", 72],
      ["xxxhdpi", 96],
    ] as const
  ).map(([d, size]) => ({
    path: `android/drawable-${d}/ic_notification.png`,
    size,
    kind: "notification" as const,
  })),
  // Web / PWA
  { path: "web/icon-192.png", size: 192, kind: "icon" },
  { path: "web/icon-512.png", size: 512, kind: "icon" },
];

export const SPLASH_SPECS = [
  { path: "splash/splash-1284x2778.png", w: 1284, h: 2778 },
  { path: "splash/splash-1080x1920.png", w: 1080, h: 1920 },
  { path: "splash/splash-2048x2732.png", w: 2048, h: 2732 },
];

export { nameHue } from "./png";

function boltPath(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  BOLT.forEach(([bx, by], i) =>
    i ? ctx.lineTo(x + bx * s, y + by * s) : ctx.moveTo(x + bx * s, y + by * s),
  );
  ctx.closePath();
}

type Ctx = CanvasRenderingContext2D;

/** Draws the app icon: a cover photo if given, else a neon gradient with the first letter. */
export function drawIcon(
  ctx: Ctx,
  size: number,
  name: string,
  kind: IconSpec["kind"],
  cover?: CanvasImageSource | null,
  background = true,
) {
  ctx.clearRect(0, 0, size, size);
  if (kind === "notification") {
    // Android notification icons are white on transparent.
    ctx.fillStyle = "#fff";
    boltPath(ctx, 0, 0, size);
    ctx.fill();
    return;
  }
  const hue = nameHue(name);
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, `hsl(${hue} 85% 58%)`);
  g.addColorStop(1, `hsl(${(hue + 60) % 360} 90% 50%)`);
  if (background) {
    ctx.fillStyle = "#0c0714";
    ctx.fillRect(0, 0, size, size);
  }
  if (cover) {
    ctx.drawImage(cover, 0, 0, size, size);
    return;
  }
  // Maskable icons keep their content in the inner 80% safe zone.
  const pad = kind === "maskable" ? 0 : size * 0.06;
  const r = kind === "maskable" ? 0 : (size - pad * 2) * 0.24;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(pad, pad, size - pad * 2, size - pad * 2, r);
  ctx.fill();
  const bs = kind === "maskable" ? size * 0.62 : size * 0.8;
  ctx.fillStyle = "#fff";
  ctx.shadowColor = "rgba(0,0,0,.3)";
  ctx.shadowBlur = size * 0.03;
  boltPath(ctx, (size - bs) / 2, (size - bs) / 2, bs);
  ctx.fill();
  ctx.shadowBlur = 0;
}

export function drawSplash(
  ctx: Ctx,
  w: number,
  h: number,
  name: string,
  cover?: CanvasImageSource | null,
) {
  const hue = nameHue(name);
  const g = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, h * 0.6);
  g.addColorStop(0, `hsla(${hue} 80% 45% / .55)`);
  g.addColorStop(1, "#0c0714");
  ctx.fillStyle = "#0c0714";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const s = Math.min(w, h) * 0.32;
  ctx.save();
  ctx.translate((w - s) / 2, h * 0.42 - s / 2);
  drawIcon(ctx, s, name, "icon", cover, false);
  ctx.restore();
  ctx.fillStyle = "#fff";
  ctx.font = `700 ${Math.min(w, h) * 0.07}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(name, w / 2, h * 0.42 + s / 2 + Math.min(w, h) * 0.12);
}
