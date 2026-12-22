// A short burst of neon fireworks over the page (purple, cyan, pink, gold), then it cleans itself up.

const COLORS = ["#a855f7", "#22d3ee", "#f472b6", "#fbbf24", "#34d399", "#ffffff"];

export function fireworks(bursts = 5, ms = 2400) {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:200";
  document.body.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  const ctx = cv.getContext("2d")!;
  ctx.scale(dpr, dpr);
  type P = { x: number; y: number; vx: number; vy: number; life: number; c: string };
  const ps: P[] = [];
  const boom = () => {
    const x = innerWidth * (0.2 + Math.random() * 0.6);
    const y = innerHeight * (0.15 + Math.random() * 0.35);
    const c = COLORS[Math.floor(Math.random() * COLORS.length)]!;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const sp = 2 + Math.random() * 4;
      ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: Math.random() < 0.2 ? "#ffffff" : c });
    }
  };
  for (let i = 0; i < bursts; i++) setTimeout(boom, i * 260);
  const end = performance.now() + ms;
  const tick = (now: number) => {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = "lighter";
    for (const p of ps) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.06;
      p.vx *= 0.985;
      p.life -= 0.012;
      if (p.life <= 0) continue;
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.c;
      ctx.shadowColor = p.c;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (now < end) requestAnimationFrame(tick);
    else cv.remove();
  };
  requestAnimationFrame(tick);
}
