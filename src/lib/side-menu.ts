// The ⚡ side menu's layout: one "New creation" (no separate Home: both open "/"), the bottom
// bar's tabs only where that bar isn't already on screen, then what the bar doesn't have.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";
import { navHidden } from "@/lib/nav-items";

export type SideTab = "projects" | "advisory" | "arcade";
export type SideExtra = "marketplace" | "stats" | "settings" | "support";

/** Tabs that repeat the bottom bar; Home is never listed ("New creation" goes there). */
export const SIDE_TABS: SideTab[] = ["projects", "advisory", "arcade"];

export type SideMenuLayout = {
  tabs: SideTab[];
  /**
   * "always": the bottom bar isn't on this page, so the menu carries the tabs.
   * "desktop": the bar is on screen; on a phone it's right there, so the tabs show from md up only.
   */
  tabsShow: "always" | "desktop";
  extras: SideExtra[];
};

export function sideMenuLayout(pathname: string, signedIn: boolean): SideMenuLayout {
  return {
    tabs: SIDE_TABS,
    tabsShow: navHidden(pathname) ? "always" : "desktop",
    extras: signedIn ? ["marketplace", "stats", "settings", "support"] : ["marketplace", "support"],
  };
}

export type SideMenuExtraCopy = { more: string; marketplace: string; stats: string; support: string; invite: string };

export const SIDE_MENU_COPY: Record<Lang, SideMenuExtraCopy> = localized({
  he: { more: "עוד", marketplace: "מרקטפלייס", stats: "סטטיסטיקות", support: "עזרה ותמיכה", invite: "הזמנת חברים" },
  en: { more: "More", marketplace: "Marketplace", stats: "Stats", support: "Help & support", invite: "Invite friends" },
  ar: { more: "المزيد", marketplace: "السوق", stats: "الإحصاءات", support: "المساعدة والدعم", invite: "ادعُ أصدقاءك" },
  ru: { more: "Ещё", marketplace: "Маркет", stats: "Статистика", support: "Помощь и поддержка", invite: "Пригласить друзей" },
  es: { more: "Más", marketplace: "Marketplace", stats: "Estadísticas", support: "Ayuda y soporte", invite: "Invitar amigos" },
});
