import { haptic } from "./device-prefs";

const SOUND_KEY = "cravio-system-sounds";
export function systemSoundsEnabled(): boolean {
  try { return localStorage.getItem(SOUND_KEY) === "on"; } catch { return false; }
}
export function setSystemSounds(enabled: boolean) {
  try { localStorage.setItem(SOUND_KEY, enabled ? "on" : "off"); } catch { /* unavailable storage */ }
}
/** Audio is created only after a user action, never during SSR. */
export function playSystemSound(kind: "send" | "success") {
  // Haptics have their own switch, so a phone can buzz even with sounds off.
  haptic(kind === "send" ? 12 : [18, 40, 18]);
  if (!systemSoundsEnabled()) return;
  try {
    const context = new AudioContext();
    const now = context.currentTime;
    const frequencies = kind === "send" ? [660] : [523, 659, 784];
    frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + index * 0.09;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.035, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(start); oscillator.stop(start + 0.14);
    });
    setTimeout(() => { void context.close(); }, 500);
  } catch { /* audio is optional */ }
}