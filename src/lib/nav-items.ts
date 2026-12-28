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


/** Full-screen routes (auth, builder, published game/share views) never show the bar. */
const HIDDEN_PREFIXES = ["/auth", "/build", "/p/", "/s/"];
/**
 * Form and document pages (support, legal, staff console, password reset) have their own
 * "back to Cravio" link; the floating bar would only cover their forms.
 */
const HIDDEN_PAGES = ["/support", "/privacy", "/terms", "/staff", "/reset-password"];

export function navHidden(pathname: string): boolean {
  return HIDDEN_PREFIXES.some((p) => pathname.startsWith(p)) || HIDDEN_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
