import { describe, expect, test } from "bun:test";
import { createDragDepth, createDropRegistry, dragHasFiles } from "./file-drop";

describe("window file drop", () => {
  test("only drags that carry files count", () => {
    expect(dragHasFiles(["text/plain", "Files"])).toBe(true);
    expect(dragHasFiles(["text/uri-list"])).toBe(false);
    expect(dragHasFiles(null)).toBe(false);
  });

  test("the newest enabled screen receives the drop", () => {
    const r = createDropRegistry();
    const got: string[] = [];
    let sheetOpen = true;
    const offBuilder = r.add(() => true, () => got.push("builder"));
    const offSheet = r.add(() => sheetOpen, () => got.push("sheet"));
    r.active()!.onFiles([]);
    sheetOpen = false;
    r.active()!.onFiles([]);
    expect(got).toEqual(["sheet", "builder"]);
    offSheet();
    offBuilder();
    expect(r.active()).toBeNull();
    expect(r.size()).toBe(0);
  });

  test("the overlay stays while the drag moves between children", () => {
    const d = createDragDepth();
    expect(d.enter()).toBe(true);
    expect(d.enter()).toBe(true);
    expect(d.leave()).toBe(true);
    expect(d.leave()).toBe(false);
    expect(d.leave()).toBe(false);
    d.enter();
    d.reset();
    expect(d.leave()).toBe(false);
  });
});
