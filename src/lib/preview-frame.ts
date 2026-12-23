// The page the builder preview runs: the creation's code with Cravio's helper scripts in front.
// Every helper that can be switched on later (picking an element, marking, snapshots) is always
// included and idle until the builder sends it a message, so switching tools never reloads the
// creation: a game stays on the level the person reached, an app on the screen they opened.

import { HEAL_HOOK } from "@/lib/preview-heal";
import { KEYBOARD_BRIDGE_HOOK } from "@/lib/preview-keys";
import { PICK_HOOK } from "@/lib/pinpoint";
import { PROBE_HOOK } from "@/lib/preview-probe";
import { SNAPSHOT_HOOK } from "@/lib/preview-snapshot";
import { themeHook, type PreviewTheme } from "@/lib/preview-controls";

/** Tells creations they are previewed in the builder (a Cravio Beat player then shows its refine tools). */
export const BUILDER_FLAG = `<script>window.__CRAVIO_BUILDER=true</script>`;
export const ERROR_HOOK = `<script>(function(){var IGN=/^(script error\\.?|resizeobserver|.*(play\\(\\)|autoplay|notallowederror|audiocontext|aborterror|failed to fetch|networkerror|load failed|tailwind).*)$/i;function s(m){m=String(m||"");if(!m||IGN.test(m.trim()))return;try{parent.postMessage({__cravioError:m.slice(0,300)},"*")}catch(e){}}window.addEventListener("error",function(e){if(!e.message||!e.lineno||e.target&&e.target!==window)return;s(e.message+" @"+e.lineno)});window.addEventListener("unhandledrejection",function(e){var r=e.reason;if(!r||!(r instanceof Error))return;s("Promise: "+r.message)});})();</script>`;

/**
 * The preview page. It depends only on the code, the preview theme and the screen being shown,
 * never on whether picking or marking is on.
 */
export function builderPreviewDoc(theme: PreviewTheme, code: string, screenHooks = ""): string {
  return BUILDER_FLAG + ERROR_HOOK + HEAL_HOOK + KEYBOARD_BRIDGE_HOOK + themeHook(theme) + PICK_HOOK + PROBE_HOOK + SNAPSHOT_HOOK + screenHooks + code;
}

/** The preview frame's React key: a new frame only for a new version, theme or a manual reload. */
export function builderPreviewKey(updatedAt: string | null | undefined, theme: PreviewTheme, reloadN: number): string {
  return `${updatedAt ?? ""}${theme}-${reloadN}`;
}
