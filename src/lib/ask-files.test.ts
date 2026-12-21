import { describe, expect, test } from "bun:test";
import { askFiles } from "./ask-files";

describe("askFiles", () => {
  test("images keep their bytes, text files become text, at most four", () => {
    const text = `data:text/plain;base64,${Buffer.from("שלום").toString("base64")}`;
    const out = askFiles([
      { name: "a.png", mime: "image/png", dataUrl: "data:image/png;base64,AAA=" },
      { name: "n.txt", mime: "text/plain", dataUrl: text },
      ...Array.from({ length: 4 }, (_, i) => ({ name: `${i}.png`, mime: "image/png", dataUrl: "data:image/png;base64,B" })),
    ]);
    expect(out).toHaveLength(4);
    expect(out[0]).toEqual({ name: "a.png", kind: "image", mediaType: "image/png", data: "AAA=" });
    expect(out[1]).toEqual({ name: "n.txt", kind: "text", mediaType: "text/plain", text: "שלום" });
  });
});
