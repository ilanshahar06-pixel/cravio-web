import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { setProjectThumbnail } from "@/lib/projects.functions";
import { catalogGameIdInCode, catalogShotUrl } from "@/lib/arcade-art";
import { canThumbnail } from "@/lib/time-machine/thumbnail";
import { queueThumbnail, refreshThumbnail } from "@/lib/time-machine/thumbnail-upload";
import { LiveFrame } from "@/components/arcade/LiveArt";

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
 * The picture of one of your own creations that has none saved yet, filling its card. A remix of a
 * catalog game shows that game's real screenshot. Anything else runs live, while a real in-game
 * picture is taken once in the background and saved, so the next visit shows the picture.
 */
export function CreationPreview({ id, name, code, updatedAt }: { id: string; name: string; code: string; updatedAt: string }) {
  const [visible, setVisible] = useState(false);
  const qc = useQueryClient();
  const thumbFn = useServerFn(setProjectThumbnail);
  const catalogId = catalogGameIdInCode(code);
  const shot = catalogId ? catalogShotUrl(catalogId) : null;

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

  return <LiveFrame name={name} code={code} shot={shot} onNear={(near) => { if (near) setVisible(true); }} />;
}
