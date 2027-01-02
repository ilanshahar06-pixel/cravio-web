// Usage, privacy & info: this browser's data (search history, cookie choices, preferences) and
// links to help and the legal pages. Works for guests; touches nothing in the account.
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Cookie, ExternalLink, Info, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { COOKIE_CONSENT_KEY, COOKIE_COPY, COOKIE_PREFS_KEY, loadCookiePrefs, type CookiePrefs } from "@/components/CookieBanner";
import { LEGAL_PATHS } from "@/lib/legal";
import { applyDevicePrefs } from "@/lib/device-prefs";
import { applyTheme, getTheme } from "@/lib/theme";
import { RESETTABLE_KEYS, TEMP_KEYS, UI_PREFS_EVENT, applyUiPrefs, readUiPrefs, removeKeys } from "@/lib/ui-prefs";
import { groupsCopy } from "./groups-copy";
import { Card, ToggleRow, ghostButton } from "./ui";

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export function PrivacyCards({ part }: { part: "privacy" | "help" }) {
  const { lang } = useI18n();
  const g = groupsCopy(lang);
  const ck = COOKIE_COPY[lang] ?? COOKIE_COPY.en;
  const [cookies, setCookies] = useState<CookiePrefs>({ preferences: true, analytics: false });
  useEffect(() => setCookies(loadCookiePrefs()), []);

  function saveCookies(next: CookiePrefs) {
    setCookies(next);
    try {
      localStorage.setItem(COOKIE_CONSENT_KEY, "true");
      localStorage.setItem(COOKIE_PREFS_KEY, JSON.stringify(next));
      toast.success(g.cookiesSaved);
    } catch {
      // Storage blocked: nothing to remember the choice in.
    }
  }

  function clearTemp() {
    removeKeys(TEMP_KEYS, storage());
    toast.success(g.clearTempDone);
  }

  function resetPrefs() {
    removeKeys(RESETTABLE_KEYS, storage());
    // Put the defaults back on the page right away.
    applyTheme(getTheme(), false);
    applyDevicePrefs();
    const p = readUiPrefs();
    applyUiPrefs(p);
    window.dispatchEvent(new CustomEvent(UI_PREFS_EVENT, { detail: p }));
    toast.success(g.resetPrefsDone);
  }

  const linkClass =
    "flex items-center justify-between gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5 text-sm text-foreground/85 transition hover:border-primary/40 hover:text-foreground";

  if (part === "help")
    return (
      <Card title={g.info} icon={<Info className="h-4 w-4 text-accent" />}>
        <nav className="grid gap-2 sm:grid-cols-3" aria-label={g.info}>
          <Link to={LEGAL_PATHS.support} className={linkClass}>
            {g.support} <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          </Link>
          <Link to={LEGAL_PATHS.privacy} className={linkClass}>
            {g.privacyPolicy} <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          </Link>
          <Link to={LEGAL_PATHS.terms} className={linkClass}>
            {g.terms} <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden />
          </Link>
        </nav>
      </Card>
    );

  return (
    <>
      <Card title={g.privacy} icon={<ShieldCheck className="h-4 w-4 text-accent" />} hint={g.browserOnly}>
        <div className="space-y-2">
          <p className="text-sm font-medium text-foreground">{g.clearTemp}</p>
          <p className="text-xs text-foreground/55">{g.clearTempHint}</p>
          <button type="button" className={ghostButton} onClick={clearTemp}>
            {g.clearTemp}
          </button>
        </div>
        <div className="space-y-2 border-t border-foreground/10 pt-4">
          <p className="text-sm font-medium text-foreground">{g.resetPrefs}</p>
          <p className="text-xs text-foreground/55">{g.resetPrefsHint}</p>
          <button type="button" className={ghostButton} onClick={resetPrefs}>
            {g.resetPrefs}
          </button>
        </div>
      </Card>

      <Card title={g.cookies} icon={<Cookie className="h-4 w-4 text-accent" />} hint={g.cookiesHint}>
        <ToggleRow id="set-cookie-essential" label={ck.essential} hint={ck.essentialAbout} checked disabled onChange={() => {}} />
        <ToggleRow
          id="set-cookie-prefs"
          label={ck.preferences}
          hint={ck.preferencesAbout}
          checked={cookies.preferences}
          onChange={(on) => saveCookies({ ...cookies, preferences: on })}
        />
        <ToggleRow
          id="set-cookie-analytics"
          label={ck.analytics}
          hint={ck.analyticsAbout}
          checked={cookies.analytics}
          onChange={(on) => saveCookies({ ...cookies, analytics: on })}
        />
      </Card>
    </>
  );
}
