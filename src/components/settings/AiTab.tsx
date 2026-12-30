import { useI18n } from "@/lib/i18n";
import { useSeason } from "@/hooks/useSeason";
import { seasonCopy } from "@/lib/seasonal/season";
import { ThemeSwitcher } from "@/components/theme/ThemeControls";
import { PushCard } from "./PushCard";
import { LEARN_COPY, readBuildLearn, writeBuildLearn } from "@/lib/build-learn";
import { themeCopy } from "@/lib/theme";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Battery, Brain, GraduationCap, SunMoon, Check, Plus, Sparkles, Trash2, Type, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { ACCOUNT_PREFS_KEY, saveAccountPrefs, useAccountPrefs } from "@/lib/account-prefs";
import {
  ACCOUNT_SYNCED_EVENT,
  pullPersonal,
  pushExperiencePrefs,
  pushPersonal,
} from "@/lib/account-sync";
import { supabase } from "@/integrations/supabase/client";
import {
  TEXT_SIZES,
  getTextSize,
  hapticsEnabled,
  haptic,
  liteMode,
  loadPersonal,
  savePersonal,
  setHaptics,
  setLiteMode,
  setTextSize,
  type TextSize,
} from "@/lib/device-prefs";
import {
  DEFAULT_ACCOUNT_PREFS,
  MAX_ABOUT_CHARS,
  MAX_MEMORIES,
  MAX_MEMORY_CHARS,
  MAX_STYLE_CHARS,
  type PersonalContext,
} from "@/lib/prefs-core";
import { playSystemSound, setSystemSounds, systemSoundsEnabled } from "@/lib/sound";
import type { SettingsAccount } from "./account";
import type { SettingsCopy } from "./settings-copy";
import { Card, Segmented, ToggleRow, ghostButton, inputClass, primaryButton } from "./ui";

export function AiTab({ c, account }: { c: SettingsCopy; account: SettingsAccount | null }) {
  const { lang } = useI18n();
  const holiday = useSeason();
  const qc = useQueryClient();
  const prefs = useAccountPrefs();
  const [size, setSize] = useState<TextSize>("md");
  const [sounds, setSounds] = useState(false);
  const [vibrate, setVibrate] = useState(false);
  const [lite, setLite] = useState(false);
  const [learn, setLearn] = useState(false);
  const canVibrate = typeof navigator !== "undefined" && typeof navigator.vibrate === "function";

  useEffect(() => {
    const read = () => {
      setSize(getTextSize());
      setSounds(systemSoundsEnabled());
      setVibrate(hapticsEnabled());
      setLite(liteMode());
      setLearn(readBuildLearn());
    };
    read();
    // Changes made on another device show up here once they arrive.
    window.addEventListener(ACCOUNT_SYNCED_EVENT, read);
    return () => window.removeEventListener(ACCOUNT_SYNCED_EVENT, read);
  }, []);

  async function setTraining(on: boolean) {
    qc.setQueryData(ACCOUNT_PREFS_KEY, {
      ...DEFAULT_ACCOUNT_PREFS,
      ...prefs.data,
      trainingOptIn: on,
    });
    try {
      await saveAccountPrefs({ trainingOptIn: on });
    } catch {
      toast.error(c.error);
    }
    void qc.invalidateQueries({ queryKey: ACCOUNT_PREFS_KEY });
  }

  return (
    <div className="space-y-4">
      {account ? (
        <PersonalCards c={c} userId={account.id} />
      ) : (
        <p className="rounded-2xl border border-foreground/10 bg-foreground/[0.04] p-4 text-sm text-foreground/60">
          {c.signInFirst}
        </p>
      )}

      <Card title={themeCopy(lang).title} icon={<SunMoon className="h-4 w-4 text-accent" />} hint={themeCopy(lang).hint}>
        <div className="-mx-1 overflow-x-auto px-1 scrollbar-none">
          <ThemeSwitcher className="w-max" onChange={() => pushExperiencePrefs()} />
        </div>
        {/* Shown only in the winter season; off hides every decoration, celebration and greeting. */}
        {holiday.season.winter && (
          <div className="mt-3 border-t border-foreground/10 pt-3">
            <ToggleRow id="holiday-decor" label={`❄️ ${seasonCopy(lang).toggle}`} hint={seasonCopy(lang).toggleHint} checked={holiday.on} onChange={holiday.setOn} />
          </div>
        )}
      </Card>

      <Card
        title={c.textSize}
        icon={<Type className="h-4 w-4 text-accent" />}
        hint={account ? c.syncedHint : undefined}
      >
        <Segmented
          label={c.textSize}
          value={size}
          options={TEXT_SIZES.map((s) => ({
            value: s,
            label: (
              <span className={s === "sm" ? "text-xs" : s === "lg" ? "text-base" : "text-sm"}>
                {c.sizes[s]}
              </span>
            ),
          }))}
          onChange={(s) => {
            setSize(s);
            setTextSize(s);
            pushExperiencePrefs();
          }}
        />
      </Card>

      <Card title={LEARN_COPY[lang].title} icon={<GraduationCap className="h-4 w-4 text-accent" />}>
        <ToggleRow
          id="set-build-learn"
          label={LEARN_COPY[lang].toggle}
          hint={LEARN_COPY[lang].hint}
          checked={learn}
          onChange={(on) => {
            setLearn(on);
            writeBuildLearn(on);
          }}
        />
      </Card>
      <PushCard lang={lang} />
      <Card title={c.feedback} icon={<Volume2 className="h-4 w-4 text-accent" />}>
        <ToggleRow
          id="set-sounds"
          label={c.sounds}
          checked={sounds}
          onChange={(on) => {
            setSounds(on);
            setSystemSounds(on);
            pushExperiencePrefs();
            if (on) playSystemSound("success");
          }}
        />
        <ToggleRow
          id="set-haptics"
          label={c.haptics}
          {...(canVibrate ? {} : { hint: c.hapticsUnsupported })}
          checked={vibrate}
          disabled={!canVibrate}
          onChange={(on) => {
            setVibrate(on);
            setHaptics(on);
            pushExperiencePrefs();
            if (on) haptic([18, 40, 18]);
          }}
        />
      </Card>

      <Card title={c.perf} icon={<Battery className="h-4 w-4 text-accent" />}>
        <ToggleRow
          id="set-lite"
          label={c.lite}
          hint={c.liteHint}
          checked={lite}
          onChange={(on) => {
            setLite(on);
            setLiteMode(on);
            pushExperiencePrefs();
          }}
        />
      </Card>

      <Card title={c.training} icon={<Sparkles className="h-4 w-4 text-accent" />}>
        <ToggleRow
          id="set-training"
          label={c.trainingLabel}
          hint={c.trainingHint}
          checked={prefs.data?.trainingOptIn === true}
          disabled={!account || prefs.isPending}
          onChange={(on) => void setTraining(on)}
        />
      </Card>
    </div>
  );
}

function PersonalCards({ c, userId }: { c: SettingsCopy; userId: string }) {
  const [saved, setSaved] = useState<PersonalContext>({ about: "", style: "", memories: [] });
  const [about, setAbout] = useState("");
  const [style, setStyle] = useState("");
  const [draft, setDraft] = useState("");

  useEffect(() => {
    const show = (p: PersonalContext) => {
      setSaved(p);
      setAbout(p.about);
      setStyle(p.style);
    };
    // This device's copy at once, then the account's (which may have changed on another device).
    show(loadPersonal(userId));
    let live = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user || data.user.id !== userId) return;
      const remote = await pullPersonal(data.user);
      if (live && remote) show(remote);
    });
    return () => {
      live = false;
    };
  }, [userId]);

  async function persist(next: PersonalContext): Promise<boolean> {
    savePersonal(userId, next);
    setSaved(loadPersonal(userId));
    const ok = await pushPersonal(userId, next);
    if (!ok) toast.error(c.syncFailed);
    return ok;
  }

  const dirty = about.trim() !== saved.about || style.trim() !== saved.style;

  function addMemory() {
    const text = draft.replace(/\s+/g, " ").trim();
    if (!text) return;
    if (saved.memories.length >= MAX_MEMORIES) {
      toast.error(c.memoryFull);
      return;
    }
    void persist({ ...saved, memories: [...saved.memories, text.slice(0, MAX_MEMORY_CHARS)] });
    setDraft("");
  }

  return (
    <>
      <Card
        title={c.instructions}
        icon={<Sparkles className="h-4 w-4 text-accent" />}
        hint={c.instructionsHint}
      >
        <label className="block space-y-1.5">
          <span className="text-sm text-foreground/85">{c.aboutLabel}</span>
          <textarea
            value={about}
            onChange={(e) => setAbout(e.target.value)}
            maxLength={MAX_ABOUT_CHARS}
            rows={3}
            placeholder={c.aboutPh}
            className={`${inputClass} resize-none`}
          />
          <span className="block text-end text-[11px] tabular-nums text-foreground/35" dir="ltr">
            {about.length}/{MAX_ABOUT_CHARS}
          </span>
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-foreground/85">{c.styleLabel}</span>
          <textarea
            value={style}
            onChange={(e) => setStyle(e.target.value)}
            maxLength={MAX_STYLE_CHARS}
            rows={3}
            placeholder={c.stylePh}
            className={`${inputClass} resize-none`}
          />
          <span className="block text-end text-[11px] tabular-nums text-foreground/35" dir="ltr">
            {style.length}/{MAX_STYLE_CHARS}
          </span>
        </label>
        <div className="flex justify-end">
          <button
            type="button"
            disabled={!dirty}
            className={primaryButton}
            onClick={() => {
              void persist({ ...saved, about, style }).then((ok) => {
                if (ok) toast.success(c.saved);
              });
            }}
          >
            <Check className="h-4 w-4" />
            {c.save}
          </button>
        </div>
      </Card>

      <Card title={c.memory} icon={<Brain className="h-4 w-4 text-accent" />} hint={c.memoryHint}>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addMemory();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={MAX_MEMORY_CHARS}
            placeholder={c.memoryPh}
            aria-label={c.memoryPh}
            className={inputClass}
          />
          <button type="submit" disabled={!draft.trim()} className={`${ghostButton} shrink-0`}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{c.add}</span>
          </button>
        </form>
        {saved.memories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-foreground/10 py-5 text-center text-xs text-foreground/45">
            {c.noMemories}
          </p>
        ) : (
          <ul className="space-y-2">
            {saved.memories.map((m, i) => (
              <li
                key={`${i}-${m}`}
                className="group flex items-start gap-3 rounded-xl border border-foreground/10 bg-black/20 px-3 py-2.5"
              >
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                <span className="min-w-0 flex-1 break-words text-sm text-foreground/85">{m}</span>
                <button
                  type="button"
                  aria-label={c.deleteMemory}
                  title={c.deleteMemory}
                  onClick={() =>
                    void persist({ ...saved, memories: saved.memories.filter((_, j) => j !== i) })
                  }
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-foreground/45 transition hover:bg-red-500/15 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {saved.memories.length > 0 && (
          <button
            type="button"
            className={`${ghostButton} text-red-200 hover:border-red-500/50`}
            onClick={() => void persist({ ...saved, memories: [] })}
          >
            <Trash2 className="h-4 w-4" />
            {c.clearMemories}
          </button>
        )}
      </Card>
    </>
  );
}
