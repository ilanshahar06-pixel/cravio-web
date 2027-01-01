import { describe, expect, it, vi, beforeEach } from "vitest";
const fake = vi.hoisted(() => ({
  row: null as null | { owner_id: string; cover_url: string; thumbnail_url: string },
  remove: vi.fn(async (_paths: string[]) => ({ error: null as null | { message: string } })),
  update: vi.fn((_value: unknown) => undefined),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: () => ({
    select: () => { const q = { eq: () => q, maybeSingle: async () => ({ data: fake.row, error: null }) }; return q; },
    update: (value: unknown) => { fake.update(value); const q = { eq: () => q, then: (resolve: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(resolve) }; return q; },
  }),
  storage: { from: () => ({ remove: fake.remove }) },
} }));
import { removeProjectArtOnUnpublish } from "./project-art.server";
describe("unpublished project art", () => {
  beforeEach(() => { vi.clearAllMocks(); fake.row = null; });
  it("removes the owner's public cover and thumbnail and clears their references", async () => {
    fake.row = { owner_id: "owner", cover_url: "https://example.com/storage/v1/object/public/covers/owner/cover.png", thumbnail_url: "https://example.com/storage/v1/object/public/covers/owner/thumb-project.jpg" };
    await removeProjectArtOnUnpublish("project", "owner");
    expect(fake.remove).toHaveBeenCalledWith(["owner/cover.png", "owner/thumb-project.jpg"]);
    expect(fake.update).toHaveBeenCalledWith({ cover_url: null, thumbnail_url: null });
  });
  it("never deletes images belonging to another creator", async () => {
    fake.row = { owner_id: "owner", cover_url: "https://example.com/storage/v1/object/public/covers/other/cover.png", thumbnail_url: "https://example.com/storage/v1/object/public/covers/other/thumb-project.jpg" };
    await removeProjectArtOnUnpublish("project", "owner");
    expect(fake.remove).not.toHaveBeenCalled();
    expect(fake.update).toHaveBeenCalledWith({ cover_url: null, thumbnail_url: null });
  });
});
