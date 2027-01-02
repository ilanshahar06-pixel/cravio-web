import { useI18n } from "@/lib/i18n";
import { LEARN_COPY, readBuildLearn, writeBuildLearn } from "@/lib/build-learn";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Brain, GraduationCap, Check, Plus, Sparkles, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { ACCOUNT_PREFS_KEY, saveAccountPrefs, useAccountPrefs } from "@/lib/account-prefs";
import {
  ACCOUNT_SYNCED_EVENT,
  pullPersonal,
  pushExperiencePrefs,
  pushPersonal,
} from "@/lib/account-sync";
import { supabase } from "@/integrations/supabase/client";
import { loadPersonal, savePersonal } from "@/lib/device-prefs";
import {
  DEFAULT_ACCOUNT_PREFS,
  MAX_ABOUT_CHARS,
  MAX_MEMORIES,
  MAX_MEMORY_CHARS,
  MAX_STYLE_CHARS,
  type PersonalContext,
} from "@/lib/prefs-core";
import type { SettingsAccount } from "./account";
import type { SettingsCopy } from "./settings-copy";
import { Card, Segmented, SignInPrompt, ToggleRow, ghostButton, inputClass, primaryButton } from "./ui";
import { groupsCopy } from "./groups-copy";
import { useUiPrefs, writeUiPrefs } from "@/lib/ui-prefs";

export function AiTab({ c, account, part }: { c: SettingsCopy; account: SettingsAccount | null; part: "building" | "personal" }) {
  const { lang } = useI18n();
  const g = groupsCopy(lang);
  const qc = useQueryClient();
  const prefs = useAccountPrefs();
  const ui = useUiPrefs();
  const [learn, setLearn] = useState(false);

  useEffect(() => {
    const read = () => setLearn(readBuildLearn());
    read();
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

  if (part === "personal")
    return (
    <div className="space-y-4">
      {account ? <PersonalCards c={c} userId={account.id} /> : <SignInPrompt text={g.signInAccount} cta={g.signInCta} />}
      {account && (
        <Card title={c.training} icon={<Sparkles className="h-4 w-4 text-accent" />}>
          <ToggleRow
            id="set-training"
            label={c.trainingLabel}
            hint={c.trainingHint}
            checked={prefs.data?.trainingOptIn === true}
            disabled={prefs.isPending}
            onChange={(on) => void setTraining(on)}
          />
        </Card>
      )}
    </div>
    );

  return (
    <div className="space-y-4">
      {/* Browser-only: work for guests too. */}
      <Card title={g.building} icon={<Wand2 className="h-4 w-4 text-accent" />} hint={g.browserOnly}>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{g.defaultModel}</p>
          <p className="text-xs text-foreground/55">{g.defaultModelHint}</p>
          <Segmented
            label={g.defaultModel}
            value={ui.defaultModel}
            options={[
              { value: "fast", label: "Cravio Core" },
              { value: "smart", label: <span>Cravio Turbo <span className="text-[11px] opacity-75">· {g.turboPro}</span></span> },
            ]}
            onChange={(m) => writeUiPrefs({ defaultModel: m })}
          />
        </div>
        <ToggleRow
          id="set-followups"
          label={g.followUps}
          hint={g.followUpsHint}
          checked={ui.followUps}
          onChange={(on) => writeUiPrefs({ followUps: on })}
        />
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{g.enterKey}</p>
          <p className="text-xs text-foreground/55">{g.enterKeyHint}</p>
          <Segmented
            label={g.enterKey}
            value={ui.enterKey}
            options={[
              { value: "send", label: g.enters.send },
              { value: "newline", label: g.enters.newline },
            ]}
            onChange={(k) => writeUiPrefs({ enterKey: k })}
          />
        </div>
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
