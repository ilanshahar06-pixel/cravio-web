import { useCallback, useEffect, useState } from "react";
import { DECOR_EVENT, DECOR_KEY, NO_SEASON, decorEnabled, seasonAt, type Season } from "@/lib/seasonal/season";

const same = (a: Season, b: Season) => a.winter === b.winter && a.newYear === b.newYear;

/**
 * The holiday decorations to show now. The server (and the first paint) always gets none, so
 * hydration matches; the browser then reads the person's clock and the "Holiday decorations"
 * switch, and checks the clock again every minute.
 */
export function useSeason() {
  const [season, setSeason] = useState<Season>(NO_SEASON);
  const [on, setOnState] = useState(true);
  useEffect(() => {
    const read = () => {
      try {
        setOnState(decorEnabled(localStorage.getItem(DECOR_KEY)));
      } catch {
        setOnState(true);
      }
    };
    const tick = () => setSeason((prev) => { const next = seasonAt(new Date()); return same(prev, next) ? prev : next; });
    read();
    tick();
    const id = window.setInterval(tick, 60_000);
    const onStorage = (e: StorageEvent) => { if (e.key === DECOR_KEY) read(); };
    window.addEventListener(DECOR_EVENT, read);
    window.addEventListener("storage", onStorage);
    return () => {
      window.clearInterval(id);
      window.removeEventListener(DECOR_EVENT, read);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const setOn = useCallback((v: boolean) => {
    try {
      localStorage.setItem(DECOR_KEY, v ? "on" : "off");
    } catch {
      /* private mode */
    }
    setOnState(v);
    window.dispatchEvent(new Event(DECOR_EVENT));
  }, []);
  return {
    /** The dates say it is the season (the switch is offered only then). */
    season,
    on,
    setOn,
    /** What to actually draw: the season, unless the person turned decorations off. */
    winter: season.winter && on,
    newYear: season.newYear && on,
  };
}
