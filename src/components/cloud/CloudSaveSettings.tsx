// The owner's switches for shared Cloud Save (in the Share dialog). Private saves need no switch.
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CloudUpload } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { CLOUD_COPY } from "@/lib/cloud-copy";
import { getCloudSettings, setCloudSettings, type CloudSettings } from "@/lib/cloud-state.functions";

export function CloudSaveSettings({ projectId }: { projectId: string }) {
  const { lang } = useI18n();
  const c = CLOUD_COPY[lang] ?? CLOUD_COPY.en;
  const qc = useQueryClient();
  const getFn = useServerFn(getCloudSettings);
  const setFn = useServerFn(setCloudSettings);
  const key = ["cloud-settings", projectId];
  const q = useQuery({ queryKey: key, queryFn: () => getFn({ data: { projectId } }), retry: false, staleTime: 30_000 });
  const save = useMutation({
    mutationFn: (v: { sharedPublish: boolean; sharedLink: boolean }) => setFn({ data: { projectId, ...v } }),
    onSuccess: (r: CloudSettings) => {
      qc.setQueryData(key, r);
      if (r.ready) toast.success(c.saved);
    },
    onError: () => toast.error(c.failed),
  });
  const s = q.data;
  const ready = !!s?.ready;
  const toggle = (field: "sharedPublish" | "sharedLink") => {
    if (!s) return;
    save.mutate({ sharedPublish: s.sharedPublish, sharedLink: s.sharedLink, [field]: !s[field] });
  };
  if (q.isError) return null;
  return (
    <section aria-label={c.title} className="mt-4 rounded-2xl border border-border bg-foreground/[0.03] p-3">
      <h4 className="flex items-center gap-1.5 text-sm font-semibold">
        <CloudUpload className="h-4 w-4 text-primary" /> {c.title}
      </h4>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{c.body}</p>
      {s && !ready ? (
        <p className="mt-2 text-xs text-muted-foreground">{c.notReady}</p>
      ) : (
        <div className="mt-2 space-y-1.5">
          {(["sharedPublish", "sharedLink"] as const).map((f) => (
            <label key={f} className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>{f === "sharedPublish" ? c.publish : c.link}</span>
              <input
                type="checkbox"
                role="switch"
                className="h-4 w-4 accent-primary"
                checked={!!s?.[f]}
                disabled={!ready || save.isPending}
                onChange={() => toggle(f)}
              />
            </label>
          ))}
        </div>
      )}
    </section>
  );
}
