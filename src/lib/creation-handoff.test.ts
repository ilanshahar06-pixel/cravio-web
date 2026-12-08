import { describe, expect, it } from "bun:test";
import { saveCreationHandoff, takeCreationHandoff, type CreationDraft } from "./creation-handoff";

function storage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

const draft: CreationDraft = {
  prompt: "בנה משחק חלל",
  attachments: [{ name: "reference.png", mime: "image/png", dataUrl: "data:image/png;base64,AAAA" }],
  tier: "fast",
};

describe("home creation handoff", () => {
  it("starts the builder with the exact prompt and attachments", () => {
    const store = storage();
    saveCreationHandoff("project-prompt", draft, store);
    expect(takeCreationHandoff("project-prompt", store)).toEqual(draft);
  });

  it("consumes a draft once so a refresh cannot generate twice", () => {
    const store = storage();
    saveCreationHandoff("project-once", draft, store);
    expect(takeCreationHandoff("project-once", store)).toEqual(draft);
    expect(takeCreationHandoff("project-once", store)).toBeNull();
  });

  it("supports attachment-only creations", () => {
    const store = storage();
    const filesOnly = { ...draft, prompt: "" };
    saveCreationHandoff("project-files", filesOnly, store);
    expect(takeCreationHandoff("project-files", store)?.attachments).toHaveLength(1);
    expect(takeCreationHandoff("project-files", store)).toBeNull();
  });
});
