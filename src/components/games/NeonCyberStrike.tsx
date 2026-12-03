import { useEffect, useRef, useState } from "react";
import { Heart, Bomb, X, Play, RotateCcw } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import { LEVELS, START_BOMBS, START_HEARTS, bombTap, bossFireRate, canShoot, loseHeart, type Level } from "@/lib/games/neon-cyber-strike";

const COPY: Record<Lang, Record<string, string>> = {
  he: { start: "התחל משימה", level: "שלב", charging: "הנשק נטען", bombArm: "לחץ שוב להטלת פצצה", over: "המשחק נגמר", win: "הצלת את כדור הארץ!", again: "שחק שוב", next: "שלב הבא", clear: "השלב הושלם", survive: "שרוד", hint: "גרור או חצים לזוז · רווח לפצצה", close: "סגור", enraged: "החללית מתעצבנת!" },
  en: { start: "Start mission", level: "Level", charging: "Weapon charging", bombArm: "Tap again to drop bomb", over: "Game over", win: "You saved Earth!", again: "Play again", next: "Next level", clear: "Level cleared", survive: "Survive", hint: "Drag or arrows to move · Space for bomb", close: "Close", enraged: "The ship is enraged!" },
  ar: { start: "ابدأ المهمة", level: "المرحلة", charging: "السلاح يُشحن", bombArm: "اضغط مجددًا لإلقاء القنبلة", over: "انتهت اللعبة", win: "أنقذت الأرض!", again: "العب مجددًا", next: "المرحلة التالية", clear: "اكتملت المرحلة", survive: "انجُ", hint: "اسحب أو الأسهم للتحرك · المسافة للقنبلة", close: "إغلاق", enraged: "السفينة غاضبة!" },
  ru: { start: "Начать миссию", level: "Уровень", charging: "Оружие заряжается", bombArm: "Нажмите ещё раз для бомбы", over: "Игра окончена", win: "Вы спасли Землю!", again: "Играть снова", next: "Следующий уровень", clear: "Уровень пройден", survive: "Выживи", hint: "Тяни или стрелки · Пробел — бомба", close: "Закрыть", enraged: "Корабль в ярости!" },
  es: { start: "Iniciar misión", level: "Nivel", charging: "Arma cargando", bombArm: "Toca otra vez para la bomba", over: "Fin del juego", win: "¡Salvaste la Tierra!", again: "Jugar otra vez", next: "Siguiente nivel", clear: "Nivel superado", survive: "Sobrevive", hint: "Arrastra o flechas · Espacio para bomba", close: "Cerrar", enraged: "¡La nave se enfurece!" },
};

type Ent = { x: number; y: number; vx: number; vy: number; r: number; hp: number; max: number; t: number };
type Phase = "intro" | "play" | "clear" | "over" | "win";

export function NeonCyberStrike({ onClose }: { onClose: () => void }) {
  const { lang } = useI18n();
  const c = COPY[lang];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<Phase>("intro");
  const [levelIdx, setLevelIdx] = useState(0);
  const [hearts, setHearts] = useState(START_HEARTS);
  const [bombs, setBombs] = useState(START_BOMBS);
  const [armed, setArmed] = useState(false);
  const [hud, setHud] = useState({ time: 0, lock: 0, enraged: false, progress: 0 });
  const st = useRef({ hearts: START_HEARTS, bombs: START_BOMBS, armed: false, bombNow: false });

  const pressBomb = () => {
    const r = bombTap(st.current.bombs, st.current.armed);
    st.current.bombs = r.bombs; st.current.armed = r.armed;
    if (r.fired) st.current.bombNow = true;
    setBombs(r.bombs); setArmed(r.armed);
  };

  useEffect(() => {
    if (phase !== "play") return;
    const cv = canvasRef.current!;
    const ctx = cv.getContext("2d")!;
    const L: Level = LEVELS[levelIdx]!;
    const W = () => cv.width, H = () => cv.height;
    const fit = () => { cv.width = cv.clientWidth; cv.height = cv.clientHeight; };
    fit(); window.addEventListener("resize", fit);
    const p = { x: W() / 2, y: H() - 80, inv: 0 };
    let target = { x: p.x, y: p.y };
    const keys = new Set<string>();
    const shots: Ent[] = [], foes: Ent[] = [], ebul: Ent[] = [], rocks: Ent[] = [], sparks: Ent[] = [];
    let elapsed = 0, fireCd = 0, spawned = 0, spawnCd = 0, shake = 0, enraged = false, done = false, last = performance.now(), raf = 0, hudCd = 0;
    const isBoss = L.kind === "boss";
    if (isBoss) foes.push({ x: W() / 2, y: 110, vx: 120, vy: 0, r: 60, hp: L.hp, max: L.hp, t: 0 });
    const burst = (x: number, y: number, n: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 60 + Math.random() * 260; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2, hp: 0.6, max: 0.6, t: 0 }); } };
    const hit = () => {
      if (p.inv > 0 || done) return;
      const r = loseHeart(st.current.hearts); st.current.hearts = r.hearts; setHearts(r.hearts);
      p.inv = 1.5; shake = 0.4; burst(p.x, p.y, 30);
      if (r.gameOver) { done = true; setTimeout(() => setPhase("over"), 600); }
    };
    const finish = () => { if (done) return; done = true; setTimeout(() => setPhase(levelIdx === LEVELS.length - 1 ? "win" : "clear"), 500); };
    const onMove = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); target = { x: e.clientX - b.left, y: e.clientY - b.top - 40 }; };
    const kd = (e: KeyboardEvent) => { keys.add(e.key); if (e.key === " ") { e.preventDefault(); pressBomb(); } };
    const ku = (e: KeyboardEvent) => keys.delete(e.key);
    cv.addEventListener("pointermove", onMove); cv.addEventListener("pointerdown", onMove);
    window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const col = (a: Ent | typeof p, b: Ent, r: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; elapsed += dt;
      // movement
      const sp = 420 * dt;
      if (keys.size) { if (keys.has("ArrowLeft")) target.x -= sp; if (keys.has("ArrowRight")) target.x += sp; if (keys.has("ArrowUp")) target.y -= sp; if (keys.has("ArrowDown")) target.y += sp; }
      target.x = Math.max(20, Math.min(W() - 20, target.x)); target.y = Math.max(H() * 0.35, Math.min(H() - 30, target.y));
      p.x += (target.x - p.x) * Math.min(1, dt * 12); p.y += (target.y - p.y) * Math.min(1, dt * 12); p.inv -= dt;
      // shooting
      fireCd -= dt;
      if (canShoot(L, elapsed) && fireCd <= 0 && L.kind !== "survive") { fireCd = 0.16; shots.push({ x: p.x - 8, y: p.y - 18, vx: 0, vy: -700, r: 3, hp: 1, max: 1, t: 0 }, { x: p.x + 8, y: p.y - 18, vx: 0, vy: -700, r: 3, hp: 1, max: 1, t: 0 }); }
      // bomb
      if (st.current.bombNow) { st.current.bombNow = false; shake = 0.6; ebul.length = 0; rocks.length = 0; for (const f of foes) { f.hp -= isBoss ? Math.ceil(f.max * 0.2) : 999; burst(f.x, f.y, 25); } }
      // spawning
      if (L.kind === "wave") { spawnCd -= dt; if (spawned < L.enemies && spawnCd <= 0 && foes.length < 6) { spawnCd = 1.1; spawned++; foes.push({ x: 40 + Math.random() * (W() - 80), y: -30, vx: (Math.random() - 0.5) * 160, vy: 60 + levelIdx * 3, r: 20, hp: L.hp, max: L.hp, t: Math.random() * 6 }); } }
      if (L.kind === "asteroids" || L.kind === "survive") { spawnCd -= dt; if (spawnCd <= 0) { spawnCd = L.kind === "survive" ? 0.55 : 0.4; if (L.kind === "survive") { const gap = 140, gx = 60 + Math.random() * (W() - 120 - gap); for (let x = 0; x < W(); x += 34) if (x < gx || x > gx + gap) rocks.push({ x, y: -20, vx: 0, vy: 260, r: 15, hp: 99, max: 99, t: 0 }); } else { const r = 14 + Math.random() * 26; rocks.push({ x: Math.random() * W(), y: -40, vx: (Math.random() - 0.5) * 80, vy: 220 + Math.random() * 160, r, hp: r > 30 ? L.hp * 2 : L.hp, max: 1, t: 0 }); } } }
      // foes
      for (const f of foes) {
        f.t += dt;
        if (isBoss) { f.x += f.vx * dt; if (f.x < 70 || f.x > W() - 70) f.vx *= -1; }
        else { f.x += (f.vx + Math.sin(f.t * 2) * 90) * dt; f.y += f.vy * dt; if (f.y > H() * 0.55) f.vy = -Math.abs(f.vy) * 0.5; if (f.y < 40 && f.vy < 0) f.vy = Math.abs(f.vy); if (f.x < 20 || f.x > W() - 20) f.vx *= -1; }
        const rate = isBoss ? bossFireRate(L, enraged) : L.fire;
        if (Math.random() < rate * dt) {
          if (isBoss) { const n = enraged ? 7 : 5; for (let i = 0; i < n; i++) { const a = Math.atan2(p.y - f.y, p.x - f.x) + (i - (n - 1) / 2) * 0.22; ebul.push({ x: f.x, y: f.y + 30, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, r: 5, hp: 1, max: 1, t: 0 }); } }
          else { const a = Math.atan2(p.y - f.y, p.x - f.x); ebul.push({ x: f.x, y: f.y, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, r: 4, hp: 1, max: 1, t: 0 }); }
        }
        if (!isBoss && col(p, f, f.r + 12)) { hit(); f.hp = 0; }
      }
      // player bullets
      for (const s of shots) {
        s.y += s.vy * dt;
        for (const f of foes) if (s.hp > 0 && f.hp > 0 && col(s, f, f.r)) { s.hp = 0; if (isBoss && L.intercept && Math.random() < L.intercept) { burst(s.x, s.y, 4); continue; } f.hp -= isBoss && L.hp <= 20 ? 0.25 : 1; burst(s.x, s.y, 3); if (isBoss && L.enrage && !enraged) enraged = true; }
        for (const r of rocks) if (s.hp > 0 && r.hp < 50 && col(s, r, r.r)) { s.hp = 0; r.hp -= 1; if (r.hp <= 0) burst(r.x, r.y, 10); }
      }
      // enemy bullets & rocks
      for (const b of ebul) { b.x += b.vx * dt; b.y += b.vy * dt; if (col(p, b, b.r + 10)) { b.hp = 0; hit(); } }
      for (const r of rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.t += dt; if (r.hp > 0 && col(p, r, r.r + 10)) { r.hp = 0; hit(); } }
      for (const f of foes) if (f.hp <= 0 && f.max > 0) { burst(f.x, f.y, isBoss ? 80 : 18); shake = isBoss ? 0.7 : 0.15; f.max = 0; }
      const alive = (e: Ent) => e.hp > 0 && e.y < H() + 60 && e.y > -80 && e.x > -60 && e.x < W() + 60;
      const prune = (a: Ent[]) => { const k = a.filter(alive); a.length = 0; a.push(...k); };
      prune(shots); prune(ebul); prune(rocks); prune(foes);
      for (const s of sparks) { s.x += s.vx * dt; s.y += s.vy * dt; s.hp -= dt; } const ks = sparks.filter((s) => s.hp > 0); sparks.length = 0; sparks.push(...ks);
      // win checks
      let progress = 0;
      if (L.kind === "wave") { progress = (spawned - foes.length) / L.enemies; if (spawned >= L.enemies && foes.length === 0) finish(); }
      else if (isBoss) { const b = foes[0]; progress = b ? 1 - b.hp / L.hp : 1; if (!b) finish(); }
      else { progress = elapsed / (L.duration ?? 30); if (elapsed >= (L.duration ?? 30)) finish(); }

      // draw
      shake = Math.max(0, shake - dt);
      ctx.save(); ctx.fillStyle = `hsl(${L.hue} 60% 5%)`; ctx.fillRect(0, 0, W(), H());
      if (shake > 0) ctx.translate((Math.random() - 0.5) * 18 * shake, (Math.random() - 0.5) * 18 * shake);
      ctx.fillStyle = "rgba(255,255,255,.5)"; for (let i = 0; i < 60; i++) { const y = ((i * 97 + elapsed * (60 + (i % 5) * 50)) % H()); ctx.fillRect((i * 131) % W(), y, 1.5, 1.5); }
      ctx.shadowBlur = 16;
      for (const r of rocks) { ctx.shadowColor = ctx.strokeStyle = L.kind === "survive" ? `hsl(${L.hue} 100% 60%)` : "hsl(30 100% 60%)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.28); ctx.stroke(); }
      for (const f of foes) {
        const col2 = enraged ? "hsl(0 100% 60%)" : `hsl(${L.hue} 100% 65%)`; ctx.shadowColor = ctx.strokeStyle = col2; ctx.lineWidth = isBoss ? 4 : 2.5;
        ctx.beginPath(); ctx.moveTo(f.x - f.r, f.y - f.r * 0.4); ctx.lineTo(f.x, f.y + f.r); ctx.lineTo(f.x + f.r, f.y - f.r * 0.4); ctx.lineTo(f.x, f.y - f.r * 0.7); ctx.closePath(); ctx.stroke();
        if (!isBoss && f.max > 1) { ctx.fillStyle = col2; ctx.fillRect(f.x - 16, f.y - f.r - 10, 32 * (f.hp / f.max), 3); }
      }
      ctx.fillStyle = ctx.shadowColor = "hsl(190 100% 70%)"; for (const s of shots) ctx.fillRect(s.x - 1.5, s.y - 8, 3, 14);
      ctx.fillStyle = ctx.shadowColor = "hsl(330 100% 65%)"; for (const b of ebul) { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.28); ctx.fill(); }
      for (const s of sparks) { ctx.globalAlpha = Math.max(0, s.hp / s.max); ctx.fillStyle = "#fff"; ctx.fillRect(s.x, s.y, 2.5, 2.5); } ctx.globalAlpha = 1;
      if (p.inv <= 0 || Math.floor(elapsed * 12) % 2) { ctx.shadowColor = ctx.strokeStyle = "hsl(280 100% 75%)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(p.x + 16, p.y + 14); ctx.lineTo(p.x, p.y + 6); ctx.lineTo(p.x - 16, p.y + 14); ctx.closePath(); ctx.stroke(); }
      ctx.restore();
      hudCd -= dt; if (hudCd <= 0) { hudCd = 0.2; setHud({ time: elapsed, lock: Math.max(0, (L.weaponLockSec ?? 0) - elapsed), enraged, progress: Math.min(1, progress) }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, levelIdx]);

  const restart = () => { st.current = { hearts: START_HEARTS, bombs: START_BOMBS, armed: false, bombNow: false }; setHearts(START_HEARTS); setBombs(START_BOMBS); setArmed(false); setLevelIdx(0); setPhase("play"); };
  const L = LEVELS[levelIdx]!;

  return (
    <div className="fixed inset-0 z-[100] bg-background" dir="ltr">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full touch-none" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-3 p-3">
        <div className="flex gap-1" aria-label="hearts">{Array.from({ length: START_HEARTS }, (_, i) => <Heart key={i} className={`h-7 w-7 ${i < hearts ? "fill-primary text-primary drop-shadow-[0_0_8px_var(--primary)]" : "text-muted-foreground/40"}`} />)}</div>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate font-display text-sm font-bold">{c.level} {L.n}/20 · {L.name}</div>
          <div className="mx-auto mt-1 h-1.5 max-w-xs overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary" style={{ width: `${hud.progress * 100}%` }} /></div>
        </div>
        <button onClick={onClose} aria-label={c.close} className="pointer-events-auto rounded-full border border-border bg-background/60 p-2"><X className="h-5 w-5" /></button>
      </div>
      {phase === "play" && hud.lock > 0 && <div className="pointer-events-none absolute inset-x-0 top-16 text-center font-display text-lg font-bold text-primary">{c.charging} · {Math.ceil(hud.lock)}</div>}
      {phase === "play" && hud.enraged && <div className="pointer-events-none absolute inset-x-0 top-24 text-center font-display font-bold text-destructive">{c.enraged}</div>}
      {phase === "play" && (
        <button onClick={pressBomb} disabled={bombs === 0} className={`absolute bottom-6 end-6 flex items-center gap-2 rounded-full border px-4 py-3 font-bold backdrop-blur ${armed ? "animate-pulse border-destructive bg-destructive/30" : "border-primary bg-background/60"} disabled:opacity-40`}>
          <Bomb className="h-5 w-5" />{bombs}{armed && <span className="text-xs">{c.bombArm}</span>}
        </button>
      )}
      {phase !== "play" && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 p-6 backdrop-blur-sm">
          <div className="glass max-w-sm rounded-2xl p-6 text-center">
            <h2 className="font-display text-3xl font-bold text-primary">{phase === "intro" ? "Neon Cyber Strike" : phase === "over" ? c.over : phase === "win" ? c.win : c.clear}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{phase === "clear" ? `${c.level} ${LEVELS[levelIdx + 1]?.n}: ${LEVELS[levelIdx + 1]?.name}` : c.hint}</p>
            <button
              onClick={() => (phase === "clear" ? (setLevelIdx(levelIdx + 1), setPhase("play")) : phase === "intro" ? setPhase("play") : restart())}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-6 py-2.5 font-semibold text-primary-foreground neon"
            >
              {phase === "over" || phase === "win" ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {phase === "intro" ? c.start : phase === "clear" ? c.next : c.again}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
