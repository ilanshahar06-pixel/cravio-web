// A creator's games and creations, on the creator page and in the creator sheet: the same cards,
// pictures, hearts and menus as in the Arcade.
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { ARCADE_COPY, type ArcadeGame } from "@/lib/arcade-catalog";
import { catalogShotUrl } from "@/lib/arcade-art";
import { useCreatorAccount } from "@/lib/creator-account";
import { gameKey, likesCopy, projectKey, type LikeKey } from "@/lib/likes/likes";
import { ProjectCardMenu } from "@/components/ProjectCardMenu";
import { DeepSpecsSheet } from "@/components/prestige/Prestige";
import { CARD_MENU_TRIGGER, CreationCard } from "./CreationCard";
import { CommunityArt, GameArt } from "./GameArt";
import { HeartButton } from "./HeartButton";
import { useLikes } from "./useLikes";

type Item = { id: string; name: string; publish_slug: string | null; image: string | null };

export function CreatorPortfolio({ creatorId, projects, catalog, onPlay, className }: {
  creatorId: string;
  projects: Item[];
  catalog: ArcadeGame[];
  /** Plays a catalog game; without it, the game opens in the Arcade. */
  onPlay?: (g: ArcadeGame) => void;
  className: string;
}) {
  const { lang } = useI18n();
  const c = ARCADE_COPY[lang];
  const lc = likesCopy(lang);
  const navigate = useNavigate();
  const { data: viewerId = null } = useCreatorAccount();
  const keys = useMemo(() => [...projects.map((g) => projectKey(g.id)), ...catalog.map((g) => gameKey(g.id))], [projects, catalog.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const likes = useLikes(keys, viewerId);
  const [specsId, setSpecsId] = useState<string | null>(null);
  const heart = (k: LikeKey) => (
    <HeartButton on={likes.mine.has(k)} count={likes.counts[k]} onToggle={() => likes.toggle(k)} label={likes.mine.has(k) ? lc.unlike : lc.like} />
  );
  const zoom = "transition-transform duration-500 group-hover/art:scale-[1.03]";
  return (
    <>
      <div className={className}>
        {projects.map((g) => {
          const target = { ...(g.publish_slug ? { href: `/p/${g.publish_slug}` } : {}), label: c.play! };
          return (
            <CreationCard
              key={g.id}
              name={g.name}
              art={<CommunityArt id={g.id} name={g.name} image={g.image} slug={g.publish_slug} className={zoom} />}
              open={target}
              play={g.publish_slug ? target : null}
              actions={heart(projectKey(g.id))}
              menu={
                <ProjectCardMenu
                  project={{ id: g.id, name: g.name, is_published: true, publish_slug: g.publish_slug }}
                  ownerId={creatorId}
                  displayName={g.name}
                  onSpecs={() => setSpecsId(g.id)}
                  triggerClassName={CARD_MENU_TRIGGER}
                />
              }
            />
          );
        })}
        {catalog.map((g) => {
          const play = () => (onPlay ? onPlay(g) : void navigate({ to: "/arcade", search: { play: g.id } }));
          const target = { onClick: play, label: c.play! };
          return (
            <CreationCard key={g.id} name={g.name} art={<GameArt game={g} image={catalogShotUrl(g.id)} className={zoom} />} open={target} play={target} actions={heart(gameKey(g.id))} />
          );
        })}
      </div>
      <DeepSpecsSheet id={specsId} onClose={() => setSpecsId(null)} onCreator={() => setSpecsId(null)} />
    </>
  );
}
