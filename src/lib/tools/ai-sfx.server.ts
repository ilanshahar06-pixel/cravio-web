// Server only: makes a sound effect from a description with ElevenLabs and keeps it in the person's
// folder of the public "podcast-audio" bucket. The same description and length is made only once.
import {
  AI_SFX_BUCKET,
  aiSfxId,
  cleanPrompt,
  readSfxFileName,
  sfxErrorCode,
  sfxFileName,
  sfxHash,
  sfxRequest,
  type AiSfx,
} from "./ai-sfx";

async function store() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin.storage.from(AI_SFX_BUCKET);
}

function storageError(message: string): Error {
  return new Error(/bucket not found/i.test(message) ? "SFX_STORAGE_MISSING" : message);
}

/** The person's AI sounds, newest first. */
export async function listAiSfx(userId: string, limit = 60): Promise<AiSfx[]> {
  const bucket = await store();
  const folder = `${userId}/sfx`;
  const { data, error } = await bucket.list(folder, {
    limit,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) {
    if (/bucket not found/i.test(error.message)) return [];
    throw new Error(error.message);
  }
  return (data ?? []).flatMap((f) => {
    const parsed = readSfxFileName(f.name);
    if (!parsed) return [];
    return [{ id: aiSfxId(parsed.hash), prompt: parsed.prompt, url: bucket.getPublicUrl(`${folder}/${f.name}`).data.publicUrl }];
  });
}

/** An English version of the description: the sound model follows English best. */
async function inEnglish(prompt: string): Promise<string> {
  if (!/[^\u0000-\u024f]/.test(prompt)) return prompt;
  try {
    const { quickText } = await import("../ai-text.server");
    const out = await quickText(
      "You translate short sound effect descriptions into English. Answer with the translation only.",
      prompt,
    );
    const line = out.trim().split("\n")[0]?.replace(/^["']|["']$/g, "").trim();
    return line && line.length <= 400 ? line : prompt;
  } catch {
    return prompt;
  }
}

/**
 * Gives the stored sound for this description and length, or makes it. `pay` runs only when a new
 * sound is made, before the provider is called; `refund` if it then fails.
 */
export async function makeAiSfx(opts: {
  userId: string;
  prompt: string;
  seconds: number;
  pay: () => Promise<() => Promise<void>>;
  env?: { ELEVENLABS_API_KEY?: string };
  fetcher?: typeof fetch;
}): Promise<{ sfx: AiSfx; made: boolean }> {
  const prompt = cleanPrompt(opts.prompt);
  if (prompt.length < 2) throw new Error("SFX_FAILED");
  const key = (opts.env ?? process.env).ELEVENLABS_API_KEY;
  if (!key) throw new Error("SFX_NO_PROVIDER");
  const hash = await sfxHash(prompt, opts.seconds);
  const bucket = await store();
  const folder = `${opts.userId}/sfx`;
  const name = sfxFileName(hash, prompt);
  const path = `${folder}/${name}`;
  const sfx: AiSfx = { id: aiSfxId(hash), prompt, url: bucket.getPublicUrl(path).data.publicUrl };

  const { data: found, error: listError } = await bucket.list(folder, { search: `${hash}~`, limit: 1 });
  if (listError) throw storageError(listError.message);
  if (found?.some((f) => f.name === name)) return { sfx, made: false };

  const refund = await opts.pay();
  try {
    const req = sfxRequest(await inEnglish(prompt), key, opts.seconds);
    const res = await (opts.fetcher ?? fetch)(req.url, req.init);
    if (!res.ok) throw new Error(sfxErrorCode(res.status));
    const mp3 = new Uint8Array(await res.arrayBuffer());
    if (mp3.byteLength < 200) throw new Error("SFX_FAILED");
    const { error } = await bucket.upload(path, mp3, {
      contentType: "audio/mpeg",
      upsert: true,
      cacheControl: "31536000",
    });
    if (error) throw storageError(error.message);
    return { sfx, made: true };
  } catch (e) {
    await refund();
    throw e;
  }
}
