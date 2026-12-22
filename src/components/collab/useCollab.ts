import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { collabChannel, parseCollabMessage, peerList, type CollabMessage, type Peer } from "@/lib/collab/collab";

/** The signed-in person's id, name and picture, for presence. */
export function useMe() {
  return useQuery({
    queryKey: ["collab-me"],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const u = data.user;
      if (!u) return null;
      const { data: prof } = await supabase.from("creator_profiles").select("display_name").eq("user_id", u.id).maybeSingle();
      const meta = u.user_metadata as { full_name?: unknown; name?: unknown; avatar_url?: unknown };
      const name = prof?.display_name || (typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : "") || "Creator";
      return { id: u.id, name, avatar: typeof meta.avatar_url === "string" ? meta.avatar_url : null };
    },
  });
}

/**
 * Joins the creation's live channel (Supabase Realtime presence + broadcast, no tables): who is
 * here, and messages between the owner and collaborators.
 */
export function useCollab(projectId: string | undefined, opts: { owner: boolean; enabled?: boolean; onMessage?: (m: CollabMessage) => void; onJoin?: (p: Peer) => void }) {
  const me = useMe();
  const [peers, setPeers] = useState<Peer[]>([]);
  const chan = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const handlers = useRef(opts);
  handlers.current = opts;
  const enabled = opts.enabled !== false;
  const meId = me.data?.id;

  useEffect(() => {
    if (!projectId || !me.data || !enabled) return;
    const self = me.data;
    const at = Date.now();
    const known = new Set<string>();
    let first = true;
    const channel = supabase.channel(collabChannel(projectId), { config: { broadcast: { self: false }, presence: { key: self.id } } });
    chan.current = channel;
    channel
      .on("broadcast", { event: "m" }, ({ payload }) => {
        const m = parseCollabMessage(payload);
        if (m) handlers.current.onMessage?.(m);
      })
      .on("presence", { event: "sync" }, () => {
        const list = peerList(channel.presenceState() as never);
        setPeers(list);
        for (const p of list) {
          if (!known.has(p.id) && !first && p.id !== self.id) handlers.current.onJoin?.(p);
          known.add(p.id);
        }
        first = false;
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ id: self.id, name: self.name, avatar: self.avatar, owner: opts.owner, at });
      });
    return () => {
      chan.current = null;
      void supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId, meId, enabled, opts.owner]);

  const send = (m: CollabMessage) => void chan.current?.send({ type: "broadcast", event: "m", payload: m });
  return { peers, send, me: me.data ?? null };
}
