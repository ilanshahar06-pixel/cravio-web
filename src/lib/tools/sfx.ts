/** 8-bit sound effects made with Web Audio, no files: 120 of them, in 10 groups. */
import { SFX_CATEGORIES, SFX_LIBRARY, type SfxCategory, type SfxNames, type SfxStep } from "./sfx-library";

export { SFX_CATEGORIES, type SfxCategory };
export type SfxId = string;
export const SFX_IDS = SFX_LIBRARY.map((x) => x.id) as [SfxId, ...SfxId[]];
export const SFX_EMOJI: Record<SfxId, string> = Object.fromEntries(SFX_LIBRARY.map((x) => [x.id, x.emoji]));
export const SFX_CATEGORY: Record<SfxId, SfxCategory> = Object.fromEntries(SFX_LIBRARY.map((x) => [x.id, x.cat]));
/**
 * Steps of each effect: [wave, startHz, endHz, seconds, volume, delay].
 * wave "noise" plays filtered noise (startHz is the filter cutoff).
 */
export const SFX_PRESETS: Record<SfxId, SfxStep[]> = Object.fromEntries(SFX_LIBRARY.map((x) => [x.id, x.steps]));
const NAMES: Record<SfxId, SfxNames> = Object.fromEntries(SFX_LIBRARY.map((x) => [x.id, x.names]));

/** A sound's name in the page's language. */
export function sfxName(id: SfxId, lang: string): string {
  const n = NAMES[id];
  return n ? (n[lang as keyof SfxNames] ?? n.en) : id;
}

/** The sounds a search finds, in any of the five languages, within a group (or all). */
export function findSfx(query: string, cat: SfxCategory | "all" = "all"): SfxId[] {
  const q = query.trim().toLowerCase();
  return SFX_LIBRARY.filter(
    (x) =>
      (cat === "all" || x.cat === cat) &&
      (!q || x.id.includes(q) || Object.values(x.names).some((n) => n.toLowerCase().includes(q))),
  ).map((x) => x.id);
}

type Lang5 = "he" | "en" | "ar" | "ru" | "es";
export const SFX_UI: Record<
  Lang5,
  { all: string; search: string; selected: string; selectAll: string; clear: string; none: string; cats: Record<SfxCategory, string> }
> = {
  he: {
    all: "הכול",
    search: "חיפוש צליל…",
    selected: "נבחרו {n}",
    selectAll: "בחר את כל אלה",
    clear: "נקה בחירה",
    none: "לא נמצאו צלילים",
    cats: { move: "תנועה", weapon: "נשק", collect: "איסוף", result: "ניצחון והפסד", impact: "פגיעות", power: "כוחות", ui: "ממשק", scifi: "מדע בדיוני", nature: "טבע", music: "מוזיקה" },
  },
  en: {
    all: "All",
    search: "Search sounds…",
    selected: "{n} selected",
    selectAll: "Select all shown",
    clear: "Clear",
    none: "No sounds found",
    cats: { move: "Movement", weapon: "Weapons", collect: "Collect", result: "Win & lose", impact: "Impacts", power: "Powers", ui: "Interface", scifi: "Sci-fi", nature: "Nature", music: "Music" },
  },
  ar: {
    all: "الكل",
    search: "ابحث عن صوت…",
    selected: "تم اختيار {n}",
    selectAll: "اختر كل المعروض",
    clear: "مسح",
    none: "لا توجد أصوات",
    cats: { move: "حركة", weapon: "أسلحة", collect: "جمع", result: "فوز وخسارة", impact: "اصطدامات", power: "قوى", ui: "واجهة", scifi: "خيال علمي", nature: "طبيعة", music: "موسيقى" },
  },
  ru: {
    all: "Все",
    search: "Найти звук…",
    selected: "Выбрано: {n}",
    selectAll: "Выбрать все показанные",
    clear: "Сбросить",
    none: "Звуки не найдены",
    cats: { move: "Движение", weapon: "Оружие", collect: "Сбор", result: "Победа и поражение", impact: "Удары", power: "Силы", ui: "Интерфейс", scifi: "Фантастика", nature: "Природа", music: "Музыка" },
  },
  es: {
    all: "Todos",
    search: "Buscar sonidos…",
    selected: "{n} elegidos",
    selectAll: "Elegir todos los mostrados",
    clear: "Limpiar",
    none: "No se encontraron sonidos",
    cats: { move: "Movimiento", weapon: "Armas", collect: "Recoger", result: "Ganar y perder", impact: "Impactos", power: "Poderes", ui: "Interfaz", scifi: "Ciencia ficción", nature: "Naturaleza", music: "Música" },
  },
};
export function sfxUi(lang: string) {
  return SFX_UI[(lang in SFX_UI ? lang : "en") as Lang5];
}

/**
 * ES5 runtime for a game: window.CravioSFX.play("jump"). Only the chosen effects are included.
 * The audio context starts on the first tap or key press (browsers need a gesture).
 */
export function sfxRuntime(ids: readonly SfxId[]): string {
  const pick: Record<SfxId, unknown> = {};
  for (const id of ids) if (SFX_PRESETS[id]) pick[id] = SFX_PRESETS[id];
  return `(function(){
var P=${JSON.stringify(pick)};var ac=null,noiseBuf=null,master=null;
function ctx(){if(!ac){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;ac=new C();master=ac.createGain();master.gain.value=0.9;master.connect(ac.destination);}
if(ac.state==="suspended")ac.resume();return ac;}
function noise(c){if(noiseBuf)return noiseBuf;var n=c.sampleRate;noiseBuf=c.createBuffer(1,n,n);var d=noiseBuf.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;return noiseBuf;}
function step(c,s,t0){var w=s[0],f0=s[1],f1=s[2],dur=s[3],vol=s[4],t=t0+s[5];var g=c.createGain();
g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);g.connect(master);
if(w==="noise"){var src=c.createBufferSource();src.buffer=noise(c);var f=c.createBiquadFilter();f.type="lowpass";f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(40,f1),t+dur);src.connect(f);f.connect(g);src.start(t);src.stop(t+dur+0.02);}
else{var o=c.createOscillator();o.type=w;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);o.connect(g);o.start(t);o.stop(t+dur+0.02);}}
function play(name){var c=ctx();var p=P[name];if(!c||!p)return;var t=c.currentTime+0.005;for(var i=0;i<p.length;i++)step(c,p[i],t);}
function unlock(){ctx();window.removeEventListener("pointerdown",unlock);window.removeEventListener("keydown",unlock);}
window.addEventListener("pointerdown",unlock);window.addEventListener("keydown",unlock);
window.CravioSFX={play:play,names:Object.keys(P),volume:function(v){ctx();if(master)master.gain.value=v;}};
})();`;
}

/** The prompt that asks the builder to call the effects at the right moments. */
export function sfxWirePrompt(ids: readonly SfxId[]): string {
  return `Wire the sound effects into the game: the page has window.CravioSFX.play(name) with ${ids.map((i) => `"${i}"`).join(", ")}. Each name says its moment (for example jump, laser, coin, explosion, level_up, menu_open): call each one exactly when that happens in the game. Keep the <script id="cravio-sfx"> block exactly as it is.`;
}
