import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { getPushConfig, removePushSubscription, savePushSubscription, sendTestPush } from "@/lib/push/push.functions";
import { currentPushSubscription, pushSupport, subscribePush, unsubscribePush } from "@/lib/push/push-client";
import { pushCopy, pushLang } from "@/lib/push/push-copy";
import { Card, ghostButton, primaryButton } from "./ui";

/** Settings: real push alerts (Web Push), even when the browser is closed. */
export function PushCard({ lang }: { lang: string }) {
  const c = pushCopy(lang);
  const configFn = useServerFn(getPushConfig);
  const saveFn = useServerFn(savePushSubscription);
  const removeFn = useServerFn(removePushSubscription);
  const testFn = useServerFn(sendTestPush);
  const [publicKey, setPublicKey] = useState<string | null | undefined>(undefined);
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const support = typeof window === "undefined" ? "unsupported" : pushSupport();

  useEffect(() => {
    let live = true;
    configFn().then((r) => live && setPublicKey(r.publicKey), () => live && setPublicKey(null));
    currentPushSubscription().then((s) => live && setOn(!!s && Notification.permission === "granted"));
    // The browser rotated its subscription: save the new one.
    const renew = (e: MessageEvent) => {
      if (e.data?.type !== "cravio-push-renew") return;
      void currentPushSubscription().then((s) => s && saveFn({ data: { subscription: s.toJSON(), lang: pushLang(lang) } }));
    };
    navigator.serviceWorker?.addEventListener("message", renew);
    return () => {
      live = false;
      navigator.serviceWorker?.removeEventListener("message", renew);
    };
  }, [configFn, saveFn, lang]);

  async function toggle() {
    if (busy || !publicKey) return;
    setBusy(true);
    try {
      if (on) {
        const endpoint = await unsubscribePush();
        if (endpoint) await removeFn({ data: { endpoint } });
        setOn(false);
      } else {
        const sub = await subscribePush(publicKey);
        if (sub === "blocked") return void toast.error(c.blocked);
        if (sub === "unsupported") return void toast.error(c.unsupported);
        await saveFn({ data: { subscription: sub.toJSON(), lang: pushLang(lang) } });
        setOn(true);
      }
    } catch (e) {
      toast.error(e instanceof Error && e.message === "PUSH_NOT_READY" ? c.notConfigured : c.failed);
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    try {
      const r = await testFn();
      if (!r.configured) toast.message(c.notConfigured);
      else if (r.sent) toast.success(c.testSent);
      else toast.error(c.failed);
    } catch {
      toast.error(c.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={c.title} icon={<BellRing className="h-4 w-4 text-accent" />} hint={c.desc}>
      {support === "ios-install" ? (
        <p className="text-sm text-muted-foreground">{c.iosHint}</p>
      ) : support === "unsupported" ? (
        <p className="text-sm text-muted-foreground">{c.unsupported}</p>
      ) : publicKey === null ? (
        <p className="text-sm text-muted-foreground">{c.notConfigured}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={toggle} disabled={busy || publicKey === undefined} className={on ? ghostButton : primaryButton} aria-pressed={on}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : on ? c.off : c.on}
          </button>
          {on && (
            <button type="button" onClick={test} disabled={busy} className={ghostButton}>
              {c.test}
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
