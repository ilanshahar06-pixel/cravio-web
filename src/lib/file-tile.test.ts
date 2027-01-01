import { describe, expect, it } from "vitest";
import { fileExt, fileKind, fileLabel } from "./file-tile";

describe("file tiles", () => {
  it("reads the extension", () => {
    expect(fileExt("Report.Final.PDF")).toBe("pdf");
    expect(fileExt("folder/notes")).toBe("");
    expect(fileExt(".env")).toBe("");
    expect(fileExt("trailing.")).toBe("");
  });

  it("picks the kind from the type first, then the name", () => {
    expect(fileKind("x.bin", "image/png")).toBe("image");
    expect(fileKind("logo.svg", "image/svg+xml")).toBe("code");
    expect(fileKind("clip", "video/mp4")).toBe("video");
    expect(fileKind("a.pdf")).toBe("pdf");
    expect(fileKind("site.zip", "application/x-zip-compressed")).toBe("archive");
    expect(fileKind("data.csv", "text/csv")).toBe("sheet");
    expect(fileKind("App.tsx")).toBe("code");
    expect(fileKind("readme", "text/plain")).toBe("text");
    expect(fileKind("mystery.xyz")).toBe("other");
  });

  it("labels with a short extension", () => {
    expect(fileLabel("a.json")).toBe("JSON");
    expect(fileLabel("a.markdown")).toBe("MARK");
    expect(fileLabel("noext")).toBe("FILE");
    expect(fileLabel("weird.ü")).toBe("FILE");
  });
});
