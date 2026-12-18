/** 8-bit sound effects made with Web Audio, no files. */
export const SFX_IDS = [
  "jump",
  "laser",
  "coin",
  "fanfare",
  "explosion",
  "powerup",
  "hit",
  "click",
] as const;
export type SfxId = (typeof SFX_IDS)[number];

export const SFX_EMOJI: Record<SfxId, string> = {
  jump: "🦘",
  laser: "🔫",
  coin: "🪙",
  fanfare: "🎺",
  explosion: "💥",
  powerup: "⚡",
  hit: "🥊",
  click: "🖱️",
};

/**
 * Steps of each effect: [wave, startHz, endHz, seconds, volume, delay].
 * wave "noise" plays filtered noise (startHz is the filter cutoff).
 */
export const SFX_PRESETS: Record<SfxId, [string, number, number, number, number, number][]> = {
  jump: [["square", 260, 720, 0.16, 0.22, 0]],
  laser: [["sawtooth", 1500, 180, 0.22, 0.18, 0]],
  coin: [
    ["square", 988, 988, 0.08, 0.2, 0],
    ["square", 1319, 1319, 0.24, 0.2, 0.08],
  ],
  fanfare: [
    ["square", 523, 523, 0.12, 0.18, 0],
    ["square", 659, 659, 0.12, 0.18, 0.13],
    ["square", 784, 784, 0.12, 0.18, 0.26],
    ["square", 1047, 1047, 0.45, 0.2, 0.39],
    ["triangle", 523, 523, 0.6, 0.22, 0.39],
  ],
  explosion: [
    ["noise", 1800, 120, 0.7, 0.45, 0],
    ["sine", 110, 40, 0.5, 0.35, 0],
  ],
  powerup: [
    ["square", 300, 600, 0.1, 0.16, 0],
    ["square", 450, 900, 0.1, 0.16, 0.1],
    ["square", 600, 1200, 0.18, 0.16, 0.2],
  ],
  hit: [
    ["noise", 3000, 400, 0.12, 0.35, 0],
    ["square", 180, 60, 0.12, 0.22, 0],
  ],
  click: [["square", 1800, 1200, 0.03, 0.12, 0]],
};

/**
 * ES5 runtime for a game: window.CravioSFX.play("jump"). Only the chosen effects are included.
 * The audio context starts on the first tap or key press (browsers need a gesture).
 */
export function sfxRuntime(ids: readonly SfxId[]): string {
  const pick: Partial<Record<SfxId, unknown>> = {};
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
  return `Wire the sound effects into the game: the page has window.CravioSFX.play(name) with ${ids.map((i) => `"${i}"`).join(", ")}. Call each one at the matching moment (jump, shooting, collecting, winning, explosions, power-ups, getting hit, button clicks). Keep the <script id="cravio-sfx"> block exactly as it is.`;
}
