import { describe, expect, test } from "bun:test";
import {
  MAX_ADVISORY_MESSAGES,
  MAX_BUILD_PROMPT,
  buildPromptFromChat,
  loadAdvisoryChat,
  messagesForRequest,
  projectNameFromChat,
  saveAdvisoryChat,
  type AdvisoryMsg,
} from "./advisory-chat";

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  };
}

describe("advisory chat", () => {
  test("build prompt joins the first request and the latest plan", () => {
    const msgs: AdvisoryMsg[] = [
      { role: "user", content: " A space game " },
      { role: "assistant", content: "Plan A" },
      { role: "user", content: "Add bosses" },
      { role: "assistant", content: "Plan B with bosses" },
    ];
    expect(buildPromptFromChat(msgs)).toBe("A space game\n\n---\nPlan B with bosses");
  });

  test("build prompt fits the builder limit", () => {
    const msgs: AdvisoryMsg[] = [
      { role: "user", content: "x" },
      { role: "assistant", content: "y".repeat(MAX_BUILD_PROMPT * 2) },
    ];
    expect(buildPromptFromChat(msgs).length).toBeLessThanOrEqual(MAX_BUILD_PROMPT);
  });

  test("request keeps recent messages and starts with a user turn", () => {
    const msgs: AdvisoryMsg[] = Array.from({ length: 45 }, (_, i) => ({
      role: i % 2 ? "assistant" : "user",
      content: `m${i}`,
    }));
    const sent = messagesForRequest(msgs);
    expect(sent.length).toBeLessThanOrEqual(MAX_ADVISORY_MESSAGES);
    expect(sent[0]?.role).toBe("user");
    expect(sent.at(-1)?.content).toBe("m44");
  });

  test("storage round-trips and ignores bad data", () => {
    const s = memoryStorage();
    saveAdvisoryChat([{ role: "user", content: "hi" }], s);
    expect(loadAdvisoryChat(s)).toEqual([{ role: "user", content: "hi" }]);
    s.setItem("cravio_advisory_chat", "{broken");
    expect(loadAdvisoryChat(s)).toEqual([]);
    saveAdvisoryChat([], s);
    expect(s.getItem("cravio_advisory_chat")).toBeNull();
  });

  test("project name comes from the first request", () => {
    expect(projectNameFromChat([{ role: "user", content: "  Neon\n racer " }])).toBe("Neon racer");
    expect(projectNameFromChat([])).toBeUndefined();
  });
});
