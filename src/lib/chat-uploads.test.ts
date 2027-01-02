import { describe, expect, test, vi } from "vitest";
import { readFileSync } from "node:fs";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import type { ModelMessage } from "ai";
import { streamText } from "ai";
import {
  CHAT_UPLOADS_BUCKET, MAX_UPLOAD_PDF_BYTES, UPLOAD_COPY, UPLOAD_TTL_MS, isOwnUploadPath, isUploadPath, looksLikePdf,
  readUploadError, staleUploads, uploadErrorMessage, uploadErrorText, uploadPath, uploadProblem, uploadProblemText,
} from "./chat-uploads";
import { uploadLargePdf, type UploadClient } from "./chat-uploads-send";
import { linkAdvisoryFiles, linkAttachments, removeUploads, type SigningClient } from "./chat-uploads.server";
import { hasLinkedPdf, withInlinePdfs } from "./ai/linked-pdf";
import { planAttempts } from "./ai/key-pools";
import { aiAttempts } from "./ai/providers.server";
import { attachmentParts } from "./attachment-parts";
import { advisoryUserParts, forStorage, messagesForRequest, sanitizeAdvisoryRequest } from "./advisory-chat";
import { askFiles } from "./ask-files";

const ME = "aaaaaaaa-0000-4000-8000-000000000001";
const OTHER = "bbbbbbbb-0000-4000-8000-000000000002";
const FILE = "33333333-0000-4000-8000-000000000003";
const mine = uploadPath(ME, FILE);
const link = (p: string) => `https://db.test/storage/v1/object/sign/chat-uploads/${p}?token=t`;
const sql = readFileSync(new URL("../../supabase/migrations/20270101120000_chat_uploads_bucket.sql", import.meta.url), "utf8");

describe("upload paths", () => {
  test("only the person's own folder is accepted", () => {
    expect(isOwnUploadPath(mine, ME)).toBe(true);
    expect(isOwnUploadPath(uploadPath(ME), ME)).toBe(true);
    for (const bad of [uploadPath(OTHER, FILE), `${ME}/../${OTHER}/${FILE}.pdf`, `${ME}/deep/${FILE}.pdf`, `${ME}/${FILE}.exe`, `/${mine}`, `${mine}\n`, "https://evil.test/a.pdf", "", null, 7])
      expect(isOwnUploadPath(bad, ME)).toBe(false);
    expect(isOwnUploadPath(mine, "")).toBe(false);
    expect(isUploadPath(uploadPath(OTHER, FILE))).toBe(true);
  });

  test("the limits match the bucket", () => {
    expect(sql).toContain(`'${CHAT_UPLOADS_BUCKET}', false, ${MAX_UPLOAD_PDF_BYTES}`);
    const policy = sql.match(/name ~ '([^']+)'/)![1]!;
    expect(new RegExp(policy).test(uploadPath(ME))).toBe(true);
  });

  test("only files older than a day are cleared", () => {
    const now = Date.parse("2027-01-02T12:00:00Z");
    const at = (ms: number) => new Date(now - ms).toISOString();
    expect(staleUploads(ME, [
      { name: `${FILE}.pdf`, created_at: at(UPLOAD_TTL_MS + 1000) },
      { name: `${OTHER}.pdf`, created_at: at(1000) },
      { name: "folder", created_at: null },
      { name: "odd.pdf", created_at: at(UPLOAD_TTL_MS * 3) },
    ], now)).toEqual([mine]);
  });
});

function client(error: unknown = null, signedIn = true) {
  const calls: { path: string; type: string }[] = [];
  const removed: string[][] = [];
  const c: UploadClient = {
    auth: { getSession: async () => ({ data: { session: signedIn ? { user: { id: ME } } : null } }) },
    storage: {
      from: (bucket) => {
        expect(bucket).toBe(CHAT_UPLOADS_BUCKET);
        return {
          upload: async (path, _f, o) => { calls.push({ path, type: o.contentType }); return { error: error as never }; },
          list: async () => ({ data: [{ name: `${FILE}.pdf`, created_at: "2020-01-01T00:00:00Z" }], error: null }),
          remove: async (p) => { removed.push(p); },
        };
      },
    },
  };
  return { c, calls, removed };
}
const pdf = (size = 0) => {
  const f = new File(["%PDF-1.7 hello"], "book.pdf", { type: "application/pdf" });
  if (size) Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("uploading", () => {
  test("goes to the person's own folder, and old files are cleared", async () => {
    const { c, calls, removed } = client();
    const r = await uploadLargePdf(pdf(), c);
    expect(r.ok && isOwnUploadPath(r.path, ME)).toBe(true);
    expect(calls[0]!.type).toBe("application/pdf");
    await vi.waitFor(() => expect(removed).toEqual([[mine]]));
  });

  test("the bucket isn't there yet: a reason, not a crash", async () => {
    expect(await uploadLargePdf(pdf(), client({ message: "Bucket not found", statusCode: "404" }).c)).toEqual({ ok: false, problem: "not_ready" });
    expect(uploadProblem({ message: "new row violates row-level security policy", statusCode: "403" })).toBe("not_ready");
    expect(uploadProblem({ message: "The object exceeded the maximum allowed size", statusCode: "413" })).toBe("not_ready");
    expect(uploadProblem({ message: "jwt expired" })).toBe("sign_in");
    expect(uploadProblem({ message: "Failed to fetch" })).toBe("failed");
  });

  test("too big, not a PDF, and signed out never reach the storage", async () => {
    const a = client();
    expect(await uploadLargePdf(pdf(MAX_UPLOAD_PDF_BYTES + 1), a.c)).toEqual({ ok: false, problem: "too_big" });
    expect(await uploadLargePdf(new File(["MZ nope"], "x.pdf"), a.c)).toEqual({ ok: false, problem: "not_pdf" });
    expect(a.calls).toHaveLength(0);
    expect(await uploadLargePdf(pdf(), client(null, false).c)).toEqual({ ok: false, problem: "sign_in" });
  });

  test("a thrown network error is a reason too", async () => {
    const c = { ...client().c, auth: { getSession: async () => { throw new Error("offline"); } } };
    expect(await uploadLargePdf(pdf(), c)).toEqual({ ok: false, problem: "failed" });
  });
});

function signer(existing: string[]) {
  const asked: string[][] = [];
  const removed: string[][] = [];
  const c: SigningClient = {
    storage: { from: () => ({
      createSignedUrls: async (paths) => {
        asked.push(paths);
        return { data: paths.map((p) => (existing.includes(p) ? { path: p, signedUrl: link(p), error: null } : { path: null, signedUrl: "", error: "not found" })), error: null };
      },
      remove: async (p) => { removed.push(p); },
    }) },
  };
  return { c, asked, removed };
}

describe("links on the server", () => {
  const att = (path: string) => ({ name: "book.pdf", mime: "application/pdf", dataUrl: "", path });

  test("a build's own file becomes a link for the model", async () => {
    const out = await linkAttachments(signer([mine]).c, ME, [att(mine)]);
    expect(attachmentParts(out)).toEqual([{ type: "file", data: new URL(link(mine)), mediaType: "application/pdf", filename: "book.pdf" }]);
  });

  test("another person's file is never even asked for", async () => {
    const theirs = uploadPath(OTHER, FILE);
    const s = signer([theirs]);
    await expect(linkAttachments(s.c, ME, [att(theirs)])).rejects.toThrow("[cravio-upload:gone]");
    expect(s.asked).toEqual([]);
    await removeUploads(s.c, ME, [att(theirs)]);
    expect(s.removed).toEqual([]);
    await removeUploads(s.c, ME, [att(mine)]);
    expect(s.removed).toEqual([[mine]]);
  });

  test("messages without large PDFs are left alone", async () => {
    const list = [{ name: "a.txt", mime: "text/plain", dataUrl: "data:text/plain;base64,YQ==" }];
    expect(await linkAttachments(signer([]).c, ME, list)).toBe(list);
  });

  test("Advisory: a link the browser sends is dropped; only a path counts", async () => {
    const [m] = sanitizeAdvisoryRequest([{ role: "user", content: "read it", files: [{ name: "b.pdf", kind: "pdf", mediaType: "application/pdf", url: "https://evil.test/x.pdf", path: mine }] }]);
    expect(m!.files).toEqual([{ name: "b.pdf", kind: "pdf", mediaType: "application/pdf", path: mine }]);
    const [linked] = await linkAdvisoryFiles(signer([mine]).c, ME, [m!]);
    expect(advisoryUserParts(linked!)[1]).toEqual({ type: "file", data: new URL(link(mine)), mediaType: "application/pdf", filename: "b.pdf" });
    expect(JSON.stringify(forStorage(linked!))).not.toContain("token");
  });

  test("Advisory: an old file that is gone is only named; the latest one must be there", async () => {
    const file = { name: "b.pdf", kind: "pdf" as const, mediaType: "application/pdf", path: mine };
    const old = [{ role: "user" as const, content: "a", files: [file] }, { role: "user" as const, content: "b" }];
    const out = await linkAdvisoryFiles(signer([]).c, ME, old);
    expect(advisoryUserParts(out[0]!)).toEqual([{ type: "text", text: "a\n[Earlier attached: b.pdf]" }]);
    await expect(linkAdvisoryFiles(signer([]).c, ME, [old[0]!])).rejects.toThrow("gone");
    expect(messagesForRequest([old[0]!])[0]!.files![0]).toEqual(file);
  });

  test("the prompt bar's Ask keeps the path", () => {
    expect(askFiles([att(mine)])).toEqual([{ name: "book.pdf", kind: "pdf", mediaType: "application/pdf", path: mine }]);
  });
});

describe("sending the link to a model", () => {
  const messages = [{ role: "user", content: [{ type: "text", text: "hi" }, { type: "file", data: new URL(link(mine)), mediaType: "application/pdf", filename: "b.pdf" }] }] as unknown as ModelMessage[];
  const pools = { gemini: ["g"], groq: ["q"], openai: ["o"], gateway: "l" };

  test("models that open links come first, text-only ones are left out", () => {
    const order = planAttempts(pools, { purpose: "chat", gatewayModel: "m", linkedPdf: true }).map((p) => p.provider);
    expect(order[0]).toBe("gemini");
    expect(order).not.toContain("groq");
    expect(planAttempts(pools, { purpose: "chat", gatewayModel: "m" })[0]!.provider).toBe("groq");
    expect(hasLinkedPdf(messages)).toBe(true);
    expect(hasLinkedPdf([{ role: "user", content: "x" }])).toBe(false);
  });

  test("Gemini gets the link itself: the server downloads nothing", async () => {
    const seen: { url: string; body: string }[] = [];
    vi.stubGlobal("fetch", async (url: unknown, init?: RequestInit) => {
      seen.push({ url: String(url), body: String(init?.body ?? "") });
      return new Response("{}", { status: 500 });
    });
    try {
      const attempts = await aiAttempts(messages, { purpose: "chat", gatewayModel: "m", pools: { ...pools, groq: [], openai: [], gateway: null }, firstWordsMs: 4500 });
      expect(attempts[0]!.prepare).toBeUndefined();
      expect(attempts[0]!.firstWordsMs).toBe(60_000);
      expect(attempts.at(-1)!.prepare).toBeDefined();
      for await (const _ of streamText({ model: attempts[0]!.model, messages, maxRetries: 0, onError: () => {} }).fullStream) { /* drain */ }
    } finally {
      vi.unstubAllGlobals();
    }
    expect(seen).toHaveLength(1);
    expect(seen[0]!.url).toContain("generativelanguage.googleapis.com");
    expect(seen[0]!.body).toContain(`"fileUri":"${link(mine)}"`);
    expect(seen[0]!.body).not.toContain("inlineData");
  });

  test("other models get the bytes, up to a limit", async () => {
    const load = (async () => new Response("%PDF-1.7 body")) as unknown as typeof fetch;
    const out = await withInlinePdfs(messages, load);
    const part = (out[0]!.content as unknown as { data: Uint8Array }[])[1]!;
    expect(looksLikePdf(part.data)).toBe(true);
    await expect(withInlinePdfs(messages, load, 5)).rejects.toThrow("too large");
    await expect(withInlinePdfs(messages, (async () => new Response("x", { status: 404 })) as never)).rejects.toThrow("404");
  });
});

describe("texts", () => {
  test("every problem has a sentence in all five languages", () => {
    for (const lang of ["he", "en", "ar", "ru", "es"] as const) {
      expect(Object.keys(UPLOAD_COPY[lang]).sort()).toEqual(Object.keys(UPLOAD_COPY.en).sort());
      expect(uploadProblemText(lang, "not_ready", "a.pdf", 4)).toMatch(/a\.pdf.*4/);
      if (lang !== "en") expect(UPLOAD_COPY[lang].gone).not.toBe(UPLOAD_COPY.en.gone);
    }
    expect(uploadProblemText("he", "not_ready", "a.pdf", 4)).toContain("עד 4MB בינתיים");
  });

  test("tagged server errors are shown in the person's language", () => {
    expect(readUploadError(uploadErrorMessage("unread"))).toBe("unread");
    expect(uploadErrorText(`Error: ${uploadErrorMessage("gone")}`, "he")).toBe(UPLOAD_COPY.he.gone);
    expect(uploadErrorText("other", "he")).toBeNull();
  });
});
