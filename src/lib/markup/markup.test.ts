import { describe, expect, test } from "bun:test";
import {
  arrowHead,
  drawMark,
  fitSize,
  isMeaningful,
  markedName,
  markupNote,
  normRect,
  strokeFor,
  thin,
  type Ctx,
} from "./markup";
import { composePlannedPrompt, parsePlan, planSystem } from "./plan";
import { MARKUP_COPY, PLAN_COPY } from "./copy";

describe("markup geometry", () => {
  test("big images shrink to the max side, small ones stay", () => {
    expect(fitSize(4000, 2000)).toEqual({ w: 1600, h: 800 });
    expect(fitSize(800, 600)).toEqual({ w: 800, h: 600 });
    expect(fitSize(0, 10)).toEqual({ w: 1, h: 1 });
  });

  test("stroke width scales with the image", () => {
    expect(strokeFor(400, 300)).toBe(3);
    expect(strokeFor(1600, 900)).toBe(7);
  });

  test("rects normalize any drag direction", () => {
    expect(normRect({ x: 10, y: 50 }, { x: 0, y: 20 })).toEqual({ x: 0, y: 20, w: 10, h: 30 });
  });

  test("arrow head sits behind the tip, symmetric", () => {
    const [a, b] = arrowHead({ x: 0, y: 0 }, { x: 100, y: 0 }, 10);
    expect(a.x).toBeLessThan(100);
    expect(b.x).toBeCloseTo(a.x);
    expect(a.y).toBeCloseTo(-b.y);
  });

  test("thinning drops jitter but keeps the ends", () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 0.5, y: 0 },
      { x: 1, y: 0 },
      { x: 5, y: 0 },
      { x: 5.5, y: 0 },
    ];
    const out = thin(pts, 2);
    expect(out[0]).toEqual({ x: 0, y: 0 });
    expect(out[out.length - 1]).toEqual({ x: 5.5, y: 0 });
    expect(out.length).toBe(3);
  });

  test("slips are not marks", () => {
    expect(
      isMeaningful({
        kind: "rect",
        color: "#fff",
        width: 3,
        from: { x: 0, y: 0 },
        to: { x: 2, y: 2 },
      }),
    ).toBe(false);
    expect(
      isMeaningful({
        kind: "arrow",
        color: "#fff",
        width: 3,
        from: { x: 0, y: 0 },
        to: { x: 40, y: 2 },
      }),
    ).toBe(true);
    expect(
      isMeaningful({ kind: "text", color: "#fff", size: 20, at: { x: 0, y: 0 }, text: "  " }),
    ).toBe(false);
    expect(isMeaningful({ kind: "pen", color: "#fff", width: 3, points: [{ x: 0, y: 0 }] })).toBe(
      false,
    );
  });

  test("every mark kind draws without errors", () => {
    const calls: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : (...a: unknown[]) => calls.push(`${k}(${a.length})`)),
      set: (t, k: string, v) => ((t[k] = v), true),
    }) as unknown as Ctx;
    drawMark(ctx, {
      kind: "pen",
      color: "#f00",
      width: 4,
      points: [
        { x: 0, y: 0 },
        { x: 5, y: 5 },
        { x: 9, y: 2 },
      ],
    });
    drawMark(ctx, {
      kind: "circle",
      color: "#f00",
      width: 4,
      from: { x: 0, y: 0 },
      to: { x: 50, y: 30 },
    });
    drawMark(ctx, {
      kind: "rect",
      color: "#f00",
      width: 4,
      from: { x: 0, y: 0 },
      to: { x: 50, y: 30 },
    });
    drawMark(ctx, {
      kind: "arrow",
      color: "#f00",
      width: 4,
      from: { x: 0, y: 0 },
      to: { x: 50, y: 30 },
    });
    drawMark(ctx, { kind: "text", color: "#f00", size: 24, at: { x: 3, y: 3 }, text: "bigger" });
    expect(calls).toContain("ellipse(7)");
    expect(calls).toContain("rect(4)");
    expect(calls).toContain("fill(0)");
    expect(calls).toContain("fillText(3)");
    expect(calls.filter((c) => c === "save(0)").length).toBe(
      calls.filter((c) => c === "restore(0)").length,
    );
  });

  test("marked copies get a clear name and a prompt note", () => {
    expect(markedName("screen.png")).toBe("marked-screen.jpg");
    expect(markedName("marked-screen.jpg")).toBe("marked-screen.jpg");
    expect(markedName("")).toBe("marked-image.jpg");
    expect(markupNote("he")).toContain("סימנתי");
    expect(markupNote("xx")).toContain("marked");
  });
});

describe("plan first", () => {
  test("reads a fenced plan and trims it", () => {
    const plan = parsePlan(
      '```json\n{"steps":["Design the board","Add the rules","Polish & sound"],"questions":[{"q":"Style?","options":["Neon","Retro","Neon"]},{"q":"Players?","options":["1"]}]}\n```',
    );
    expect(plan?.steps).toHaveLength(3);
    expect(plan?.questions).toEqual([{ q: "Style?", options: ["Neon", "Retro"] }]);
  });

  test("rejects broken or empty plans", () => {
    expect(parsePlan("no json here")).toBeNull();
    expect(parsePlan('{"steps":["only one"]}')).toBeNull();
    expect(parsePlan("{bad json}")).toBeNull();
  });

  test("caps steps and questions", () => {
    const plan = parsePlan(
      JSON.stringify({
        steps: ["a", "b", "c", "d"],
        questions: Array.from({ length: 5 }, (_, i) => ({
          question: `q${i}`,
          options: ["x", "y", "z", "w", "v"],
        })),
      }),
    );
    expect(plan?.steps).toEqual(["a", "b", "c"]);
    expect(plan?.questions).toHaveLength(3);
    expect(plan?.questions[0].options).toHaveLength(4);
  });

  test("the approved prompt carries the plan and the picked answers", () => {
    const out = composePlannedPrompt(
      "A snake game",
      {
        steps: ["Grid", "Snake", "Score"],
        questions: [
          { q: "Style?", options: ["Neon", "Retro"] },
          { q: "Sound?", options: ["Yes", "No"] },
        ],
      },
      { 0: "Neon" },
      PLAN_COPY.en,
    );
    expect(out).toBe(
      "A snake game\n\nApproved plan:\n1. Grid\n2. Snake\n3. Score\n\nAnswers:\n- Style? → Neon",
    );
  });

  test("the planner answers in the person's language", () => {
    expect(planSystem("he")).toContain("Hebrew");
    expect(planSystem("es")).toContain("Spanish");
  });
});

describe("markup and plan copy", () => {
  test("all five languages have every string", () => {
    for (const table of [MARKUP_COPY, PLAN_COPY] as const) {
      const keys = Object.keys(table.en).sort();
      for (const lang of ["he", "en", "ar", "ru", "es"] as const)
        expect(Object.keys(table[lang]).sort()).toEqual(keys);
    }
    expect(MARKUP_COPY.he.button).toBe("✏️ צייר וסמן");
    expect(MARKUP_COPY.he.save).toBe("שמור וצרף");
    expect(PLAN_COPY.he.approve).toBe("🚀 אשר והתחל לבנות!");
  });
});
