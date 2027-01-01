import { describe, expect, test } from "bun:test";
import { attachmentParts, decodeBase64Text } from "./attachment-parts";
import { utf8Base64 } from "./attach-file";

const text = (name: string, body: string, mime = "text/plain") => ({ name, mime, dataUrl: `data:${mime};base64,${utf8Base64(body)}` });

describe("attachment parts", () => {
  test("text is decoded as UTF-8, so Hebrew and emoji survive", () => {
    const [p] = attachmentParts([text("a.md", "שלום עולם ⚡")]);
    expect(p).toEqual({ type: "text", text: "Attached file (a.md):\nשלום עולם ⚡" });
  });

  test("pictures stay pictures and PDFs go as files", () => {
    const parts = attachmentParts([
      { name: "p.png", mime: "image/png", dataUrl: "data:image/png;base64,AAAA" },
      { name: "d.pdf", mime: "application/pdf", dataUrl: "data:application/pdf;base64,JVBERi0=" },
    ]);
    expect(parts[0]).toEqual({ type: "image", image: "data:image/png;base64,AAAA" });
    expect(parts[1]).toEqual({ type: "file", data: "JVBERi0=", mediaType: "application/pdf", filename: "d.pdf" });
  });

  test("an SVG is read as code, binary is named only", () => {
    const parts = attachmentParts([
      text("i.svg", "<svg/>", "image/svg+xml"),
      { name: "x.bin", mime: "application/octet-stream", dataUrl: "data:application/octet-stream;base64,AAECAw==" },
    ]);
    expect(parts[0]).toEqual({ type: "text", text: "Attached file (i.svg):\n<svg/>" });
    expect(parts[1]!.type === "text" && parts[1]!.text).toContain("not readable as text");
  });

  test("all text shares one budget", () => {
    const parts = attachmentParts([text("a.txt", "a".repeat(80)), text("b.txt", "b".repeat(80))], 100);
    const a = parts[0]!.type === "text" ? parts[0]!.text : "";
    const b = parts[1]!.type === "text" ? parts[1]!.text : "";
    expect(a).not.toContain("cut");
    expect(b).toContain("b".repeat(20));
    expect(b).not.toContain("b".repeat(21));
    expect(b).toContain("(cut: attachments too long)");
  });

  test("broken base64 is not text", () => {
    expect(decodeBase64Text("%%%")).toBeNull();
  });
});
