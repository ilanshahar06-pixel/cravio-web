// Experience & sounds: app sounds and vibration, battery saver, arcade sound and the start
// screen. Everything here lives on this device and works for guests.
import { useEffect, useState } from "react";
import { Battery, Gamepad2, House, Volume2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ACCOUNT_SYNCED_EVENT, pushExperiencePrefs } from "@/lib/account-sync";
import { haptic, hapticsEnabled, liteMode, setHaptics, setLiteMode } from "@/lib/device-prefs";
import { playSystemSound, setSystemSounds, systemSoundsEnabled } from "@/lib/sound";
import { START_SCREENS, useUiPrefs, writeUiPrefs } from "@/lib/ui-prefs";
import type { SettingsAccount } from "./account";
import type { SettingsCopy } from "./settings-copy";
import { groupsCopy } from "./groups-copy";
import { Card, Segmented, ToggleRow } from "./ui";

export function ExperienceTab({ c, account, part }: { c: SettingsCopy; account: SettingsAccount | null; part: "sounds" | "battery" | "start" }) {
  const { lang } = useI18n();
  const g = groupsCopy(lang);
  const ui = useUiPrefs();
  const [sounds, setSounds] = useState(false);
  const [vibrate, setVibrate] = useState(false);
  const [lite, setLite] = useState(false);
  const [canVibrate, setCanVibrate] = useState(false);

  useEffect(() => {
    setCanVibrate(typeof navigator.vibrate === "function");
    const read = () => {
      setSounds(systemSoundsEnabled());
      setVibrate(hapticsEnabled());
      setLite(liteMode());
    };
    read();
    window.addEventListener(ACCOUNT_SYNCED_EVENT, read);
    return () => window.removeEventListener(ACCOUNT_SYNCED_EVENT, read);
  }, []);

  if (part === "battery")
    return (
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
    );
  if (part === "start")
    return (
      <Card title={g.startScreen} icon={<House className="h-4 w-4 text-accent" />} hint={g.startScreenHint}>
        <Segmented
          label={g.startScreen}
          value={ui.startScreen}
          options={START_SCREENS.map((s) => ({ value: s, label: g.starts[s] }))}
          onChange={(s) => writeUiPrefs({ startScreen: s })}
        />
        {ui.startScreen === "projects" && !account && <p className="text-xs text-foreground/55">{g.startNeedsSignIn}</p>}
      </Card>
    );

  return (
    <div className="space-y-4">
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

      <Card title={g.arcade} icon={<Gamepad2 className="h-4 w-4 text-accent" />} hint={g.browserOnly}>
        <ToggleRow
          id="set-arcade-mute"
          label={g.arcadeMute}
          hint={g.arcadeMuteHint}
          checked={ui.arcadeMute}
          onChange={(on) => writeUiPrefs({ arcadeMute: on })}
        />
      </Card>
    </div>
  );
}
