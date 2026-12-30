// In-game style cover art for Arcade cards, drawn as SVG from code (no image files, no network).
// Each catalog game has its own scene; community creations get a scene picked from their name.
// A creator's uploaded cover or a captured screenshot always wins over this art.

export type ArtInput = { id: string; name: string; hue: number };

/** Which scene each catalog game is drawn with. */
export const ART_SCENES: Record<string, Scene> = {
  "neon-cyber-strike": "flagship",
  "starship-invaders": "invaders",
  "asteroid-orbit-dash": "asteroids",
  "black-hole-escape": "blackhole",
  "quantum-fleet-3000": "fleet",
  "cyber-drift-2088": "road",
  "highway-overdrive": "highway",
  "neon-moto-stunt": "moto",
  "micro-cyber-kart": "kart",
  "warp-speed-runner": "warp",
  "shadow-blade": "ninja",
  "neon-mech-brawler": "mech",
  "laser-archer": "archer",
  "cyber-zombie-siege": "zombies",
  "pixel-dungeon-slayer": "dungeon",
  "cyber-snake": "snake",
  "neon-flap": "flap",
  "neon-breaker": "breaker",
  "cyber-pong-360": "pong360",
  "cyber-pac-maze": "maze",
  "grid-2048": "grid2048",
  "laser-line-circuit": "circuit",
  "quantum-box-physics": "boxes",
  "neon-color-match": "match3",
  "memory-matrix": "memory",
  "gravity-shift": "gravity",
  "helix-neon-drop": "helix",
  "jump-jump-cyber": "jumper",
  "orbit-tap-reflex": "orbit",
  "dodge-the-storm": "storm",
  "void-defense": "defense",
  "ant-cyber-colony": "ants",
  "tiny-castle-siege": "castle",
  "neon-tactics-grid": "tactics",
  "planetary-shield": "shield",
  "neon-duel": "duel",
  "cyber-pong": "pong",
  "laser-soccer": "soccer",
  "space-tank-battle": "tanks",
  "finger-tug-of-war": "tug",
  "neon-beat-pulse": "beat",
  "cyber-dj-mixer": "dj",
  "piano-neon-glow": "piano",
  "sound-wave-surfer": "wave",
  "beat-blaster": "blaster",
};

export type Scene =
  | "flagship" | "invaders" | "asteroids" | "blackhole" | "fleet"
  | "road" | "highway" | "moto" | "kart" | "warp"
  | "ninja" | "mech" | "archer" | "zombies" | "dungeon"
  | "snake" | "flap" | "breaker" | "pong360" | "maze"
  | "grid2048" | "circuit" | "boxes" | "match3" | "memory"
  | "gravity" | "helix" | "jumper" | "orbit" | "storm"
  | "defense" | "ants" | "castle" | "tactics" | "shield"
  | "duel" | "pong" | "soccer" | "tanks" | "tug"
  | "beat" | "dj" | "piano" | "wave" | "blaster";

/** Words in a community creation's name that pick its scene (any of the app's languages). */
const KEYWORDS: [RegExp, Scene][] = [
  [/snake|נחש|ثعبان|змей|serpiente/i, "snake"],
  [/race|racing|drift|car|kart|מרוץ|מכונית|سباق|гонк|carrera/i, "road"],
  [/space|star|galax|alien|invader|חלל|כוכב|فضاء|космос|espacio/i, "invaders"],
  [/ninja|sword|blade|נינג|חרב|نينجا|ниндз|espada/i, "ninja"],
  [/zombie|זומבי|زومبي|зомби/i, "zombies"],
  [/dungeon|rpg|knight|מבוך|אביר|زنزانة|подземел|mazmorra/i, "dungeon"],
  [/maze|pac|מבוך|متاهة|лабиринт|laberinto/i, "maze"],
  [/2048|number|מספר/i, "grid2048"],
  [/brick|break|block|לבנ|طوب|кирпич|ladrillo/i, "breaker"],
  [/pong|tennis|טניס|تنس|теннис|tenis/i, "pong"],
  [/bird|flap|fly|ציפור|طائر|птиц|pájaro/i, "flap"],
  [/soccer|football|goal|כדורגל|كرة|футбол|fútbol/i, "soccer"],
  [/tank|טנק|دبابة|танк|tanque/i, "tanks"],
  [/castle|tower|defen|טירה|מגדל|قلعة|замок|castillo|torre/i, "defense"],
  [/memory|card|זיכרון|קלף|ذاكرة|памят|memoria/i, "memory"],
  [/match|gem|candy|jewel|יהלום|جواهر|самоцвет|gema/i, "match3"],
  [/jump|platform|קפיצ|قفز|прыж|salto/i, "jumper"],
  [/music|beat|rhythm|dance|מוזיק|קצב|موسيق|музык|música|ritmo/i, "beat"],
  [/piano|פסנתר|بيانو|пианино/i, "piano"],
  [/dj|mix|דיג'יי/i, "dj"],
  [/wave|surf|גל|موج|волн|ola/i, "wave"],
  [/storm|rain|lightning|סער|גשם|عاصفة|шторм|tormenta/i, "storm"],
  [/orbit|planet|מסלול|כוכב לכת|كوكب|планет|planeta/i, "orbit"],
  [/robot|mech|רובוט|روبوت|робот/i, "mech"],
  [/bow|arrow|archer|קשת|חץ|سهم|лук|arco/i, "archer"],
  [/puzzle|פאזל|לגו|لغز|голово|rompecabezas/i, "circuit"],
  [/duel|fight|battle|קרב|דו-קרב|قتال|бой|duelo|lucha/i, "duel"],
];

const ALL_SCENES = Array.from(new Set(Object.values(ART_SCENES))).filter((s) => s !== "flagship");

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** A small seeded random generator, so a game always gets the same picture. */
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The scene a game is drawn with: its own for catalog games, else from its name, else from its id. */
export function sceneFor(game: ArtInput): Scene {
  const own = ART_SCENES[game.id];
  if (own) return own;
  for (const [re, scene] of KEYWORDS) if (re.test(game.name)) return scene;
  return ALL_SCENES[hash(game.id) % ALL_SCENES.length]!;
}

const W = 320;
const H = 200;
const r1 = (n: number) => Math.round(n * 10) / 10;

type Kit = {
  a: string; // main neon
  b: string; // second neon
  c: string; // third accent
  dim: string;
  rnd: () => number;
  stars: (n: number, maxY?: number) => string;
};

const glow = (body: string) => `<g filter="url(#g)">${body}</g>`;

const SCENES: Record<Scene, (k: Kit) => string> = {
  flagship: (k) => {
    const towers = Array.from({ length: 14 }, (_, i) => {
      const w = 16 + k.rnd() * 14, h = 40 + k.rnd() * 70, x = i * 24 - 6;
      const lights = Array.from({ length: 5 }, () => `<rect x="${r1(x + 3 + k.rnd() * (w - 6))}" y="${r1(H - h + 6 + k.rnd() * (h - 12))}" width="2" height="3" fill="${k.rnd() > 0.5 ? k.a : k.b}" opacity=".8"/>`).join("");
      return `<rect x="${r1(x)}" y="${r1(H - h)}" width="${r1(w)}" height="${r1(h)}" fill="#0a0614" stroke="${k.dim}" stroke-width=".6"/>${lights}`;
    }).join("");
    return `${k.stars(40, 110)}<circle cx="236" cy="62" r="34" fill="url(#sun)"/>${towers}
      ${glow(`<path d="M150 150 l14 -26 l14 26 l-14 -7z" fill="${k.b}"/><path d="M164 122 V40" stroke="${k.b}" stroke-width="3"/><path d="M144 154 V100 M184 154 V100" stroke="${k.a}" stroke-width="2" opacity=".8"/>
      <path d="M120 40 h88 l-12 22 h-64z" fill="#1a0b2e" stroke="${k.a}" stroke-width="2.5"/><circle cx="164" cy="50" r="7" fill="${k.c}"/>
      <path d="M128 62 l-14 22 M200 62 l14 22" stroke="${k.a}" stroke-width="2"/><circle cx="114" cy="86" r="3" fill="${k.c}"/><circle cx="214" cy="86" r="3" fill="${k.c}"/>`)}`;
  },
  invaders: (k) => {
    const alien = (x: number, y: number, col: string) => `<path d="M${x} ${y}h4v4h-4zm20 0h4v4h-4zm-16 4h12v4h-12zm-4 4h20v4h-20zm-4 4h28v4h-28zm4 4h4v4h-4zm16 0h4v4h-4z" fill="${col}"/>`;
    let s = "";
    for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) s += alien(44 + i * 40, 24 + row * 26, row === 1 ? k.b : k.a);
    return `${k.stars(50)}${glow(s + `<path d="M150 178 l10 -18 l10 18z" fill="${k.c}"/><rect x="158" y="110" width="4" height="40" rx="2" fill="${k.c}"/><rect x="96" y="104" width="3" height="16" fill="${k.b}"/>`)}
      <path d="M40 186 h40 v-10 h-40z M140 186 h40 v-10 h-40z M240 186 h40 v-10 h-40z" fill="${k.dim}"/>`;
  },
  asteroids: (k) => {
    const rock = (x: number, y: number, r: number) => {
      const pts = Array.from({ length: 8 }, (_, i) => {
        const ang = (i / 8) * Math.PI * 2, rr = r * (0.7 + k.rnd() * 0.4);
        return `${r1(x + Math.cos(ang) * rr)},${r1(y + Math.sin(ang) * rr)}`;
      }).join(" ");
      return `<polygon points="${pts}" fill="#1b1230" stroke="${k.b}" stroke-width="1.6"/>`;
    };
    return `${k.stars(60)}<ellipse cx="160" cy="110" rx="130" ry="44" fill="none" stroke="${k.dim}" stroke-dasharray="4 6"/>
      ${glow(rock(60, 60, 20) + rock(250, 140, 26) + rock(210, 40, 12) + rock(90, 160, 14) + `<path d="M160 100 l18 8 l-18 8 l5 -8z" fill="${k.a}"/><path d="M146 108 h-26" stroke="${k.c}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`)}`;
  },
  blackhole: (k) => {
    const rings = Array.from({ length: 6 }, (_, i) => `<ellipse cx="160" cy="100" rx="${30 + i * 18}" ry="${10 + i * 6}" fill="none" stroke="${i % 2 ? k.a : k.b}" stroke-width="${2.4 - i * 0.3}" opacity="${0.9 - i * 0.12}" transform="rotate(-14 160 100)"/>`).join("");
    return `${k.stars(70)}${glow(rings)}<circle cx="160" cy="100" r="24" fill="#000"/><circle cx="160" cy="100" r="26" fill="none" stroke="${k.c}" stroke-width="2"/>
      ${glow(`<path d="M262 40 l16 8 l-16 8 l4 -8z" fill="${k.c}" transform="rotate(-25 270 48)"/><path d="M256 56 q-30 20 -50 24" stroke="${k.c}" stroke-dasharray="3 4" fill="none"/>`)}`;
  },
  fleet: (k) => {
    const ship = (x: number, y: number, s: number, col: string) => `<path d="M${x} ${y} l${18 * s} ${6 * s} l${-18 * s} ${6 * s} l${4 * s} ${-6 * s}z" fill="${col}"/><path d="M${x} ${y + 6 * s} h${-14 * s}" stroke="${k.c}" stroke-width="${2 * s}" opacity=".7"/>`;
    let s = "";
    for (let i = 0; i < 7; i++) s += ship(40 + (i % 3) * 30 + k.rnd() * 20, 30 + i * 22, 0.8 + k.rnd() * 0.6, i % 2 ? k.a : k.b);
    return `${k.stars(70)}<circle cx="270" cy="100" r="46" fill="#160b28" stroke="${k.b}" stroke-width="2"/><path d="M226 100 h88" stroke="${k.dim}"/>${glow(s + `<path d="M120 90 L224 96" stroke="${k.a}" stroke-width="2"/><path d="M140 140 L230 110" stroke="${k.b}" stroke-width="2"/>`)}`;
  },
  road: (k) => roadScene(k, true),
  highway: (k) => roadScene(k, false),
  kart: (k) => {
    const track = `<path d="M30 160 C30 60 120 40 160 90 S290 140 290 60" fill="none" stroke="#1d1433" stroke-width="34" stroke-linecap="round"/><path d="M30 160 C30 60 120 40 160 90 S290 140 290 60" fill="none" stroke="${k.dim}" stroke-width="34" stroke-dasharray="2 14" stroke-linecap="butt" opacity=".6"/>`;
    const kart = (x: number, y: number, col: string) => `<rect x="${x}" y="${y}" width="22" height="12" rx="4" fill="${col}"/><circle cx="${x + 5}" cy="${y + 13}" r="3.5" fill="#111" stroke="${k.c}"/><circle cx="${x + 17}" cy="${y + 13}" r="3.5" fill="#111" stroke="${k.c}"/>`;
    return `${track}<path d="M30 160 C30 60 120 40 160 90 S290 140 290 60" fill="none" stroke="${k.a}" stroke-width="1.5" stroke-dasharray="6 6"/>${glow(kart(70, 60, k.a) + kart(150, 80, k.b) + kart(226, 98, k.c))}<rect x="266" y="44" width="40" height="8" fill="url(#check)"/>`;
  },
  warp: (k) => {
    const lines = Array.from({ length: 34 }, () => {
      const ang = k.rnd() * Math.PI * 2, r0 = 10 + k.rnd() * 30, r = r0 + 40 + k.rnd() * 120;
      return `<line x1="${r1(160 + Math.cos(ang) * r0)}" y1="${r1(100 + Math.sin(ang) * r0)}" x2="${r1(160 + Math.cos(ang) * r)}" y2="${r1(100 + Math.sin(ang) * r)}" stroke="${k.rnd() > 0.5 ? k.a : k.b}" stroke-width="${r1(0.6 + k.rnd() * 1.6)}" stroke-linecap="round" opacity=".8"/>`;
    }).join("");
    return `${glow(lines)}<circle cx="160" cy="100" r="14" fill="#fff" opacity=".9"/>${glow(`<path d="M150 150 h20 l6 14 h-32z" fill="${k.c}"/><rect x="154" y="134" width="12" height="16" rx="4" fill="${k.c}"/>`)}`;
  },
  moto: (k) => `${k.stars(30, 80)}<path d="M0 170 H120 L210 120 V170 H320" fill="#130b24" stroke="${k.b}" stroke-width="2"/>
    ${glow(`<g transform="rotate(-22 228 92)"><circle cx="210" cy="100" r="11" fill="none" stroke="${k.a}" stroke-width="3"/><circle cx="246" cy="100" r="11" fill="none" stroke="${k.a}" stroke-width="3"/><path d="M210 100 l14 -14 h14 l8 14 M224 86 l-4 -10 h8" stroke="${k.c}" stroke-width="3" fill="none" stroke-linejoin="round"/><circle cx="228" cy="68" r="5" fill="${k.c}"/></g>`)}
    <path d="M150 140 q30 -50 70 -60" fill="none" stroke="${k.a}" stroke-dasharray="3 5" opacity=".6"/>`,
  ninja: (k) => `<circle cx="232" cy="64" r="38" fill="${k.b}" opacity=".85"/><circle cx="232" cy="64" r="38" fill="url(#sun)" opacity=".6"/>
    <path d="M0 150 L40 140 L60 150 V200 H0z M90 160 h80 v40 h-80z M200 146 l30 -10 l40 10 v54 h-70z M280 160 h40 v40 h-40z" fill="#07040f"/>
    ${glow(`<path d="M48 132 L292 54" stroke="${k.c}" stroke-width="2.5" stroke-linecap="round"/><path d="M60 128 L280 58" stroke="#fff" stroke-width="1" opacity=".8"/>`)}
    <g fill="#07040f"><circle cx="150" cy="96" r="9"/><path d="M142 104 l-14 26 l10 2 l8 -12 l6 30 h10 l-2 -34 l14 8 l4 -8 l-18 -14z"/></g>
    <path d="M140 96 h-22 l4 -3" stroke="${k.a}" stroke-width="2.5" fill="none"/>`,
  mech: (k) => `${k.stars(20, 70)}<rect x="0" y="168" width="320" height="32" fill="#120a22"/><path d="M0 168 H320" stroke="${k.b}"/>
    ${glow(`<g fill="#1c1236" stroke="${k.a}" stroke-width="2"><rect x="128" y="44" width="64" height="40" rx="6"/><rect x="118" y="86" width="84" height="46" rx="8"/><rect x="128" y="132" width="22" height="36"/><rect x="170" y="132" width="22" height="36"/><rect x="84" y="90" width="30" height="18" rx="6"/><rect x="206" y="80" width="46" height="20" rx="6"/></g>
    <rect x="142" y="58" width="36" height="8" rx="3" fill="${k.c}"/><path d="M254 90 h40" stroke="${k.c}" stroke-width="4" stroke-linecap="round"/><circle cx="300" cy="90" r="9" fill="none" stroke="${k.c}" stroke-width="2"/>`)}`,
  archer: (k) => {
    const target = (x: number, y: number) => [16, 11, 6].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 ? "#120a22" : "none"}" stroke="${i === 2 ? k.c : k.b}" stroke-width="2"/>`).join("");
    return `${k.stars(30)}${glow(`<path d="M60 50 q40 50 0 100" fill="none" stroke="${k.a}" stroke-width="3"/><path d="M60 50 L60 150" stroke="${k.c}" stroke-width="1"/>
      <path d="M58 100 H250" stroke="${k.a}" stroke-width="2.5"/><path d="M250 100 l-10 -5 v10z" fill="${k.a}"/>` + target(270, 100) + target(230, 46) + target(210, 160))}`;
  },
  zombies: (k) => {
    const z = (x: number, s: number) => `<g fill="#0a0613" transform="translate(${x} ${170 - 60 * s}) scale(${s})"><circle cx="10" cy="8" r="8"/><path d="M2 16 h16 l2 26 h-6 l-2 18 h-4 l-2 -18 h-6z"/><path d="M18 20 l22 4 v4 l-22 -2z M2 22 l20 6 v4 l-20 -4z"/></g><circle cx="${x + 13 * s}" cy="${170 - 60 * s + 7 * s}" r="${1.6 * s}" fill="${k.c}"/>`;
    return `<rect width="320" height="200" fill="url(#fog)"/><circle cx="70" cy="50" r="22" fill="${k.b}" opacity=".7"/>
      ${z(150, 1)}${z(200, 1.3)}${z(250, 0.9)}${z(110, 0.8)}
      <path d="M0 170 H320 V200 H0z" fill="#0a0613"/>${glow(`<path d="M20 170 v-44 h10 v44 M48 170 v-44 h10 v44 M14 136 h52 M14 156 h52" stroke="${k.a}" stroke-width="3" fill="none"/>`)}`;
  },
  dungeon: (k) => {
    let tiles = "";
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) {
      const wall = y === 0 || y === 9 || x === 0 || x === 15 || (x === 6 && y > 2 && y < 7);
      tiles += `<rect x="${x * 20}" y="${y * 20}" width="19" height="19" fill="${wall ? "#211538" : "#110a1f"}"${wall ? ` stroke="${k.dim}"` : ""}/>`;
    }
    return `${tiles}${glow(`<rect x="60" y="100" width="16" height="20" fill="${k.a}"/><rect x="64" y="92" width="8" height="8" fill="#ffd9b0"/><path d="M78 96 l10 -10" stroke="${k.c}" stroke-width="3"/>
      <path d="M210 130 q10 -20 20 0z" fill="${k.b}"/><circle cx="216" cy="124" r="1.5" fill="#fff"/><circle cx="224" cy="124" r="1.5" fill="#fff"/>
      <rect x="250" y="40" width="24" height="16" fill="#b7791f" stroke="${k.c}" stroke-width="2"/><rect x="258" y="46" width="8" height="4" fill="${k.c}"/>`)}
      <circle cx="140" cy="50" r="30" fill="${k.c}" opacity=".08"/>`;
  },
  snake: (k) => {
    const grid = gridLines(20, k.dim);
    const path = [[3, 7], [4, 7], [5, 7], [6, 7], [7, 7], [7, 6], [7, 5], [8, 5], [9, 5], [10, 5], [11, 5], [11, 4]];
    const body = path.map(([x, y], i) => `<rect x="${x! * 20 + 1}" y="${y! * 20 + 1}" width="18" height="18" rx="5" fill="${k.a}" opacity="${0.45 + (i / path.length) * 0.55}"/>`).join("");
    return `${grid}${glow(body + `<rect x="221" y="61" width="18" height="18" rx="6" fill="${k.c}"/><circle cx="226" cy="68" r="2" fill="#000"/><circle cx="234" cy="68" r="2" fill="#000"/><circle cx="270" cy="70" r="7" fill="${k.b}"/>`)}`;
  },
  flap: (k) => {
    const pipe = (x: number, gap: number) => `<rect x="${x}" y="0" width="34" height="${gap - 34}" fill="#0f2a1e" stroke="${k.a}" stroke-width="2"/><rect x="${x - 4}" y="${gap - 46}" width="42" height="12" fill="#0f2a1e" stroke="${k.a}" stroke-width="2"/><rect x="${x}" y="${gap + 34}" width="34" height="${200 - gap - 34}" fill="#0f2a1e" stroke="${k.a}" stroke-width="2"/><rect x="${x - 4}" y="${gap + 34}" width="42" height="12" fill="#0f2a1e" stroke="${k.a}" stroke-width="2"/>`;
    return `${k.stars(30)}${glow(pipe(150, 110) + pipe(250, 80) + `<ellipse cx="80" cy="96" rx="15" ry="12" fill="${k.c}"/><path d="M72 96 q-10 -12 -18 -2 q8 8 18 2z" fill="${k.b}"/><circle cx="86" cy="92" r="3" fill="#fff"/><path d="M94 96 l8 2 l-8 3z" fill="#ff8a00"/>`)}
      <path d="M20 112 q30 -30 50 -16" fill="none" stroke="${k.c}" stroke-dasharray="3 5" opacity=".6"/>`;
  },
  breaker: (k) => {
    const cols = [k.a, k.b, k.c, k.a, k.b];
    let bricks = "";
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) if (k.rnd() > 0.12) bricks += `<rect x="${12 + x * 33}" y="${16 + y * 14}" width="30" height="11" rx="2" fill="${cols[y]}" opacity=".9"/>`;
    return `${glow(bricks + `<rect x="128" y="178" width="64" height="8" rx="4" fill="${k.c}"/><circle cx="186" cy="132" r="5" fill="#fff"/>`)}<path d="M160 178 L186 132 L230 96" stroke="#fff" stroke-dasharray="2 5" opacity=".5"/>`;
  },
  pong360: (k) => `${glow(`<circle cx="160" cy="100" r="80" fill="none" stroke="${k.dim}" stroke-width="2"/><path d="M${r1(160 + 80 * Math.cos(-0.5))} ${r1(100 + 80 * Math.sin(-0.5))} A80 80 0 0 1 ${r1(160 + 80 * Math.cos(0.1))} ${r1(100 + 80 * Math.sin(0.1))}" stroke="${k.a}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M${r1(160 + 80 * Math.cos(2.6))} ${r1(100 + 80 * Math.sin(2.6))} A80 80 0 0 1 ${r1(160 + 80 * Math.cos(3.2))} ${r1(100 + 80 * Math.sin(3.2))}" stroke="${k.b}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="160" cy="100" r="6" fill="${k.c}"/><circle cx="196" cy="78" r="5" fill="#fff"/>`)}
    <path d="M160 100 L196 78" stroke="#fff" stroke-dasharray="2 4" opacity=".5"/>`,
  pong: (k) => `<path d="M160 0 V200" stroke="${k.dim}" stroke-width="3" stroke-dasharray="8 8"/>${glow(`<rect x="22" y="60" width="8" height="46" rx="3" fill="${k.a}"/><rect x="290" y="96" width="8" height="46" rx="3" fill="${k.b}"/><rect x="206" y="70" width="10" height="10" fill="#fff"/>`)}
    <path d="M30 84 L206 74" stroke="#fff" stroke-dasharray="2 6" opacity=".4"/><text x="120" y="40" font-family="monospace" font-size="26" fill="${k.a}" opacity=".7">3</text><text x="186" y="40" font-family="monospace" font-size="26" fill="${k.b}" opacity=".7">2</text>`,
  maze: (k) => {
    const walls = "M10 10 H310 V190 H10Z M50 40 H130 M170 40 H270 M50 40 V80 M270 40 V80 M90 80 H230 M10 120 H70 M110 120 V160 M110 120 H210 M210 120 V160 M250 120 H310 M50 160 H90 M150 160 H170 M230 160 H270";
    const dots = Array.from({ length: 18 }, (_, i) => `<circle cx="${30 + (i % 9) * 32}" cy="${i < 9 ? 60 : 140}" r="2.5" fill="${k.c}"/>`).join("");
    return `${glow(`<path d="${walls}" stroke="${k.b}" stroke-width="5" fill="none" stroke-linecap="round"/>`)}${dots}
      ${glow(`<path d="M150 100 L170 89 A22 22 0 1 0 170 111 Z" fill="#facc15"/><path d="M226 112 v-14 a12 12 0 0 1 24 0 v14 l-4 -4 l-4 4 l-4 -4 l-4 4 l-4 -4z" fill="${k.a}"/>`)}`;
  },
  grid2048: (k) => {
    const vals = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048];
    let s = `<rect x="80" y="10" width="180" height="180" rx="12" fill="#150d27" stroke="${k.dim}"/>`;
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const v = k.rnd() > 0.3 ? vals[Math.floor(k.rnd() * (y === 0 && x === 0 ? 11 : 8))] : 0;
      const tx = 88 + x * 43, ty = 18 + y * 43;
      s += `<rect x="${tx}" y="${ty}" width="38" height="38" rx="6" fill="${v ? (v >= 128 ? k.a : v >= 16 ? k.b : "#2c2148") : "#1d1435"}"/>`;
      if (v) s += `<text x="${tx + 19}" y="${ty + 24}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="${v > 999 ? 11 : v > 99 ? 13 : 15}" fill="#fff">${v}</text>`;
    }
    return glow(s);
  },
  circuit: (k) => {
    const nodes = [[40, 40], [120, 30], [200, 60], [280, 40], [60, 120], [150, 110], [250, 130], [100, 170], [220, 180]] as const;
    const links = [[0, 1], [1, 2], [2, 3], [0, 4], [4, 5], [5, 2], [5, 6], [6, 3], [4, 7], [7, 8], [8, 6]];
    const lit = new Set([0, 1, 5, 6]);
    const ls = links.map(([a, b], i) => {
      const p = nodes[a!]!, q = nodes[b!]!;
      return `<path d="M${p[0]} ${p[1]} H${q[0]} V${q[1]}" stroke="${lit.has(i) ? k.a : k.dim}" stroke-width="${lit.has(i) ? 3 : 2}" fill="none"/>`;
    }).join("");
    return glow(ls + nodes.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="7" fill="#150d27" stroke="${i < 3 || i === 5 ? k.c : k.b}" stroke-width="2.5"/>`).join(""));
  },
  boxes: (k) => {
    const box = (x: number, y: number, s: number, rot: number, col: string) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="3" fill="#1a1030" stroke="${col}" stroke-width="2.5" transform="rotate(${rot} ${x + s / 2} ${y + s / 2})"/>`;
    return `<path d="M0 180 H320" stroke="${k.b}" stroke-width="3"/>${glow(box(80, 140, 40, 0, k.a) + box(124, 140, 40, 0, k.b) + box(98, 100, 40, 0, k.c) + box(110, 52, 34, 12, k.a) + box(210, 120, 60, -8, k.b) + box(230, 40, 26, 30, k.c))}
      <path d="M243 70 v40" stroke="${k.c}" stroke-dasharray="3 4"/>`;
  },
  match3: (k) => {
    const shapes = [k.a, k.b, k.c, "#facc15", "#34d399"];
    let s = "";
    for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
      const col = shapes[Math.floor(k.rnd() * shapes.length)]!, cx = 48 + x * 32, cy = 28 + y * 36;
      s += (x + y) % 2 ? `<path d="M${cx} ${cy - 12} l12 12 l-12 12 l-12 -12z" fill="${col}"/>` : `<circle cx="${cx}" cy="${cy}" r="11" fill="${col}"/>`;
    }
    return glow(s) + `<rect x="98" y="60" width="100" height="32" rx="8" fill="none" stroke="#fff" stroke-width="2.5"/>`;
  },
  memory: (k) => {
    let s = "";
    for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) {
      const up = (x === 1 && y === 0) || (x === 3 && y === 2), cx = 30 + x * 56, cy = 14 + y * 60;
      s += `<rect x="${cx}" y="${cy}" width="46" height="52" rx="7" fill="${up ? "#fff" : "#1a1030"}" stroke="${up ? k.c : k.dim}" stroke-width="2"/>`;
      s += up ? `<text x="${cx + 23}" y="${cy + 34}" text-anchor="middle" font-size="22">⚡</text>` : `<path d="M${cx + 16} ${cy + 26} l7 -8 l7 8 l-7 8z" fill="${k.a}" opacity=".6"/>`;
    }
    return glow(s);
  },
  gravity: (k) => `<rect x="0" y="0" width="320" height="22" fill="#1a1030"/><rect x="0" y="178" width="320" height="22" fill="#1a1030"/>
    ${glow(`<path d="M0 22 H320 M0 178 H320" stroke="${k.a}" stroke-width="3"/><rect x="120" y="22" width="40" height="18" fill="${k.b}"/><rect x="220" y="160" width="40" height="18" fill="${k.b}"/>
    <rect x="82" y="140" width="16" height="22" rx="4" fill="${k.c}"/><path d="M90 128 v-50 m-8 10 l8 -10 l8 10" stroke="${k.c}" stroke-width="3" fill="none"/>`)}
    <path d="M30 150 q50 -10 60 0" stroke="${k.c}" stroke-dasharray="3 4" fill="none" opacity=".6"/>`,
  helix: (k) => {
    let s = `<rect x="150" y="0" width="20" height="200" fill="#1a1030" stroke="${k.dim}"/>`;
    for (let i = 0; i < 5; i++) {
      const y = 20 + i * 40, gap = (i * 70) % 360;
      s += `<ellipse cx="160" cy="${y}" rx="${70 - i * 2}" ry="12" fill="${i % 2 ? k.a : k.b}" opacity=".85"/><path d="M${160 + Math.round(Math.cos(gap) * 50)} ${y - 6} l12 6 l-12 6z" fill="#0b0716"/>`;
    }
    return glow(s + `<circle cx="196" cy="86" r="8" fill="${k.c}"/>`);
  },
  jumper: (k) => {
    const plats = [[30, 170], [110, 140], [190, 110], [250, 76], [170, 46]].map(([x, y]) => `<rect x="${x}" y="${y}" width="56" height="10" rx="5" fill="${k.b}"/>`).join("");
    return `${k.stars(30)}${glow(plats + `<rect x="200" y="84" width="16" height="22" rx="5" fill="${k.c}"/><circle cx="208" cy="80" r="7" fill="${k.c}"/>`)}<path d="M140 136 q40 -60 66 -52" fill="none" stroke="${k.c}" stroke-dasharray="3 5" opacity=".6"/>`;
  },
  orbit: (k) => {
    const rings = [36, 62, 88].map((r, i) => `<circle cx="160" cy="100" r="${r}" fill="none" stroke="${i === 1 ? k.a : k.dim}" stroke-width="${i === 1 ? 3 : 1.5}"/>`).join("");
    const dots = [[0.4, 36, k.b], [2.2, 62, k.c], [4, 88, k.b], [5.1, 62, k.a]].map(([ang, r, c]) => `<circle cx="${r1(160 + Math.cos(ang as number) * (r as number))}" cy="${r1(100 + Math.sin(ang as number) * (r as number))}" r="7" fill="${c}"/>`).join("");
    return `${k.stars(40)}${glow(rings + dots + `<circle cx="160" cy="100" r="14" fill="${k.a}"/>`)}`;
  },
  storm: (k) => {
    const drops = Array.from({ length: 40 }, () => { const x = k.rnd() * 320, y = k.rnd() * 200; return `<path d="M${r1(x)} ${r1(y)} l-4 12" stroke="${k.b}" stroke-width="1.5" opacity=".6"/>`; }).join("");
    return `<rect width="320" height="200" fill="url(#fog)"/>${drops}${glow(`<path d="M120 0 l-20 60 h18 l-22 60 l46 -76 h-20 l18 -44z" fill="${k.c}"/><path d="M250 0 l-12 40 h12 l-14 40 l30 -50 h-14 l10 -30z" fill="${k.a}"/><rect x="190" y="160" width="20" height="24" rx="6" fill="${k.a}"/>`)}
      <path d="M0 184 H320" stroke="${k.dim}" stroke-width="2"/>`;
  },
  defense: (k) => {
    const path = `<path d="M0 60 H110 V150 H220 V50 H320" fill="none" stroke="#1d1433" stroke-width="26"/><path d="M0 60 H110 V150 H220 V50 H320" fill="none" stroke="${k.dim}" stroke-width="2" stroke-dasharray="6 6"/>`;
    const tower = (x: number, y: number, c: string) => `<rect x="${x - 10}" y="${y - 10}" width="20" height="20" rx="4" fill="#1a1030" stroke="${c}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="4" fill="${c}"/>`;
    const enemy = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="6" fill="${k.b}"/>`;
    return `${path}${glow(tower(70, 100, k.a) + tower(160, 110, k.c) + tower(260, 100, k.a) + enemy(40, 60) + enemy(110, 100) + enemy(180, 150) + `<path d="M160 110 L180 150 M70 100 L110 100" stroke="${k.c}" stroke-width="2"/>`)}`;
  },
  ants: (k) => {
    const tunnels = `<path d="M160 0 V40 Q160 70 120 80 T60 130 M160 40 Q190 80 240 90 T280 150 M120 80 Q140 120 160 150 H220" fill="none" stroke="#2a1d10" stroke-width="16" stroke-linecap="round"/>`;
    const ant = (x: number, y: number) => `<g fill="${k.c}"><circle cx="${x}" cy="${y}" r="3"/><circle cx="${x + 5}" cy="${y}" r="2.4"/><circle cx="${x - 5}" cy="${y}" r="3.6"/></g>`;
    return `<rect width="320" height="200" fill="#170f08"/><rect width="320" height="18" fill="#123a1c"/>${tunnels}${glow(`<ellipse cx="60" cy="134" rx="20" ry="12" fill="none" stroke="${k.a}" stroke-width="2"/><ellipse cx="282" cy="152" rx="16" ry="10" fill="none" stroke="${k.b}" stroke-width="2"/>` + ant(150, 60) + ant(110, 86) + ant(220, 88) + ant(180, 150) + ant(80, 116))}`;
  },
  castle: (k) => `${k.stars(20, 70)}<rect x="0" y="170" width="320" height="30" fill="#120a22"/>
    ${glow(`<path d="M200 170 V90 h10 v-10 h10 v10 h10 v-10 h10 v10 h10 v-10 h10 v10 h10 V170z" fill="#1a1030" stroke="${k.a}" stroke-width="2"/><path d="M234 170 v-22 a8 8 0 0 1 16 0 v22" fill="#0b0716" stroke="${k.a}"/>
    <path d="M40 170 l20 -20 l20 20 M60 150 l-26 -26" stroke="${k.b}" stroke-width="3" fill="none"/><circle cx="34" cy="124" r="5" fill="${k.c}"/>`)}
    <path d="M40 120 Q130 20 210 96" fill="none" stroke="${k.c}" stroke-dasharray="4 5"/>`,
  tactics: (k) => {
    let s = "";
    for (let y = 0; y < 5; y++) for (let x = 0; x < 6; x++) {
      const cx = 160 + (x - y) * 24, cy = 30 + (x + y) * 13;
      const hl = (x === 2 && y === 2) || (x === 3 && y === 2) || (x === 2 && y === 1);
      s += `<path d="M${cx} ${cy} l24 13 l-24 13 l-24 -13z" fill="${hl ? k.a : "#1a1030"}" fill-opacity="${hl ? 0.35 : 1}" stroke="${k.dim}"/>`;
    }
    const unit = (x: number, y: number, c: string) => { const cx = 160 + (x - y) * 24, cy = 30 + (x + y) * 13; return `<rect x="${cx - 6}" y="${cy - 4}" width="12" height="16" rx="3" fill="${c}"/><circle cx="${cx}" cy="${cy - 8}" r="5" fill="${c}"/>`; };
    return s + glow(unit(2, 2, k.c) + unit(4, 1, k.b) + unit(1, 4, k.b) + unit(4, 4, k.c));
  },
  shield: (k) => `${k.stars(50)}<circle cx="160" cy="230" r="110" fill="#122047" stroke="${k.b}" stroke-width="2"/>
    ${glow(`<path d="M30 140 A140 140 0 0 1 290 140" fill="none" stroke="${k.a}" stroke-width="4"/><path d="M60 120 A120 120 0 0 1 260 120" fill="none" stroke="${k.a}" stroke-width="1.5" opacity=".5"/>
    <circle cx="90" cy="40" r="6" fill="${k.c}"/><path d="M90 40 l-24 -20" stroke="${k.c}" stroke-width="3" opacity=".6"/><circle cx="230" cy="60" r="8" fill="${k.c}"/><path d="M230 60 l20 -26" stroke="${k.c}" stroke-width="3" opacity=".6"/><circle cx="180" cy="86" r="10" fill="#fff" opacity=".85"/>`)}`,
  duel: (k) => {
    const fig = (x: number, flip: number, c: string) => `<g transform="translate(${x} 0) scale(${flip} 1)" fill="${c}"><circle cx="0" cy="88" r="10"/><path d="M-8 100 h16 l4 40 h-8 l-4 30 h-6 l-2 -30 h-4z"/><path d="M6 104 l30 -12 l2 6 l-28 14z"/></g>`;
    return `<rect width="320" height="200" fill="url(#fog)"/><path d="M0 170 H320" stroke="${k.dim}" stroke-width="2"/>${glow(fig(90, 1, k.a) + fig(230, -1, k.b) + `<path d="M160 70 l6 18 l18 2 l-14 10 l6 18 l-16 -10 l-16 10 l6 -18 l-14 -10 l18 -2z" fill="${k.c}"/>`)}
      <text x="160" y="46" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" fill="#fff">!</text>`;
  },
  soccer: (k) => `<rect width="320" height="200" fill="#0c1f18"/>${glow(`<g fill="none" stroke="${k.a}" stroke-width="2"><rect x="10" y="10" width="300" height="180"/><path d="M160 10 V190"/><circle cx="160" cy="100" r="30"/><rect x="10" y="60" width="34" height="80"/><rect x="276" y="60" width="34" height="80"/></g>
    <circle cx="214" cy="84" r="8" fill="#fff"/><rect x="120" y="110" width="12" height="20" rx="4" fill="${k.b}"/><rect x="250" y="94" width="12" height="20" rx="4" fill="${k.c}"/>`)}
    <path d="M132 112 Q180 60 214 84" stroke="#fff" stroke-dasharray="3 5" fill="none" opacity=".6"/>`,
  tanks: (k) => {
    const tank = (x: number, flip: number, c: string) => `<g transform="translate(${x} 150) scale(${flip} 1)"><rect x="-22" y="6" width="44" height="12" rx="6" fill="#1a1030" stroke="${c}" stroke-width="2"/><rect x="-14" y="-6" width="28" height="12" rx="4" fill="${c}"/><path d="M10 -2 l22 -14" stroke="${c}" stroke-width="4" stroke-linecap="round"/></g>`;
    return `${k.stars(40, 120)}<path d="M0 172 Q80 150 160 168 T320 166 V200 H0z" fill="#140c26" stroke="${k.dim}"/>${glow(tank(60, 1, k.a) + tank(260, -1, k.b) + `<circle cx="190" cy="54" r="5" fill="${k.c}"/>`)}
      <path d="M92 134 Q150 20 190 54" stroke="${k.c}" stroke-dasharray="3 5" fill="none"/>`;
  },
  tug: (k) => `<rect x="0" y="0" width="160" height="200" fill="${k.a}" opacity=".12"/><rect x="160" y="0" width="160" height="200" fill="${k.b}" opacity=".12"/>
    ${glow(`<path d="M20 100 Q160 112 300 100" stroke="#e7c58b" stroke-width="6" fill="none"/><rect x="170" y="88" width="6" height="26" fill="${k.c}"/><path d="M160 30 V170" stroke="#fff" stroke-dasharray="6 6" opacity=".6"/>
    <circle cx="36" cy="100" r="16" fill="${k.a}"/><circle cx="284" cy="100" r="16" fill="${k.b}"/>`)}
    <path d="M196 100 h30 m-8 -6 l8 6 l-8 6" stroke="#fff" stroke-width="2" fill="none"/>`,
  beat: (k) => {
    let s = "";
    for (let l = 0; l < 4; l++) {
      const x = 64 + l * 52;
      s += `<rect x="${x}" y="0" width="44" height="200" fill="#140c26" stroke="${k.dim}"/>`;
      for (let n = 0; n < 3; n++) if (k.rnd() > 0.35) s += `<rect x="${x + 4}" y="${r1(10 + n * 52 + k.rnd() * 20)}" width="36" height="14" rx="5" fill="${[k.a, k.b, k.c, "#facc15"][l]}"/>`;
    }
    return glow(s + `<path d="M56 168 H272" stroke="#fff" stroke-width="3"/>` + [0, 1, 2, 3].map((l) => `<circle cx="${86 + l * 52}" cy="168" r="12" fill="none" stroke="${[k.a, k.b, k.c, "#facc15"][l]}" stroke-width="3"/>`).join(""));
  },
  dj: (k) => {
    const deck = (x: number, c: string) => `<circle cx="${x}" cy="100" r="54" fill="#120a22" stroke="${c}" stroke-width="3"/>${[44, 34, 24].map((r) => `<circle cx="${x}" cy="100" r="${r}" fill="none" stroke="${k.dim}"/>`).join("")}<circle cx="${x}" cy="100" r="10" fill="${c}"/><path d="M${x} 100 l30 -30" stroke="#fff" stroke-width="2"/>`;
    return glow(deck(84, k.a) + deck(236, k.b) + `<rect x="146" y="60" width="28" height="80" rx="6" fill="#1a1030" stroke="${k.c}" stroke-width="2"/><rect x="152" y="${r1(70 + k.rnd() * 40)}" width="16" height="10" rx="3" fill="${k.c}"/>`);
  },
  piano: (k) => {
    let keys = "";
    for (let i = 0; i < 14; i++) keys += `<rect x="${i * 23}" y="140" width="22" height="60" fill="${i === 4 || i === 9 ? k.c : "#f1ecff"}"/>`;
    for (let i = 0; i < 14; i++) if (![2, 6, 9, 13].includes(i)) keys += `<rect x="${i * 23 + 15}" y="140" width="14" height="36" fill="#0b0716"/>`;
    const tiles = [[4, 40, 80], [9, 10, 60], [6, 70, 50], [11, 30, 40]].map(([i, y, h]) => `<rect x="${i! * 23 + 2}" y="${y}" width="19" height="${h}" rx="4" fill="${i! % 2 ? k.a : k.b}"/>`).join("");
    return glow(tiles) + keys;
  },
  wave: (k) => {
    const wave = (y: number, amp: number, c: string, w: number) => `<path d="M0 ${y} ${Array.from({ length: 9 }, (_, i) => `Q${i * 40 + 20} ${y + (i % 2 ? amp : -amp)} ${i * 40 + 40} ${y}`).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    return `${k.stars(30, 80)}${glow(wave(120, 30, k.a, 3) + wave(140, 18, k.b, 2) + wave(160, 10, k.c, 1.5) + `<path d="M140 96 l34 -6 l-6 8z" fill="${k.c}"/><circle cx="158" cy="76" r="6" fill="#fff"/><path d="M158 82 v10" stroke="#fff" stroke-width="3"/>`)}`;
  },
  blaster: (k) => `${glow([20, 44, 70, 98].map((r, i) => `<circle cx="160" cy="100" r="${r}" fill="none" stroke="${i % 2 ? k.a : k.b}" stroke-width="${4 - i * 0.7}" opacity="${1 - i * 0.18}"/>`).join("") +
    `<path d="M70 50 v34 a8 6 0 1 1 -4 -5 v-24 l20 -4 v26 a8 6 0 1 1 -4 -5 v-18z" fill="${k.c}"/><path d="M240 120 v30 a8 6 0 1 1 -4 -5 v-25z" fill="${k.a}"/><circle cx="160" cy="100" r="10" fill="#fff"/>`)}`,
};

function roadScene(k: Kit, night: boolean) {
  const lanes = [-3, -1, 1, 3].map((i) => `<path d="M${160 + i * 6} 96 L${160 + i * 60} 200" stroke="${i === -3 || i === 3 ? k.a : "#fff"}" stroke-width="${i === -3 || i === 3 ? 3 : 2}" ${i === -3 || i === 3 ? "" : 'stroke-dasharray="10 12"'} opacity=".85"/>`).join("");
  const sky = night ? `${k.stars(40, 90)}<circle cx="160" cy="96" r="44" fill="url(#sun)"/>` : `<circle cx="160" cy="96" r="50" fill="url(#sun)"/>`;
  const city = Array.from({ length: 16 }, (_, i) => `<rect x="${i * 20}" y="${r1(96 - 8 - k.rnd() * 30)}" width="18" height="40" fill="#0a0614"/>`).join("");
  return `${sky}${city}<path d="M0 96 H320 V200 H0z" fill="#0c0718"/><path d="M154 96 L0 200 H320 L166 96z" fill="#150c28"/>${glow(lanes + `<path d="M134 186 l8 -22 h36 l8 22z" fill="${k.b}"/><rect x="132" y="180" width="56" height="10" rx="3" fill="${k.b}"/><rect x="136" y="182" width="10" height="4" fill="${k.c}"/><rect x="174" y="182" width="10" height="4" fill="${k.c}"/>`)}`;
}

function gridLines(step: number, col: string) {
  let s = "";
  for (let x = step; x < W; x += step) s += `M${x} 0V${H}`;
  for (let y = step; y < H; y += step) s += `M0 ${y}H${W}`;
  return `<path d="${s}" stroke="${col}" stroke-width=".6"/>`;
}

const hsl = (h: number, s: number, l: number) => `hsl(${Math.round(((h % 360) + 360) % 360)} ${s}% ${l}%)`;

/** The cover art for a game, as an SVG document. */
export function gameArtSvg(game: ArtInput): string {
  const scene = sceneFor(game);
  const rnd = rng(hash(game.id));
  const a = hsl(game.hue, 100, 62), b = hsl(game.hue + 70, 95, 60), c = hsl(game.hue + 170, 100, 68);
  const k: Kit = {
    a, b, c,
    dim: hsl(game.hue, 45, 32),
    rnd,
    stars: (n, maxY = H) => Array.from({ length: n }, () => `<circle cx="${r1(rnd() * W)}" cy="${r1(rnd() * maxY)}" r="${r1(0.4 + rnd() * 1.1)}" fill="#fff" opacity="${r1(0.3 + rnd() * 0.6)}"/>`).join(""),
  };
  const body = SCENES[scene](k);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><radialGradient id="bg" cx="30%" cy="25%" r="90%"><stop offset="0" stop-color="${hsl(game.hue, 60, 18)}"/><stop offset="1" stop-color="${hsl(game.hue + 40, 50, 5)}"/></radialGradient>` +
    `<radialGradient id="sun"><stop offset="0" stop-color="${c}"/><stop offset=".55" stop-color="${a}" stop-opacity=".8"/><stop offset="1" stop-color="${b}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(game.hue, 50, 22)}"/><stop offset="1" stop-color="#07040f"/></linearGradient>` +
    `<pattern id="check" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#fff"/><rect x="4" y="4" width="4" height="4" fill="#fff"/></pattern>` +
    `<linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient>` +
    `<filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>${body}<rect width="${W}" height="${H}" fill="url(#shade)"/></svg>`;
}

const cache = new Map<string, string>();

/** The cover art as an image URL (cached per game). */
export function gameArtUrl(game: ArtInput): string {
  const key = `${game.id}|${game.name}|${game.hue}`;
  let url = cache.get(key);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(gameArtSvg(game))}`;
    cache.set(key, url);
  }
  return url;
}

/**
 * A real gameplay screenshot of a catalog game, captured from the running game
 * (scripts/arcade-shots). Null for anything that isn't a catalog game.
 */
export function catalogShotUrl(id: string): string | null {
  return ART_SCENES[id] ? `/arcade/shots/${id}.jpg` : null;
}

/** What a card shows: the creator's cover or screenshot first, the drawn art otherwise. */
export function arcadeCardImage(game: ArtInput, uploaded?: string | null): { src: string; drawn: boolean } {
  const own = uploaded?.trim();
  if (own) return { src: own, drawn: false };
  return { src: gameArtUrl(game), drawn: true };
}

/**
 * The catalog game a creation was remixed from, read from the game's own settings line
 * (`window.__CFG = {"id":"…"`), or null. Lets a remix show the real screenshot of its game.
 */
export function catalogGameIdInCode(code: string | null | undefined): string | null {
  if (!code) return null;
  const m = /window\.__CFG\s*=\s*\{\s*"id"\s*:\s*"([a-z0-9-]{2,60})"/.exec(code.slice(0, 6000));
  return m && ART_SCENES[m[1]] ? m[1] : null;
}

/** A stable hue (0–359) for a community creation's title card, from its id. Same everywhere. */
export function communityHue(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return h;
}

/**
 * What a community creation's card shows: the image its creator chose (cover or captured
 * screenshot), or a clean title card in the creation's own colour. Never art drawn for another
 * game's name.
 */
export function communityCardArt(image: string | null | undefined): { kind: "image"; src: string } | { kind: "title" } {
  const src = image?.trim();
  return src ? { kind: "image", src } : { kind: "title" };
}

/** The title card's background: a deep two-tone gradient of the creation's hue, dark in both themes. */
export function titleCardBackground(hue: number): string {
  const h = ((Math.round(hue) % 360) + 360) % 360;
  const h2 = (h + 40) % 360;
  return `radial-gradient(120% 90% at 20% 15%, oklch(0.55 0.19 ${h} / 0.9), transparent 60%), linear-gradient(135deg, oklch(0.36 0.15 ${h}), oklch(0.22 0.1 ${h2}))`;
}
