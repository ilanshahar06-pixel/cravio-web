import { useEffect, useRef } from "react";
import { WifiOff } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { tmCopy } from "@/lib/time-machine/copy";
import { useOnline } from "./useOnline";

/** A calm bar at the top while the device is offline, and a short note when it is back. */
export function OfflineBanner() {
  const { lang, dir } = useI18n();
  const online = useOnline();
  const wasOffline = useRef(false);
  const c = tmCopy(lang);
  useEffect(() => {
    if (!online) wasOffline.current = true;
    else if (wasOffline.current) {
      wasOffline.current = false;
      toast.success(c.backOnline);
    }
  }, [online, c.backOnline]);
  if (online) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      dir={dir}
      className="fixed inset-x-0 top-0 z-[100] flex items-center justify-center gap-2 border-b border-amber-400/40 bg-[#1a1206]/95 px-4 py-2 text-center text-sm font-semibold text-amber-200 shadow-[0_4px_20px_rgba(251,191,36,.25)] backdrop-blur-xl"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
      <span>{c.offline}</span>
    </div>
  );
}
