// Choosing Cravio's voice, with a sample of each one. The choice works for guests too; the sample
// is read by the same natural voice as real answers, which needs a signed-in account.
import { useEffect, useSyncExternalStore } from "react";
import { AudioLines, Check, Loader2, Play, Square } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { useI18n } from "@/lib/i18n";
import { useUiPrefs, writeUiPrefs } from "@/lib/ui-prefs";
import { readAloud } from "@/lib/voice/voice.functions";
import { currentReading, naturalClip, READ_COPY, readAnswer, stopReading, subscribeReading } from "@/lib/voice/read-aloud";
import { VOICE_IDS, VOICES_COPY, type VoiceId } from "@/lib/voice/voices";
import { Card } from "./ui";

const sampleId = (v: VoiceId) => `voice-sample:${v}`;

export function VoiceCard({ signedIn }: { signedIn: boolean }) {
  const { lang } = useI18n();
  const c = VOICES_COPY[lang];
  const { voice } = useUiPrefs();
  const speak = useServerFn(readAloud);
  const now = useSyncExternalStore(subscribeReading, currentReading, () => null);

  // Closing the settings stops a sample, never an answer being read.
  useEffect(() => () => { if (currentReading()?.id.startsWith("voice-sample:")) stopReading(); }, []);

  async function sample(v: VoiceId) {
    if (now?.id === sampleId(v)) return stopReading();
    const ok = await readAnswer(sampleId(v), c.sample, lang, v, naturalClip(speak));
    if (!ok) toast.error(READ_COPY[lang].failed);
  }

  return (
    <Card title={c.title} icon={<AudioLines className="h-4 w-4 text-accent" />} hint={c.hint}>
      <div role="radiogroup" aria-label={c.title} className="grid gap-2 sm:grid-cols-2">
        {VOICE_IDS.map((v) => {
          const on = v === voice;
          const state = now?.id === sampleId(v) ? now.state : null;
          return (
            <div
              key={v}
              className={`flex items-center gap-2 rounded-2xl border p-2 transition ${
                on ? "border-primary/60 bg-primary/15" : "border-foreground/10 bg-foreground/[0.03] hover:border-foreground/25"
              }`}
            >
              {signedIn && (
                <button
                  type="button"
                  onClick={() => void sample(v)}
                  aria-label={`${state ? c.stop : c.play}: ${c.names[v]}`}
                  title={state ? c.stop : c.play}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-foreground/15 bg-foreground/[0.06] text-foreground transition hover:border-primary/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {state === "loading" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : state ? (
                    <Square className="h-3.5 w-3.5 fill-current" aria-hidden />
                  ) : (
                    <Play className="h-4 w-4 fill-current" aria-hidden />
                  )}
                </button>
              )}
              <button
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => writeUiPrefs({ voice: v })}
                className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-xl px-1.5 text-start focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-foreground">{c.names[v]}</span>
                  <span className="block text-xs text-foreground/60">{c.about[v]}</span>
                </span>
                {on && <Check className="h-4 w-4 shrink-0 text-accent" aria-hidden />}
              </button>
            </div>
          );
        })}
      </div>
      {!signedIn && <p className="text-xs text-foreground/55">{c.signIn}</p>}
    </Card>
  );
}
