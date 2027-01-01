// Appearance & accessibility: theme, holiday decorations, text size, calmer motion, stronger
// contrast and the accent colour. All of it works for guests; nothing here needs an account.
import { useEffect, useState } from "react";
import { Accessibility, Globe, Palette, SunMoon, Type } from "lucide-react";
import { LanguageList } from "@/components/i18n/LanguagePicker";
import { useI18n } from "@/lib/i18n";
import { useSeason } from "@/hooks/useSeason";
import { seasonCopy } from "@/lib/seasonal/season";
import { ThemeSwitcher } from "@/components/theme/ThemeControls";
import { themeCopy } from "@/lib/theme";
import { ACCOUNT_SYNCED_EVENT, pushExperiencePrefs } from "@/lib/account-sync";
import { TEXT_SIZES, getTextSize, setTextSize, type TextSize } from "@/lib/device-prefs";
import { ACCENTS, useUiPrefs, writeUiPrefs, type Accent } from "@/lib/ui-prefs";
import type { SettingsAccount } from "./account";
import type { SettingsCopy } from "./settings-copy";
import { groupsCopy } from "./groups-copy";
import { Card, Segmented, ToggleRow } from "./ui";

/** The swatch for each accent choice (dark-mode shade; the page adjusts it for light mode). */
const SWATCH: Record<Accent, string> = {
  purple: "oklch(0.68 0.22 295)",
  cyan: "oklch(0.74 0.15 210)",
  pink: "oklch(0.7 0.22 350)",
  gold: "oklch(0.8 0.15 80)",
};

export function AppearanceTab({ c, account }: { c: SettingsCopy; account: SettingsAccount | null }) {
  const { lang, setLang } = useI18n();
  const g = groupsCopy(lang);
  const holiday = useSeason();
  const ui = useUiPrefs();
  const [size, setSize] = useState<TextSize>("md");

  useEffect(() => {
    const read = () => setSize(getTextSize());
    read();
    // Changes made on another device show up here once they arrive.
    window.addEventListener(ACCOUNT_SYNCED_EVENT, read);
    return () => window.removeEventListener(ACCOUNT_SYNCED_EVENT, read);
  }, []);

  return (
    <div className="space-y-4">
      {/* Guests open Settings here from the top bar, so the language sits first for them. */}
      {!account && (
        <Card title={c.language} icon={<Globe className="h-4 w-4 text-accent" />}>
          <LanguageList value={lang} onPick={setLang} listClassName="max-h-56" />
        </Card>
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

      <Card title={c.textSize} icon={<Type className="h-4 w-4 text-accent" />} hint={account ? c.syncedHint : undefined}>
        <Segmented
          label={c.textSize}
          value={size}
          options={TEXT_SIZES.map((s) => ({
            value: s,
            label: <span className={s === "sm" ? "text-xs" : s === "lg" ? "text-base" : "text-sm"}>{c.sizes[s]}</span>,
          }))}
          onChange={(s) => {
            setSize(s);
            setTextSize(s);
            pushExperiencePrefs();
          }}
        />
      </Card>

      <Card title={g.accessibility} icon={<Accessibility className="h-4 w-4 text-accent" />} hint={g.browserOnly}>
        <ToggleRow
          id="set-reduce-motion"
          label={g.reduceMotion}
          hint={g.reduceMotionHint}
          checked={ui.reduceMotion}
          onChange={(on) => writeUiPrefs({ reduceMotion: on })}
        />
        <ToggleRow
          id="set-contrast"
          label={g.highContrast}
          hint={g.highContrastHint}
          checked={ui.highContrast}
          onChange={(on) => writeUiPrefs({ highContrast: on })}
        />
      </Card>

      <Card title={g.accent} icon={<Palette className="h-4 w-4 text-accent" />} hint={g.accentHint}>
        <div role="radiogroup" aria-label={g.accent} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ACCENTS.map((a) => {
            const on = ui.accent === a;
            return (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => writeUiPrefs({ accent: a })}
                className={`flex min-w-0 items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  on ? "border-primary/60 bg-primary/15 font-semibold text-foreground" : "border-foreground/10 bg-foreground/[0.03] text-foreground/75 hover:border-foreground/25"
                }`}
              >
                <span
                  aria-hidden
                  className="h-5 w-5 shrink-0 rounded-full ring-2 ring-background"
                  style={{ background: SWATCH[a], boxShadow: on ? `0 0 12px ${SWATCH[a]}` : undefined }}
                />
                <span className="truncate">{g.accents[a]}</span>
              </button>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
