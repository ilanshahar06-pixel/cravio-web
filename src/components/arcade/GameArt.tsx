import { useState } from "react";
import { arcadeCardImage, type ArtInput } from "@/lib/arcade-art";

/**
 * A game's picture: a real screenshot (creator cover, captured preview, or the catalog game's own
 * gameplay frame) first; if none loads, in-game art drawn for that game. Never a blank box.
 */
export function GameArt({ game, image, className = "" }: { game: ArtInput; image?: string | null; className?: string }) {
  const [broken, setBroken] = useState(false);
  const { src, drawn } = arcadeCardImage(game, broken ? null : image);
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={drawn ? undefined : () => setBroken(true)}
      className={`absolute inset-0 h-full w-full object-cover ${drawn ? "" : "object-center"} ${className}`}
    />
  );
}
