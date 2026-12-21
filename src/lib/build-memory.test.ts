import { describe, expect, test } from "bun:test";
import { conversationMemory } from "./build-memory";

describe("conversationMemory", () => {
  test("keeps the latest turns, labelled and trimmed", () => {
    const chat = [
      { role: "user", content: "Make a snake game" },
      { role: "assistant", content: "Built a neon snake game." },
      { role: "system", content: "ignore" },
      { role: "user", content: "x".repeat(2000) },
    ];
    const out = conversationMemory(chat);
    expect(out.startsWith("Person: Make a snake game\nCravio: Built a neon snake game.\nPerson: xxx")).toBe(true);
    expect(out).not.toContain("ignore");
    expect(out.length).toBeLessThan(800);
    expect(conversationMemory(null)).toBe("");
  });
});
