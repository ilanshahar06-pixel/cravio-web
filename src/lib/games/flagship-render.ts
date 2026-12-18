// Draws a Neon Cyber Strike world on a 2D canvas in field units (480×800): a synthwave grid,
// stars, neon vector ships with a cheap glow (a wide faint stroke under a thin bright one).

import { FIELD_H, FIELD_W, type Enemy, type World } from "./flagship-neon-strike";

type C = CanvasRenderingContext2D;

function glowPath(ctx: C, color: string, width: number, path: () => void, fill?: string) {
  ctx.beginPath();
  path();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.strokeStyle = color;
  ctx.globalAlpha *= 0.28;
  ctx.lineWidth = width * 4;
  ctx.stroke();
  ctx.globalAlpha /= 0.28;
  ctx.lineWidth = width;
  ctx.stroke();
}

function background(ctx: C, w: World) {
  const hue = w.plan.hue;
  const g = ctx.createLinearGradient(0, 0, 0, FIELD_H);
  g.addColorStop(0, `hsl(${hue} 70% 4%)`);
  g.addColorStop(0.65, `hsl(${(hue + 40) % 360} 60% 7%)`);
  g.addColorStop(1, `hsl(${hue} 80% 12%)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  // Stars in three layers.
  for (let layer = 0; layer < 3; layer++) {
    const sp = 30 + layer * 55;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + layer * 0.22})`;
    for (let i = 0; i < 28; i++) {
      const x = (i * 173 + layer * 59) % FIELD_W;
      const y = (i * 97 + layer * 211 + w.t * sp + w.played * 0) % FIELD_H;
      const s = 1 + layer * 0.6;
      ctx.fillRect(x, y, s, s);
    }
  }
  // Perspective grid on the floor.
  const horizon = FIELD_H * 0.62;
  ctx.save();
  ctx.strokeStyle = `hsla(${hue} 100% 60% / .22)`;
  ctx.lineWidth = 1;
  for (let i = -10; i <= 10; i++) {
    ctx.beginPath();
    ctx.moveTo(FIELD_W / 2 + i * 12, horizon);
    ctx.lineTo(FIELD_W / 2 + i * 90, FIELD_H);
    ctx.stroke();
  }
  const scroll = (w.t * 0.9) % 1;
  for (let i = 0; i < 10; i++) {
    const k = (i + scroll) / 10;
    const y = horizon + (FIELD_H - horizon) * k * k;
    ctx.globalAlpha = k;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD_W, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx: C, w: World) {
  const p = w.player;
  if (p.inv > 0 && Math.floor(w.t * 14) % 2 === 0 && w.phase === "play") return;
  const { x, y } = p;
  // Engine flame.
  const fl = 10 + Math.sin(w.t * 40) * 4;
  ctx.fillStyle = "rgba(34,211,238,.75)";
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 14);
  ctx.lineTo(x, y + 14 + fl);
  ctx.lineTo(x + 6, y + 14);
  ctx.fill();
  glowPath(
    ctx,
    "#c084fc",
    2.5,
    () => {
      ctx.moveTo(x, y - 24);
      ctx.lineTo(x + 7, y - 6);
      ctx.lineTo(x + 22, y + 10);
      ctx.lineTo(x + 8, y + 8);
      ctx.lineTo(x + 5, y + 15);
      ctx.lineTo(x - 5, y + 15);
      ctx.lineTo(x - 8, y + 8);
      ctx.lineTo(x - 22, y + 10);
      ctx.lineTo(x - 7, y - 6);
      ctx.closePath();
    },
    "rgba(88,28,135,.85)",
  );
  glowPath(
    ctx,
    "#67e8f9",
    1.5,
    () => {
      ctx.ellipse(x, y - 4, 3, 7, 0, 0, Math.PI * 2);
    },
    "rgba(103,232,249,.5)",
  );
  if (p.shield > 0) {
    ctx.save();
    ctx.globalAlpha = p.shield < 2 ? 0.4 + 0.4 * Math.sin(w.t * 20) : 0.8;
    glowPath(ctx, "#22d3ee", 2, () => ctx.arc(x, y, 32, 0, Math.PI * 2));
    ctx.restore();
  }
}

function drawEnemy(ctx: C, w: World, e: Enemy) {
  const hue = w.plan.hue;
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.kind === "drone") {
    const col = `hsl(${hue} 100% 66%)`;
    glowPath(
      ctx,
      col,
      2,
      () => {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
          const px = Math.cos(a) * e.r;
          const py = Math.sin(a) * e.r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      },
      `hsla(${hue} 80% 20% / .8)`,
    );
    ctx.rotate(e.t * 3);
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, e.r * 0.45, 0, Math.PI * 1.4);
    ctx.stroke();
  } else if (e.kind === "interceptor") {
    ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
    glowPath(
      ctx,
      "#fb7185",
      2.2,
      () => {
        ctx.moveTo(0, e.r + 4);
        ctx.lineTo(e.r, -e.r);
        ctx.lineTo(0, -e.r * 0.3);
        ctx.lineTo(-e.r, -e.r);
        ctx.closePath();
      },
      "rgba(76,5,25,.85)",
    );
  } else if (e.kind === "bomber") {
    if (e.cloaked) ctx.globalAlpha = 0.12 + 0.08 * Math.sin(e.t * 18);
    glowPath(
      ctx,
      "#a3e635",
      2.4,
      () => {
        ctx.moveTo(0, e.r * 0.7);
        ctx.lineTo(e.r * 1.4, -e.r * 0.5);
        ctx.lineTo(e.r * 0.4, -e.r * 0.3);
        ctx.lineTo(0, -e.r * 0.7);
        ctx.lineTo(-e.r * 0.4, -e.r * 0.3);
        ctx.lineTo(-e.r * 1.4, -e.r * 0.5);
        ctx.closePath();
      },
      "rgba(26,46,5,.85)",
    );
  } else if (e.kind === "minion") {
    ctx.rotate(e.t * 6);
    glowPath(
      ctx,
      "#fb923c",
      1.8,
      () => {
        ctx.moveTo(0, -e.r);
        ctx.lineTo(e.r, 0);
        ctx.lineTo(0, e.r);
        ctx.lineTo(-e.r, 0);
        ctx.closePath();
      },
      "rgba(67,20,7,.9)",
    );
  } else {
    drawMothership(ctx, w, e);
  }
  ctx.restore();
  if (e.kind !== "mothership" && e.max > 1 && e.hp < e.max && !e.cloaked) {
    ctx.fillStyle = "rgba(255,255,255,.18)";
    ctx.fillRect(e.x - 16, e.y - e.r - 10, 32, 3);
    ctx.fillStyle = `hsl(${hue} 100% 65%)`;
    ctx.fillRect(e.x - 16, e.y - e.r - 10, 32 * Math.max(0, e.hp / e.max), 3);
  }
}

function drawMothership(ctx: C, w: World, e: Enemy) {
  const b = w.boss;
  const stage = b?.stage ?? 1;
  const hull = stage === 3 ? "#f43f5e" : stage === 2 ? "#e879f9" : "#a78bfa";
  // Hull.
  glowPath(
    ctx,
    hull,
    3,
    () => ctx.ellipse(0, 0, e.r * 1.25, e.r * 0.42, 0, 0, Math.PI * 2),
    "rgba(30,10,50,.92)",
  );
  glowPath(
    ctx,
    "#67e8f9",
    2,
    () => ctx.ellipse(0, -e.r * 0.28, e.r * 0.48, e.r * 0.32, 0, Math.PI, 0),
    "rgba(8,51,68,.8)",
  );
  // Rotating lights.
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + e.t * 1.5;
    const lx = Math.cos(a) * e.r * 1.05;
    const ly = Math.sin(a) * e.r * 0.3;
    if (Math.sin(a) < -0.2) continue;
    ctx.fillStyle = i % 2 ? "#fde047" : "#22d3ee";
    ctx.beginPath();
    ctx.arc(lx, ly + 4, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Cannons.
  ctx.fillStyle = hull;
  ctx.fillRect(-64, 18, 8, 16);
  ctx.fillRect(56, 18, 8, 16);
  // Shield bubble.
  if (b && b.shield > 0) {
    ctx.save();
    const k = b.shield / b.shieldMax;
    ctx.globalAlpha = 0.25 + 0.55 * k;
    ctx.setLineDash([14, 8]);
    ctx.lineDashOffset = -e.t * 40;
    glowPath(
      ctx,
      "#22d3ee",
      2,
      () => ctx.ellipse(0, 0, e.r * 1.5, e.r * 0.8, 0, 0, Math.PI * 2),
      `rgba(34,211,238,${0.05 + 0.08 * k})`,
    );
    ctx.restore();
  }
}

function drawBullets(ctx: C, w: World) {
  for (const b of w.bullets) {
    if (b.from === "p") {
      ctx.fillStyle = "rgba(103,232,249,.3)";
      ctx.fillRect(b.x - 3, b.y - 10, 6, 18);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillRect(b.x - 1.2, b.y - 8, 2.4, 14);
    } else if (b.homing > 0 || (b.big && b.r <= 6)) {
      const a = Math.atan2(b.vy, b.vx);
      ctx.strokeStyle = "rgba(232,121,249,.35)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(a) * 26, b.y - Math.sin(a) * 26);
      ctx.stroke();
      ctx.strokeStyle = "#f5d0fe";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = b.big ? "rgba(163,230,53,.35)" : "rgba(244,114,182,.35)";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = b.big ? "#ecfccb" : "#fce7f3";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCrates(ctx: C, w: World) {
  for (const c of w.crates) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(Math.sin(c.t * 2) * 0.3);
    const pulse = 0.7 + 0.3 * Math.sin(c.t * 6);
    ctx.globalAlpha = pulse;
    glowPath(ctx, "#fbbf24", 2.2, () => ctx.rect(-13, -13, 26, 26), "rgba(69,26,3,.9)");
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#fde68a";
    ctx.font = "bold 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", 0, 1);
    ctx.restore();
  }
}

function drawSparks(ctx: C, w: World) {
  for (const s of w.sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 2));
    ctx.fillStyle = `hsl(${s.hue} 100% 75%)`;
    ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
  }
  ctx.globalAlpha = 1;
}

/** Draws the whole frame. The canvas transform must already map field units to pixels. */
export function drawWorld(ctx: C, w: World) {
  ctx.save();
  if (w.shake > 0)
    ctx.translate(Math.sin(w.t * 90) * 14 * w.shake, Math.cos(w.t * 77) * 14 * w.shake);
  background(ctx, w);
  ctx.lineJoin = "round";
  drawCrates(ctx, w);
  for (const e of w.enemies) drawEnemy(ctx, w, e);
  drawBullets(ctx, w);
  if (w.phase === "play" || w.phase === "clear" || w.phase === "win") drawPlayer(ctx, w);
  drawSparks(ctx, w);
  ctx.restore();
  if (w.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, w.flash)})`;
    ctx.fillRect(0, 0, FIELD_W, FIELD_H);
  }
}
