import { pixelUnit, type Canvas, type Lang } from "@/lib/studios";

/** "1920 × 1080 px", with the numbers kept left to right inside right-to-left text. */
export function CanvasSize({ canvas, lang }: { canvas: Canvas; lang: Lang }) {
  return (
    <>
      <bdi dir="ltr">
        {canvas.w} × {canvas.h}
      </bdi>{" "}
      {pixelUnit(lang)}
    </>
  );
}
