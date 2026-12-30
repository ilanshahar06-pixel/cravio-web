// Bottom bar tabs: the four everyone sees, plus "Admin" for the owner only. Kept free of React so
// the 4- vs 5-tab layouts and route matching can be unit-tested.
import { Home, LayoutGrid, MessageCircle, Gamepad2, Crown, type LucideIcon } from "lucide-react";

export type NavId = "home" | "projects" | "advisory" | "arcade" | "admin";

export interface NavItemConfig {
  id: NavId;
  to: "/" | "/projects" | "/advisory" | "/arcade" | "/admin";
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: "home", to: "/", icon: Home },
  { id: "projects", to: "/projects", icon: LayoutGrid },
  { id: "advisory", to: "/advisory", icon: MessageCircle },
  { id: "arcade", to: "/arcade", icon: Gamepad2 },
];
/** The 5th tab, only for the owner (confirmed by the server, after hydration). */
export const ADMIN_ITEM: NavItemConfig = { id: "admin", to: "/admin", icon: Crown };

export function navItemsFor(isOwner: boolean): NavItemConfig[] {
  return isOwner ? [...NAV_ITEMS, ADMIN_ITEM] : NAV_ITEMS;
}

export function activeNavIndex(pathname: string, items: readonly NavItemConfig[] = NAV_ITEMS): number {
  if (pathname === "/") return 0;
  return items.findIndex((item) => item.to !== "/" && (pathname === item.to || pathname.startsWith(`${item.to}/`)));
}


/** Inside a tab's area but full screen: the flagship game takes the whole screen. */
const FULL_SCREEN = ["/arcade/flagship"];

/**
 * The bar shows only where one of its tabs is active and marked, so it is never an empty bar:
 * Home, Creations, Advisory, Arcade, and Admin for the owner (pass the owner's five items).
 * Everything else (auth, builder, published games, marketplace, stats, creator pages, legal and
 * form pages, checkout, invites…) has no bar.
 */
export function navHidden(pathname: string, items: readonly NavItemConfig[] = NAV_ITEMS): boolean {
  if (FULL_SCREEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return true;
  return activeNavIndex(pathname, items) < 0;
}
