import { useState, type ReactNode } from "react";
import { arcadeCardImage, communityCardArt, communityHue, titleCardBackground, type ArtInput } from "@/lib/arcade-art";

/**
 * A game's picture: a real screenshot (creator cover, captured preview, or the catalog game's own
 * gameplay frame) first; if none loads, in-game art drawn for that game. Never a blank box.
 * For catalog games. Community creations use CommunityArt.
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

/**
 * A community creation's picture, the same in the Arcade and on the creator's profile: the image
 * its creator chose, or (none, or it fails to load) a clean card in the creation's own colour with
 * its name written large. `caption` is drawn over a real image only, since the title card already
 * shows the name.
 */
export function CommunityArt({
  id,
  name,
  image,
  className = "",
  caption,
  small,
}: {
  id: string;
  name: string;
  image?: string | null;
  className?: string;
  caption?: ReactNode;
  /** A small thumbnail: shorter name text. */
  small?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const art = communityCardArt(broken ? null : image);
  if (art.kind === "image") {
    return (
      <>
        <img
          src={art.src}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className={`absolute inset-0 h-full w-full object-cover object-center ${className}`}
        />
        {caption}
      </>
    );
  }
  return (
    <span
      data-title-card
      className={`absolute inset-0 grid place-items-center p-[8%] [container-type:inline-size] ${className}`}
      style={{ background: titleCardBackground(communityHue(id)) }}
    >
      <span
        dir="auto"
        className={`line-clamp-3 max-w-full break-words text-center font-display font-bold leading-[1.1] text-white [text-shadow:0_2px_12px_rgb(0_0_0/0.35)] ${small ? "text-[clamp(0.6rem,16cqw,1.1rem)]" : "text-[clamp(1rem,11cqw,2.75rem)]"}`}
      >
        {name}
      </span>
    </span>
  );
}
