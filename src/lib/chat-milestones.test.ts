import { describe, expect, test } from "bun:test";
import { extractMilestones, shortLabel } from "./chat-milestones";

describe("chat milestones", () => {
  test("start, questions and builds; plain answers are skipped", () => {
    const out = extractMilestones([
      { role: "user", content: "Build me a jumping cat game" },
      { role: "assistant", content: "🎨 Built a cat game with levels." },
      { role: "user", content: "**Make** the clouds pink and add a score" },
      { role: "assistant", content: "Sure, here is how…" },
      { role: "assistant", content: "🛠️ Fixed two errors." },
      { role: "user", content: "", files: [{ name: "shot.png" }] },
    ]);
    expect(out).toEqual([
      { index: 0, kind: "start", text: "" },
      { index: 1, kind: "build", text: "" },
      { index: 2, kind: "prompt", text: "Make the clouds pink and" },
      { index: 4, kind: "fix", text: "" },
      { index: 5, kind: "prompt", text: "shot.png" },
    ]);
  });

  test("long chats keep the first and last and stay within the limit", () => {
    const messages = Array.from({ length: 40 }, (_, i) => ({
      role: (i % 2 === 0 ? "user" : "assistant") as "user" | "assistant",
      content: `question ${i}`,
    }));
    const out = extractMilestones(messages, 8);
    expect(out.length).toBe(8);
    expect(out[0]?.index).toBe(0);
    expect(out.at(-1)?.index).toBe(38);
  });

  test("labels are short", () => {
    expect(shortLabel("one two three four five six")).toBe("one two three four five");
    expect(shortLabel("a".repeat(50)).length).toBe(33);
  });
});
