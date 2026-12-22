// Every Arcade game as a self-contained, playable HTML5 file: the shared kit (runtime.ts) plus
// the engine its game uses, tuned by the game's own options and colours. The same file is what
// "Play" runs and what "Remix" copies into the builder.

import type { ArcadeGame } from "@/lib/arcade-catalog";
import { GAME_STRINGS, RUNTIME_JS } from "./runtime";
import { ENGINES_A } from "./engines-a";
import { ENGINES_B } from "./engines-b";
import { ENGINES_C } from "./engines-c";
import { ENGINES_D } from "./engines-d";

export const ENGINES: Record<string, string> = { ...ENGINES_A, ...ENGINES_B, ...ENGINES_C, ...ENGINES_D };

export type GameSetup = { engine: string; opts?: Record<string, unknown>; hint: string };

const MOVE = "⬅️ ➡️ ⬆️ ⬇️ / 👆";
const TAP = "␣ / 👆";
const VS = "P1: WASD / 👈   ·   P2: ⬅️➡️⬆️⬇️ / 👉";

/** Which engine runs each game, with its options and a language-free controls hint. */
export const GAME_SETUP: Record<string, GameSetup> = {
  "neon-cyber-strike": { engine: "shooter", opts: { bossAt: 400 }, hint: MOVE },
  "starship-invaders": { engine: "invaders", hint: "⬅️ ➡️ · ␣ / 👆" },
  "asteroid-orbit-dash": { engine: "orbit", hint: "⬆️ ⬇️ / 👆" },
  "black-hole-escape": { engine: "dodger", opts: { pull: true }, hint: MOVE },
  "quantum-fleet-3000": { engine: "shooter", opts: { bossAt: 600 }, hint: MOVE },
  "cyber-drift-2088": { engine: "racer", opts: { drift: true }, hint: "⬅️ ➡️ / 👆 · ␣ ⚡" },
  "highway-overdrive": { engine: "racer", opts: { lanes: 4 }, hint: "⬅️ ➡️ / 👈 👉" },
  "neon-moto-stunt": { engine: "runner", hint: TAP + " · ⟳" },
  "micro-cyber-kart": { engine: "racer", opts: { kart: true }, hint: "⬅️ ➡️ / 👆" },
  "warp-speed-runner": { engine: "tunnel", hint: "⬅️ ➡️ / 👈 👉" },
  "shadow-blade": { engine: "slasher", hint: "⬅️ ➡️ / 👈 👉 ⚔" },
  "neon-mech-brawler": { engine: "arena", opts: { mech: true }, hint: MOVE },
  "laser-archer": { engine: "archer", hint: "👆↘ ➶ · ⬆️⬇️⬅️➡️ ␣" },
  "cyber-zombie-siege": { engine: "arena", opts: { zombie: true }, hint: MOVE },
  "pixel-dungeon-slayer": { engine: "arena", opts: { dungeon: true }, hint: MOVE },
  "cyber-snake": { engine: "snake", hint: "⬅️ ➡️ ⬆️ ⬇️ / 👆↔" },
  "neon-flap": { engine: "flap", hint: TAP },
  "neon-breaker": { engine: "breaker", hint: "⬅️ ➡️ / 👆 · ␣" },
  "cyber-pong-360": { engine: "pong360", hint: "⬅️ ➡️ / 👆⟳" },
  "cyber-pac-maze": { engine: "maze", hint: "⬅️ ➡️ ⬆️ ⬇️ / 👆↔" },
  "grid-2048": { engine: "g2048", hint: "⬅️ ➡️ ⬆️ ⬇️ / 👆↔" },
  "laser-line-circuit": { engine: "circuit", hint: "👆 ⟳" },
  "quantum-box-physics": { engine: "sokoban", hint: "⬅️ ➡️ ⬆️ ⬇️ / 👆 · Z ↶" },
  "neon-color-match": { engine: "match3", hint: "👆 ⇄" },
  "memory-matrix": { engine: "memory", hint: "👁 → 👆 · 1-9" },
  "gravity-shift": { engine: "flap", opts: { flip: true }, hint: TAP + " ⇅" },
  "helix-neon-drop": { engine: "helix", hint: "⬅️ ➡️ / 👆↔" },
  "jump-jump-cyber": { engine: "jumper", hint: "⬅️ ➡️ / 👆" },
  "orbit-tap-reflex": { engine: "timing", hint: TAP },
  "dodge-the-storm": { engine: "dodger", opts: { sides: true }, hint: MOVE },
  "void-defense": { engine: "defense", hint: "👆 🗼" },
  "ant-cyber-colony": { engine: "colony", hint: "W 🐜 · S ⚔ / 👇" },
  "tiny-castle-siege": { engine: "catapult", hint: "👆↘ ➶ · ␣ 🛡" },
  "neon-tactics-grid": { engine: "tactics", hint: "👆 → 👆" },
  "planetary-shield": { engine: "shield", hint: "⬅️ ➡️ / 👆⟳" },
  "neon-duel": { engine: "duel", hint: "P1: A / 👈   ·   P2: L / 👉" },
  "cyber-pong": { engine: "pong2", hint: "P1: W S / 👈   ·   P2: ⬆️ ⬇️ / 👉" },
  "laser-soccer": { engine: "hockey", hint: VS },
  "space-tank-battle": { engine: "tanks", hint: "P1: WASD F   ·   P2: ⬅️➡️⬆️⬇️ Enter" },
  "finger-tug-of-war": { engine: "tug", hint: "P1: A / 👈👈   ·   P2: L / 👉👉" },
  "neon-beat-pulse": { engine: "beat", opts: { bpm: 118 }, hint: "D F J K / 👆" },
  "cyber-dj-mixer": { engine: "pads", hint: "👆 ▦ · ⬆️⬇️ BPM" },
  "piano-neon-glow": { engine: "piano", hint: "A S D F G H J K / 👆" },
  "sound-wave-surfer": { engine: "surf", hint: TAP },
  "beat-blaster": { engine: "beatshoot", hint: "👆 🎯" },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
/** JSON that is safe inside a <script>. */
const js = (v: unknown) => JSON.stringify(v).replace(/</g, "\\u003c");

/** The complete game as one HTML file, with its UI words in the given language. */
export function arcadeGameHtml(game: Pick<ArcadeGame, "id" | "name" | "hue">, lang = "en"): string {
  const setup = GAME_SETUP[game.id];
  if (!setup) throw new Error(`No engine for ${game.id}`);
  const engine = ENGINES[setup.engine];
  if (!engine) throw new Error(`Unknown engine ${setup.engine}`);
  const T = GAME_STRINGS[lang] ?? GAME_STRINGS.en;
  const cfg = { id: game.id, name: game.name, hue: game.hue, opts: setup.opts ?? {}, hint: setup.hint };
  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<title>${esc(game.name)}</title>
<style>html,body{margin:0;height:100%;overflow:hidden;background:#07040f;touch-action:none;user-select:none;-webkit-user-select:none}canvas{display:block;width:100vw;height:100vh}</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
// ${game.name} – made with Cravio. Game options: change hue, speeds and rules below.
window.__CFG = ${js(cfg)};
window.__T = ${js(T)};
</script>
<script>${RUNTIME_JS}</script>
<script>
// The game itself (engine "${setup.engine}"): init sets up a round, update runs every frame, draw paints it.
var GAME = ${engine};
K.boot(GAME);
</script>
</body>
</html>`;
}
