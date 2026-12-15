import { describe, expect, test } from "bun:test";
import { continueList } from "./list-continuation";

const at = (v: string) => continueList(v, v.length);

describe("list continuation", () => {
  test("numbered lists count up, with the same marker", () => {
    expect(at("1. milk")).toEqual({ value: "1. milk\n2. ", caret: 11 });
    expect(at("intro\n9) eggs")?.value).toBe("intro\n9) eggs\n10) ");
  });

  test("bullets repeat, keeping the indent", () => {
    expect(at("- a")?.value).toBe("- a\n- ");
    expect(at("• בית")?.value).toBe("• בית\n• ");
    expect(at("  * nested")?.value).toBe("  * nested\n  * ");
  });

  test("Enter on an empty item ends the list", () => {
    expect(at("1. a\n2. ")).toEqual({ value: "1. a\n", caret: 5 });
    expect(at("- a\n- ")).toEqual({ value: "- a\n", caret: 4 });
  });

  test("Enter in the middle of an item splits it", () => {
    const v = "- applepie";
    expect(continueList(v, 7)).toEqual({ value: "- apple\n- pie", caret: 10 });
  });

  test("plain lines and the marker itself are left alone", () => {
    expect(at("hello")).toBeNull();
    expect(at("1.5 kg")).toBeNull();
    expect(at("-not a bullet")).toBeNull();
    expect(continueList("- a", 1)).toBeNull();
    expect(continueList("- a\n- b", 2, 6)).toBeNull();
  });
});
