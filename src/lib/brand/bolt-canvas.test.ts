import { describe, expect, it } from "vitest";
import { BOLT_BOX, boltWidth, drawBolt } from "./bolt-canvas";
import { BOLT_NODES, BOLT_TRACES } from "@/components/brand/CravioBolt";

function fakeCtx() {
  const calls: string[] = [];
  const ctx = {
    globalAlpha: 1, strokeStyle: "", lineWidth: 1, lineCap: "butt", lineJoin: "miter",
    save: () => calls.push("save"), restore: () => calls.push("restore"),
    translate: (x: number, y: number) => calls.push(`translate ${x.toFixed(1)} ${y.toFixed(1)}`),
    scale: (a: number) => calls.push(`scale ${a.toFixed(3)}`),
    stroke: () => calls.push("stroke"), beginPath: () => {}, arc: () => {},
  };
  return { ctx, calls };
}

describe("drawBolt", () => {
  it("keeps the bolt's proportions", () => {
    expect(boltWidth(BOLT_BOX.h)).toBe(BOLT_BOX.w);
    expect(boltWidth(94)).toBeCloseTo(58);
  });

  it("puts the bolt's top-left exactly where asked, at the asked height", () => {
    const { ctx, calls } = fakeCtx();
    drawBolt(ctx as never, 100, 50, 94, { color: "#fff", alpha: 0.3, makePath: () => ({}) as Path2D });
    expect(calls).toContain("scale 0.100");
    expect(calls).toContain(`translate ${(100 - 6).toFixed(1)} ${(50 - 4).toFixed(1)}`);
    expect(ctx.globalAlpha).toBe(0.3);
    expect(calls.filter((c) => c === "stroke")).toHaveLength(1 + BOLT_TRACES.length + BOLT_NODES.length);
    expect(calls[0]).toBe("save");
    expect(calls.at(-1)).toBe("restore");
  });
});
