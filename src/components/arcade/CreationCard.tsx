// The one card for a game or creation, the same in the Arcade, on creator pages and in
// "My creations": the picture, the name, one Play button, and small actions at the end.
import type { MouseEvent, ReactNode } from "react";
import { ExternalLink, Play } from "lucide-react";

export const CARD_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3";
export const CARD_MENU_TRIGGER =
  "grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/5 hover:text-foreground data-[state=open]:text-foreground";

/** Where a tap leads: an address, something to do here, or nowhere. */
export type CardTarget = { href?: string; onClick?: () => void; label: string };

function Hit({ to, className, children, ariaLabel }: { to: CardTarget; className: string; children: ReactNode; ariaLabel?: string }) {
  if (to.href) return <a href={to.href} aria-label={ariaLabel} className={className}>{children}</a>;
  if (!to.onClick) return <span className={className}>{children}</span>;
  const click = (e: MouseEvent) => {
    e.stopPropagation();
    to.onClick!();
  };
  return <button type="button" onClick={click} aria-label={ariaLabel} className={className}>{children}</button>;
}

export function CreationCard({ name, art, open, play, badge, mark, actions, menu }: {
  name: string;
  /** Fills the picture box (GameArt or CommunityArt). */
  art: ReactNode;
  /** What tapping the picture does. */
  open: CardTarget;
  /** The main button; none when there is nothing to run yet. */
  play?: (CardTarget & { app?: boolean }) | null;
  /** Small labels over the picture's corner. */
  badge?: ReactNode;
  /** A small icon before the name. */
  mark?: ReactNode;
  /** Next to Play (the heart). */
  actions?: ReactNode;
  /** At the far end ("•••"). */
  menu?: ReactNode;
}) {
  const Icon = play?.app ? ExternalLink : Play;
  return (
    <article className="@container min-w-0 space-y-2.5">
      <div className="relative">
        <Hit to={open} ariaLabel={`${open.label}: ${name}`} className="group/art relative block aspect-[16/10] w-full overflow-hidden rounded-2xl border border-foreground/10 bg-[#0e0919] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60">
          {art}
        </Hit>
        {badge && <div className="pointer-events-none absolute start-2 top-2 flex max-w-[calc(100%-1rem)] flex-wrap gap-1">{badge}</div>}
      </div>
      <p className="flex min-w-0 items-center gap-1.5 px-0.5 font-semibold">
        {mark}
        <span className="min-w-0 truncate" dir="auto" title={name}>{name}</span>
      </p>
      {/* Narrow cards (phones) tighten first and then drop the Play icon, so the word itself stays whole. */}
      <div className="flex min-h-8 items-center gap-1 @[12rem]:gap-1.5">
        {play && (
          <Hit to={play} className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 @[12rem]:px-3.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90">
            <Icon className={`hidden h-3.5 w-3.5 shrink-0 @[11rem]:block ${play.app ? "" : "fill-current"}`} /> <span className="truncate">{play.label}</span>
          </Hit>
        )}
        {actions}
        {menu && <span className="-me-1.5 ms-auto @[12rem]:me-0">{menu}</span>}
      </div>
    </article>
  );
}

/** A label on a card's picture ("Published", "Shared"): readable over any picture, in both themes. */
export function CardBadge({ children }: { children: ReactNode }) {
  return (
    <span className="truncate rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ background: "rgb(8 4 18 / .72)", color: "#fff" }}>{children}</span>
  );
}
