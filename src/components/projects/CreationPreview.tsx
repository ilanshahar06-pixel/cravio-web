import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { setProjectThumbnail } from "@/lib/projects.functions";
import { catalogGameIdInCode, catalogShotUrl } from "@/lib/arcade-art";
import { canThumbnail } from "@/lib/time-machine/thumbnail";
import { queueThumbnail, refreshThumbnail } from "@/lib/time-machine/thumbnail-upload";
import { CARD_VIEW_H, CARD_VIEW_W, cardPreviewDoc, cardScale } from "@/lib/card-preview";

const tried = (key: string) => {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
};
const markTried = (key: string) => {
  try {
    sessionStorage.setItem(key, "1");
  } catch {
    /* private mode */
  }
};

/**
 * A card's picture for a creation that has no thumbnail yet. A remix of a catalog game shows that
 * game's real screenshot. Anything else runs live (scripts on, still sandboxed and unscrollable)
 * at a 16:9 desktop viewport scaled to the card, while a real in-game picture is taken once in the
 * background and saved, so the next visit shows the picture.
 */
export function CreationPreview({ id, name, code, updatedAt }: { id: string; name: string; code: string; updatedAt: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [scale, setScale] = useState(0.25);
  const [shotBroken, setShotBroken] = useState(false);
  const qc = useQueryClient();
  const thumbFn = useServerFn(setProjectThumbnail);
  const catalogId = catalogGameIdInCode(code);
  const shot = catalogId && !shotBroken ? catalogShotUrl(catalogId) : null;

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(cardScale(e.contentRect.width, e.contentRect.height)));
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { rootMargin: "200px" });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); };
  }, []);

  // First time this version is seen without a picture: take a real one (games are started first).
  useEffect(() => {
    if (!visible || shot || !canThumbnail(code)) return;
    const key = `cravio_thumb_try:${id}:${updatedAt}`;
    if (tried(key)) return;
    markTried(key);
    void queueThumbnail(async () => {
      const { data } = await supabase.auth.getSession();
      const owner = data.session?.user.id;
      if (!owner) return null;
      return refreshThumbnail(code, owner, id, (url) => thumbFn({ data: { projectId: id, url } }));
    }).then((url) => { if (url) void qc.invalidateQueries({ queryKey: ["projects"] }); });
  }, [visible, shot, code, id, updatedAt, qc, thumbFn]);

  return (
    <div ref={boxRef} inert className="relative mb-3 aspect-video overflow-hidden rounded-xl border border-foreground/10 bg-[#0e0919] shadow-inner" aria-hidden>
      {shot ? (
        <img src={shot} alt="" loading="lazy" draggable={false} onError={() => setShotBroken(true)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
      ) : visible ? (
        <iframe
          title={name}
          srcDoc={cardPreviewDoc(code)}
          sandbox="allow-scripts"
          scrolling="no"
          loading="lazy"
          tabIndex={-1}
          className="pointer-events-none absolute left-1/2 top-1/2 border-0"
          style={{ width: CARD_VIEW_W, height: CARD_VIEW_H, transform: `translate(-50%, -50%) scale(${scale})`, overflow: "hidden" }}
        />
      ) : null}
    </div>
  );
}
