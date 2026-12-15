import { describe, expect, test } from "bun:test";
import { chatChanges, forUpload, mergeConversations } from "./chat-sync";
import type { AdvisoryConversation } from "./advisory-chat";

const conv = (id: string, updatedAt: number, text = id): AdvisoryConversation => ({
  id,
  title: id,
  updatedAt,
  messages: [{ role: "user", content: text }],
});

describe("chat sync", () => {
  test("first sync keeps and uploads everything this device has", () => {
    const { list, upload } = mergeConversations([conv("a", 10)], [conv("b", 20)], 0);
    expect(list.map((c) => c.id)).toEqual(["b", "a"]);
    expect(upload.map((c) => c.id)).toEqual(["a"]);
  });

  test("the newer copy wins", () => {
    const { list, upload } = mergeConversations(
      [conv("a", 30, "mine")],
      [conv("a", 20, "theirs")],
      25,
    );
    expect(list[0].messages[0].content).toBe("mine");
    expect(upload.map((c) => c.id)).toEqual(["a"]);
    const back = mergeConversations([conv("a", 10, "mine")], [conv("a", 20, "theirs")], 25);
    expect(back.list[0].messages[0].content).toBe("theirs");
    expect(back.upload).toEqual([]);
  });

  test("a chat deleted on another device goes away, a new local one stays", () => {
    const { list, upload } = mergeConversations([conv("old", 5), conv("new", 50)], [], 20);
    expect(list.map((c) => c.id)).toEqual(["new"]);
    expect(upload.map((c) => c.id)).toEqual(["new"]);
  });

  test("changes against what the account holds", () => {
    const known = new Map([
      ["a", 10],
      ["gone", 5],
    ]);
    const { upsert, remove } = chatChanges(known, [conv("a", 10), conv("b", 3), conv("c", 7)]);
    expect(upsert.map((c) => c.id)).toEqual(["b", "c"]);
    expect(remove).toEqual(["gone"]);
  });

  test("uploads leave file contents on the device", () => {
    const c: AdvisoryConversation = {
      id: "x",
      title: "t",
      updatedAt: 1,
      messages: [
        {
          role: "user",
          content: "hi",
          files: [
            {
              name: "a.png",
              kind: "image",
              mediaType: "image/png",
              data: "data:image/png;base64,AAAA",
            } as never,
          ],
        },
      ],
    };
    const up = forUpload(c);
    expect(JSON.stringify(up)).not.toContain("base64");
    expect(up.messages[0].files?.[0].name).toBe("a.png");
  });
});
