import type { ArcadeGame } from "./arcade-catalog";

export const FLAGSHIP_CREATOR_ID = "9be8eadf-5139-4bc9-a1d9-3ce497d13236";
export const STUDIO_CREATOR_ID = "00000000-0000-4000-8000-000000000001";

export function catalogCreatorId(game: ArcadeGame) {
  return game.flagship ? FLAGSHIP_CREATOR_ID : STUDIO_CREATOR_ID;
}

export function achievementTier(weeks: number, streak: number): 0 | 1 | 2 | 3 {
  if (streak >= 3) return 3;
  if (streak >= 2) return 2;
  return weeks >= 1 ? 1 : 0;
}

export function canFollow(viewerId: string | null, creatorId: string): boolean {
  return viewerId !== null && viewerId !== creatorId;
}

export function creatorInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => Array.from(part)[0] ?? "").join("");
}