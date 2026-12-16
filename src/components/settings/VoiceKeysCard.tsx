import { useEffect, useState } from "react";
import { Check, KeyRound, Mic, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import {
  VOICE_KEY_PROVIDERS,
  cleanVoiceKey,
  loadVoiceKeys,
  maskVoiceKey,
  saveVoiceKeys,
  voiceKeysCopy,
  type VoiceKeyProvider,
  type VoiceKeys,
} from "@/lib/voice-keys";
import { Card, ghostButton, inputClass, primaryButton } from "./ui";

/** Settings → AI: the user's own ElevenLabs / OpenAI key for studio podcast voices, kept on this device. */
export function VoiceKeysCard() {
  const { lang } = useI18n();
  const c = voiceKeysCopy(lang);
  const [keys, setKeys] = useState<VoiceKeys>({});
  const [draft, setDraft] = useState<Record<VoiceKeyProvider, string>>({
    elevenlabs: "",
    openai: "",
  });

  useEffect(() => setKeys(loadVoiceKeys()), []);

  const save = (p: VoiceKeyProvider) => {
    const k = cleanVoiceKey(draft[p]);
    if (!k) {
      toast.error(c.invalid);
      return;
    }
    const next = { ...keys, [p]: k };
    saveVoiceKeys(next);
    setKeys(next);
    setDraft((d) => ({ ...d, [p]: "" }));
    toast.success(c.saved);
  };
  const remove = (p: VoiceKeyProvider) => {
    const next = { ...keys };
    delete next[p];
    saveVoiceKeys(next);
    setKeys(next);
    toast.success(c.removed);
  };

  return (
    <Card title={c.title} icon={<Mic className="h-4 w-4 text-accent" />} hint={c.hint}>
      {VOICE_KEY_PROVIDERS.map((p) => (
        <div key={p} className="space-y-2">
          <label
            htmlFor={`voice-key-${p}`}
            className="flex items-center gap-2 text-sm text-white/90"
          >
            <KeyRound className="h-3.5 w-3.5 text-white/50" />
            {c[p]}
            {keys[p] && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                <Check className="h-3 w-3" />
                {c.active} · <span dir="ltr">{maskVoiceKey(keys[p]!)}</span>
              </span>
            )}
          </label>
          <div className="flex gap-2">
            <input
              id={`voice-key-${p}`}
              type="password"
              dir="ltr"
              autoComplete="off"
              spellCheck={false}
              className={inputClass}
              placeholder={p === "openai" ? "sk-…" : "sk_…"}
              value={draft[p]}
              onChange={(e) => setDraft((d) => ({ ...d, [p]: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Enter") save(p);
              }}
            />
            <button
              type="button"
              className={primaryButton}
              disabled={!draft[p].trim()}
              onClick={() => save(p)}
            >
              {c.save}
            </button>
            {keys[p] && (
              <button
                type="button"
                className={ghostButton}
                onClick={() => remove(p)}
                aria-label={c.remove}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ))}
    </Card>
  );
}
