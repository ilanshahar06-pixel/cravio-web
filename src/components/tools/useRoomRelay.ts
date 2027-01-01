import { useEffect, type RefObject } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isRoomCode, roomChannel } from "@/lib/tools/room";

/**
 * Connects a game in an iframe to a 2-player room: messages from CravioRoom.send go to the other
 * phone over Supabase Realtime (broadcast + presence, no tables), and come back as CravioRoom.on.
 */
export function useRoomRelay(
  frame: RefObject<HTMLIFrameElement | null>,
  slug: string,
  code: string | undefined,
) {
  useEffect(() => {
    if (!isRoomCode(code)) return;
    const me = crypto.randomUUID();
    const joinedAt = Date.now();
    const channel = supabase.channel(roomChannel(slug, code), {
      config: { broadcast: { self: false }, presence: { key: me } },
    });
    let player = 1;
    let players = 1;
    const post = (msg: Record<string, unknown>) =>
      frame.current?.contentWindow?.postMessage({ __cravioRoom: true, ...msg }, "*");
    const sendState = () => post({ __cravioRoom: "state", code, player, players });

    channel
      .on("broadcast", { event: "msg" }, ({ payload }) =>
        post({ __cravioRoom: "msg", data: payload?.data, from: payload?.from }),
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState<{ at: number }>();
        const list = Object.entries(state)
          .map(([key, metas]) => ({ key, at: metas[0]?.at ?? 0 }))
          .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key));
        players = list.length;
        player = Math.max(1, list.findIndex((x) => x.key === me) + 1);
        sendState();
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") void channel.track({ at: joinedAt });
      });

    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.origin !== "null") return;
      const m = e.data as { __cravioRoom?: string; data?: unknown };
      if (!m || typeof m.__cravioRoom !== "string") return;
      if (m.__cravioRoom === "hello") sendState();
      if (m.__cravioRoom === "send") {
        const size = JSON.stringify(m.data ?? null).length;
        if (size < 16_000)
          void channel.send({
            type: "broadcast",
            event: "msg",
            payload: { data: m.data, from: player },
          });
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      void supabase.removeChannel(channel);
    };
  }, [frame, slug, code]);
}
