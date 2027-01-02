// Choosing Cravio's voice: the chosen one on a stage with moving sound waves, the others as tiles,
// and how fast it speaks. The choice works for guests too; a sample is read by the same natural
// voice as real answers, which needs a signed-in account.
import { useEffect, useSyncExternalStore } from "react";
import { Check, Gauge, Loader2, Play, Square } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useI18n } from "@/lib/i18n";
import { useUiPrefs, writeUiPrefs } from "@/lib/ui-prefs";
import { readAloud } from "@/lib/voice/voice.functions";
import { currentReading, naturalClip, READ_COPY, readAnswer, stopReading, subscribeReading } from "@/lib/voice/read-aloud";
import { VOICE_IDS, VOICE_SPEEDS, VOICES_COPY, type VoiceId, type VoiceSpeed } from "@/lib/voice/voices";
import { Card, Segmented } from "./ui";

const sampleId = (v: VoiceId) => `voice-sample:${v}`;

/** Each voice has its own colours, so it is easy to recognise. */
const TONE: Record<VoiceId, [string, string]> = {
  maya: ["#a855f7", "#22d3ee"],
  noa: ["#ec4899", "#f97316"],
  lia: ["#818cf8", "#f0abfc"],
  adam: ["#1d4ed8", "#06b6d4"],
  leo: ["#f59e0b", "#ef4444"],
  daniel: ["#059669", "#2dd4bf"],
};
const orb = (v: VoiceId) => `radial-gradient(circle at 30% 25%, rgba(255,255,255,.75), transparent 38%), linear-gradient(135deg, ${TONE[v][0]}, ${TONE[v][1]})`;
const BARS = [0.35, 0.6, 0.45, 0.85, 0.55, 1, 0.7, 0.9, 0.5, 0.75, 0.4, 0.6, 0.3];

export function VoiceCard({ signedIn }: { signedIn: boolean }) {
  const { lang } = useI18n();
  const c = VOICES_COPY[lang];
  const { voice, voiceSpeed } = useUiPrefs();
  const speak = useServerFn(readAloud);
  const now = useSyncExternalStore(subscribeReading, currentReading, () => null);

  // Leaving this page stops a sample, never an answer being read.
  useEffect(() => () => { if (currentReading()?.id.startsWith("voice-sample:")) stopReading(); }, []);

  const stateOf = (v: VoiceId) => (now?.id === sampleId(v) ? now.state : null);

  async function sample(v: VoiceId) {
    if (now?.id === sampleId(v)) return stopReading();
    const ok = await readAnswer(sampleId(v), c.sample, lang, v, naturalClip(speak));
    if (!ok) toast.error(READ_COPY[lang].failed);
  }

  const playLabel = (v: VoiceId) => `${stateOf(v) ? c.stop : c.play}: ${c.names[v]}`;
  const playIcon = (v: VoiceId, size: string) =>
    stateOf(v) === "loading" ? (
      <Loader2 className={`${size} animate-spin`} aria-hidden />
    ) : stateOf(v) ? (
      <Square className={`${size} scale-75 fill-current`} aria-hidden />
    ) : (
      <Play className={`${size} fill-current`} aria-hidden />
    );

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-foreground/10 bg-foreground/[0.04] px-4 py-6 text-center">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-56 w-72 rounded-full opacity-35 blur-3xl transition-colors duration-500"
          style={{ background: `linear-gradient(135deg, ${TONE[voice][0]}, ${TONE[voice][1]})` }}
        />
        <div className="relative flex flex-col items-center">
          <span aria-hidden className="h-20 w-20 rounded-full" style={{ background: orb(voice), boxShadow: `0 10px 36px -8px ${TONE[voice][0]}` }} />
          <p className="mt-3 font-display text-xl font-bold text-foreground">{c.names[voice]}</p>
          <p className="text-sm text-foreground/65">{c.about[voice]}</p>
          <div aria-hidden className="mt-4 flex h-9 items-center gap-1">
            {BARS.map((h, i) => (
              <span
                key={i}
                className="w-1 rounded-full"
                style={{
                  height: `${h * 100}%`,
                  background: `linear-gradient(${TONE[voice][0]}, ${TONE[voice][1]})`,
                  opacity: stateOf(voice) === "playing" ? 1 : 0.45,
                  ...(stateOf(voice) === "playing" ? { animation: `home-sound-bar ${0.7 + (i % 4) * 0.13}s ease-in-out ${i * 0.06}s infinite` } : {}),
                }}
              />
            ))}
          </div>
          {signedIn ? (
            <button
              type="button"
              onClick={() => void sample(voice)}
              aria-label={playLabel(voice)}
              className="on-accent mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-[0_0_22px_-6px_var(--primary)] transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {playIcon(voice, "h-4 w-4")}
              {stateOf(voice) ? c.stop : c.play}
            </button>
          ) : (
            <p className="mt-4 text-xs text-foreground/60">{c.signIn}</p>
          )}
        </div>
      </section>

      <div role="radiogroup" aria-label={c.title} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {VOICE_IDS.map((v) => {
          const on = v === voice;
          return (
            <div
              key={v}
              className={`relative rounded-2xl border transition ${
                on ? "border-primary/60 bg-primary/15" : "border-foreground/10 bg-foreground/[0.03] hover:border-foreground/25"
              }`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => writeUiPrefs({ voice: v })}
                className="flex h-full w-full flex-col items-start rounded-2xl p-3 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span aria-hidden className="grid h-10 w-10 place-items-center rounded-full" style={{ background: orb(v) }}>
                  {on && <Check className="h-5 w-5 drop-shadow" style={{ color: "#fff" }} />}
                </span>
                <span className="mt-2 block text-sm font-semibold text-foreground">{c.names[v]}</span>
                <span className="block text-xs leading-snug text-foreground/60">{c.about[v]}</span>
              </button>
              {signedIn && (
                <button
                  type="button"
                  onClick={() => void sample(v)}
                  aria-label={playLabel(v)}
                  title={stateOf(v) ? c.stop : c.play}
                  className="absolute end-2 top-2 grid h-10 w-10 place-items-center rounded-full border border-foreground/15 bg-foreground/[0.06] text-foreground transition hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {playIcon(v, "h-4 w-4")}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Card title={c.speed} icon={<Gauge className="h-4 w-4 text-accent" />} hint={c.hint}>
        <Segmented
          label={c.speed}
          value={voiceSpeed}
          options={(Object.keys(VOICE_SPEEDS) as VoiceSpeed[]).map((s) => ({ value: s, label: c.speeds[s] }))}
          onChange={(s) => writeUiPrefs({ voiceSpeed: s })}
        />
      </Card>
    </div>
  );
}
