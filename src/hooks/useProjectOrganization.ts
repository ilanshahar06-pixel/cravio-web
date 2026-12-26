import { useCallback, useEffect, useState } from "react";
import { ORG_EVENT, ORG_KEY, defaultOrg, readOrg, type OrgState } from "@/lib/project-organization";

/**
 * The device's folders, pins, sort and view. Read after hydration (the first render uses the
 * defaults, like the server); every change is saved and shared with the other cards and tabs.
 */
export function useProjectOrganization() {
  const [state, setState] = useState<OrgState>(defaultOrg);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => setState(readOrg(window.localStorage));
    load();
    setReady(true);
    const onStorage = (e: StorageEvent) => e.key === ORG_KEY && load();
    window.addEventListener(ORG_EVENT, load);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(ORG_EVENT, load);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const update = useCallback((fn: (s: OrgState) => OrgState) => {
    const next = fn(readOrg(window.localStorage));
    try {
      window.localStorage.setItem(ORG_KEY, JSON.stringify(next));
    } catch {
      /* storage full: the change still shows until reload */
    }
    setState(next);
    window.dispatchEvent(new Event(ORG_EVENT));
  }, []);
  return { state, ready, update };
}
