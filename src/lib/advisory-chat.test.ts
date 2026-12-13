import { describe, expect, test } from "bun:test";
import {
  MAX_ADVISORY_MESSAGES,
  loadAdvisoryChat,
  messagesForRequest,
  saveAdvisoryChat,
  splitAdvisoryTitle,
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

  test("title line is split from the reply", () => {
    expect(splitAdvisoryTitle("CRAVIO_TITLE: **Space trip** ideas\n\nHello")).toEqual({
      title: "Space trip ideas",
      reply: "Hello",
    });
    expect(splitAdvisoryTitle("Just an answer")).toEqual({ reply: "Just an answer" });
  });
});
