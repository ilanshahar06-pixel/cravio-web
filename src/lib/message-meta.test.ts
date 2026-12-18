import { expect, test } from "bun:test";
import {
  forStorage,
  loadConversations,
  saveConversations,
  type AdvisoryConversation,
} from "./advisory-chat";
import { forUpload } from "./chat-sync";
import { cleanMeta, formatDuration } from "./quick/messages";

const memory = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
};

const convo: AdvisoryConversation = {
  id: "c1",
  title: "t",
  updatedAt: 1,
  messages: [
    { role: "user", content: "hi" },
    { role: "assistant", content: "hello", meta: { ms: 2400, credits: 0 } },
  ],
};

test("work time and credits survive the device and the cloud", () => {
  expect(forStorage(convo.messages[1]!).meta).toEqual({ ms: 2400, credits: 0 });
  expect(forUpload(convo).messages[1]).toMatchObject({ meta: { ms: 2400, credits: 0 } });
  const store = memory();
  saveConversations("u1", [convo], store);
  expect(loadConversations("u1", store)[0]?.messages[1]?.meta).toEqual({ ms: 2400, credits: 0 });
});

test("details show real numbers", () => {
  expect(formatDuration(cleanMeta({ ms: 2400 })?.ms)).not.toBeNull();
  expect(cleanMeta({ ms: -1, credits: "x" })).toBeUndefined();
  expect(cleanMeta({ ms: 1500.6, credits: 2 })).toEqual({ ms: 1501, credits: 2 });
});
