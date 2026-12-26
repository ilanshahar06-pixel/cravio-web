import { describe, expect, test } from "vitest";
import { ORG_COPY, ORG_KEY, addFolder, defaultOrg, folderLabel, moveTo, organize, pruneOrg, readOrg, removeFolder, togglePin } from "./project-organization";

const P = (id: string, d: string, name = id) => ({ id, updated_at: d, name });
const items = [P("a", "2026-12-01", "Zeta"), P("b", "2026-12-20", "alpha"), P("c", "2026-12-10", "Beta 10"), P("d", "2026-12-05", "Beta 9")];
const nameOf = (p: { name: string }) => p.name;

describe("project organization", () => {
  test("defaults: three translated folders, pinned-first, grid", () => {
    const s = defaultOrg();
    expect(s.folders.map((f) => f.id)).toEqual(["games", "websites", "drafts"]);
    expect(folderLabel(s.folders[0]!, ORG_COPY.he)).toBe("משחקים");
    expect(folderLabel(s.folders[2]!, ORG_COPY.es)).toBe("Borradores");
    expect(s.sort).toBe("pinned-first");
  });
  test("pin, sort modes and pinned first", () => {
    let s = togglePin(defaultOrg(), "a");
    expect(organize(items, s, "all", nameOf).map((p) => p.id)).toEqual(["a", "b", "c", "d"]);
    expect(organize(items, { ...s, sort: "newest" }, "all", nameOf).map((p) => p.id)).toEqual(["b", "c", "d", "a"]);
    expect(organize(items, { ...s, sort: "oldest" }, "all", nameOf).map((p) => p.id)).toEqual(["a", "d", "c", "b"]);
    expect(organize(items, { ...s, sort: "name" }, "all", nameOf).map((p) => p.id)).toEqual(["b", "d", "c", "a"]);
    expect(organize(items, s, "pinned", nameOf).map((p) => p.id)).toEqual(["a"]);
    s = togglePin(s, "a");
    expect(s.pinned).toEqual([]);
  });
  test("folders: move, filter, add, remove", () => {
    let s = moveTo(defaultOrg(), "b", "games");
    s = moveTo(s, "c", "nope");
    expect(organize(items, s, "folder:games", nameOf).map((p) => p.id)).toEqual(["b"]);
    expect(s.assign.c).toBeUndefined();
    const r = addFolder(s, "  Client   work ", [], () => "fx");
    expect(r.problem).toBeNull();
    expect(r.state.folders.at(-1)).toEqual({ id: "fx", name: "Client work" });
    expect(addFolder(r.state, "client WORK").problem).toBe("duplicate");
    expect(addFolder(r.state, "Games", ["Games"]).problem).toBe("duplicate");
    expect(addFolder(r.state, "   ").problem).toBe("empty");
    s = moveTo(r.state, "a", "fx");
    s = removeFolder(s, "fx");
    expect(s.assign.a).toBeUndefined();
    let full = defaultOrg();
    for (let i = 0; i < 30; i++) full = addFolder(full, `F${i}`, [], () => `id${i}`).state;
    expect(full.folders).toHaveLength(20);
  });
  test("storage: round trip, garbage, pruning", () => {
    const m = new Map<string, string>();
    const store = { getItem: (k: string) => m.get(k) ?? null };
    expect(readOrg(store)).toEqual(defaultOrg());
    m.set(ORG_KEY, "{bad");
    expect(readOrg(store)).toEqual(defaultOrg());
    const s = moveTo(togglePin({ ...defaultOrg(), sort: "name", view: "list" }, "a"), "a", "drafts");
    m.set(ORG_KEY, JSON.stringify({ ...s, assign: { ...s.assign, x: "ghost" }, pinned: [...s.pinned, "<script>"] }));
    const back = readOrg(store);
    expect(back.sort).toBe("name");
    expect(back.view).toBe("list");
    expect(back.assign).toEqual({ a: "drafts" });
    expect(back.pinned).toEqual(["a"]);
    expect(pruneOrg(back, ["b"]).pinned).toEqual([]);
    expect(pruneOrg(back, ["a"])).toBe(back);
  });
});
