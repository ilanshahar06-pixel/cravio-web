// The builder's project menu (on the creation's name): three short groups instead of one long list.
// The top bar keeps only back, name, kind, chat, view/code, live voice and share & publish; the rest
// lives here.
import type { Lang } from "@/lib/i18n";
import { localized } from "@/lib/langs";

export type ProjectMenuGroup = "project" | "tools" | "export";
export type ProjectMenuId =
  | "rename" | "details" | "time" | "rules" | "screens"
  | "hub" | "tools" | "learn" | "brand"
  | "teaser" | "native";

export const PROJECT_MENU_GROUPS: Record<ProjectMenuGroup, ProjectMenuId[]> = {
  project: ["rename", "details", "time", "rules", "screens"],
  // The toolbox holds "Make it alive" too: one item for both.
  tools: ["hub", "tools", "learn", "brand"],
  export: ["teaser", "native"],
};

/** Which items to show, grouped and in order. The screen map is for web creations with code only. */
export function projectMenuLayout(o: { screens: boolean }): { group: ProjectMenuGroup; ids: ProjectMenuId[] }[] {
  return (Object.keys(PROJECT_MENU_GROUPS) as ProjectMenuGroup[])
    .map((group) => ({ group, ids: PROJECT_MENU_GROUPS[group].filter((id) => id !== "screens" || o.screens) }))
    .filter((g) => g.ids.length > 0);
}

export type ProjectMenuCopy = { groups: Record<ProjectMenuGroup, string>; shareToEdit: string };

export const PROJECT_MENU_COPY: Record<Lang, ProjectMenuCopy> = localized({
  he: { groups: { project: "פרויקט", tools: "כלים", export: "ייצוא" }, shareToEdit: "שתף לעריכה משותפת" },
  en: { groups: { project: "Project", tools: "Tools", export: "Export" }, shareToEdit: "Share to edit together" },
  ar: { groups: { project: "المشروع", tools: "الأدوات", export: "التصدير" }, shareToEdit: "شارك للتعديل معًا" },
  ru: { groups: { project: "Проект", tools: "Инструменты", export: "Экспорт" }, shareToEdit: "Пригласить к совместной правке" },
  es: { groups: { project: "Proyecto", tools: "Herramientas", export: "Exportar" }, shareToEdit: "Compartir para editar juntos" },
});
