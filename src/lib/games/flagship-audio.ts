// Neon Cyber Strike sound: every effect is made live with Web Audio (no sound files), including
// the two-tone siren that announces the mothership and each of its new shields.

import type { FxEvent } from "./flagship-neon-strike";

type Ctx = AudioContext;

/** How often an effect may repeat (ms), so rapid fire doesn't turn into noise. */
export const FX_THROTTLE: Partial<Record<FxEvent, number>> = {
  shoot: 90,
  hit: 45,
  explode: 40,
  laser: 200,
};

export class NeonAudio {
  private ctx: Ctx | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private last = new Map<FxEvent, number>();
  muted = false;

  /** Must run inside a tap or key press (browsers only allow sound after one). */
  unlock() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  close() {
    void this.ctx?.close().catch(() => {});
    this.ctx = null;
  }

  play(events: FxEvent[]) {
    if (!this.ctx || this.muted || !events.length) return;
    const now = performance.now();
    const seen = new Set<FxEvent>();
    for (const e of events) {
      if (seen.has(e)) continue;
      seen.add(e);
      const gap = FX_THROTTLE[e];
      if (gap && now - (this.last.get(e) ?? 0) < gap) continue;
      this.last.set(e, now);
      this.fx(e);
    }
  }

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private hiss(dur: number, vol: number, from: number, to: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  private siren() {
    const c = this.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o.type = "sawtooth";
    f.type = "lowpass";
    f.frequency.value = 1800;
    for (let i = 0; i < 6; i++) {
      o.frequency.setValueAtTime(i % 2 ? 660 : 880, t + i * 0.38);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.05);
    g.gain.setValueAtTime(0.16, t + 2.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.35);
    o.connect(f).connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 2.4);
  }

  private fx(e: FxEvent) {
    switch (e) {
      case "shoot":
        return this.tone("square", 1400, 700, 0.06, 0.04);
      case "hit":
        return this.tone("triangle", 520, 260, 0.05, 0.05);
      case "explode":
        this.hiss(0.35, 0.35, 3000, 120);
        return this.tone("sine", 140, 40, 0.3, 0.25);
      case "bigExplode":
        this.hiss(1.1, 0.55, 4000, 60);
        this.tone("sine", 90, 25, 1, 0.5);
        return this.tone("sawtooth", 220, 30, 0.8, 0.12, 0.05);
      case "playerHit":
        this.tone("sawtooth", 300, 60, 0.45, 0.25);
        return this.hiss(0.4, 0.3, 1800, 100);
      case "emp":
        this.tone("sine", 60, 30, 1.2, 0.6);
        this.tone("sawtooth", 2400, 80, 0.9, 0.12);
        return this.hiss(1, 0.35, 6000, 200);
      case "crate":
        [660, 880, 1320].forEach((f, i) => this.tone("triangle", f, f, 0.12, 0.12, i * 0.07));
        return;
      case "ambush":
        this.tone("square", 220, 110, 0.25, 0.12);
        return this.tone("square", 233, 117, 0.25, 0.12, 0.18);
      case "siren":
        return this.siren();
      case "shieldDown":
        this.tone("sine", 1200, 200, 0.5, 0.2);
        return this.hiss(0.5, 0.2, 5000, 400);
      case "laser":
        return this.tone("sine", 1800, 300, 0.35, 0.09);
      case "levelClear":
        [523, 659, 784, 1046].forEach((f, i) => this.tone("triangle", f, f, 0.18, 0.15, i * 0.11));
        return;
      case "win":
        [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
          this.tone("triangle", f, f, 0.25, 0.16, i * 0.13),
        );
        return;
      case "gameOver":
        [392, 330, 262, 196].forEach((f, i) =>
          this.tone("sawtooth", f, f * 0.98, 0.3, 0.12, i * 0.22),
        );
        return;
    }
  }
}
