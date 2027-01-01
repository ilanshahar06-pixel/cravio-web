import { describe, expect, test } from "bun:test";
import { CHAT_IMAGE_COPY, capChatImages, cleanChatImages, readChatImages } from "./chat-images";
import { chatFilesOf, readChatFiles } from "./chat-images";

const img = (n: number, size = 10) => ({
  name: `p${n}.jpg`,
  mime: "image/jpeg",
  dataUrl: "data:image/jpeg;base64," + "A".repeat(size),
});

describe("chat images", () => {
  test("only real image data URLs are kept", () => {
    expect(
      cleanChatImages([
        img(1),
        { name: "x", mime: "text/html", dataUrl: "data:text/html;base64,AAAA" },
        { name: "y", mime: "image/png", dataUrl: "javascript:alert(1)" },
        { name: "z", mime: "image/png", dataUrl: "https://evil.example/a.png" },
        null,
      ]),
    ).toEqual([img(1)]);
  });
  test("at most six per message", () => {
    expect(cleanChatImages(Array.from({ length: 9 }, (_, i) => img(i))).length).toBe(6);
  });
  test("over budget, the oldest pictures give way and keep their names", () => {
    const chat = [
      { role: "user", content: "old", attachments: [img(1, 60)] },
      { role: "assistant", content: "ok" },
      { role: "user", content: "new", attachments: [img(2, 60)] },
    ];
    const out = capChatImages(chat, 100);
    expect(readChatImages(out[2]).length).toBe(1);
    expect(readChatImages(out[0]).length).toBe(0);
    expect((out[0] as { attachmentNames?: string[] }).attachmentNames).toEqual(["p1.jpg"]);
    expect(out[1]).toEqual({ role: "assistant", content: "ok" });
  });
  test("every language has every label", () => {
    const keys = Object.keys(CHAT_IMAGE_COPY.he).sort();
    for (const l of ["en", "ar", "ru", "es"] as const)
      expect(Object.keys(CHAT_IMAGE_COPY[l]).sort()).toEqual(keys);
    expect(CHAT_IMAGE_COPY.he.reuse).toBe("השתמש שוב בתמונה");
    expect(CHAT_IMAGE_COPY.he.attachAgain).toBe("צרף שוב לכתיבה");
    expect(CHAT_IMAGE_COPY.en.view).toBe("View full image");
  });
});

describe("chat files", () => {
  test("keeps only names and types of files that are not pictures", () => {
    const files = chatFilesOf([
      { name: "shot.png", mime: "image/png" },
      { name: " App.tsx ", mime: "text/plain" },
      { name: "logo.svg", mime: "image/svg+xml" },
      { name: "", mime: "application/pdf" },
    ]);
    expect(files).toEqual([
      { name: "App.tsx", mime: "text/plain" },
      { name: "logo.svg", mime: "image/svg+xml" },
      { name: "file", mime: "application/pdf" },
    ]);
    expect(JSON.stringify(files)).not.toContain("dataUrl");
  });

  test("reads stored files and pictures whose thumbnail was dropped", () => {
    expect(readChatFiles({ files: [{ name: "a.zip", mime: "application/zip" }, 5, null], attachmentNames: ["old.png", 3] })).toEqual([
      { name: "a.zip", mime: "application/zip" },
      { name: "old.png", mime: "image/*" },
    ]);
    expect(readChatFiles(null)).toEqual([]);
    expect(readChatFiles({ files: "nope" })).toEqual([]);
  });
});
