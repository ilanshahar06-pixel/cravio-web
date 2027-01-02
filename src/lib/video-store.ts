// The videos attached to messages, kept on this device so they can be watched again from the chat.
// A video is never uploaded: the message carries only an id, and the file itself stays in the
// browser's own database (and in memory for this visit, when that database isn't available).

const DB = "cravio-videos";
const STORE = "videos";
/** The newest videos stay, up to this much in all; older ones give way. */
export const MAX_STORED_VIDEOS = 12;
export const MAX_STORED_VIDEO_BYTES = 1024 * 1024 * 1024;

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isVideoId = (id: unknown): id is string => typeof id === "string" && ID.test(id);

export type StoredVideo = { id: string; file: Blob; size: number; at: number };
const memory = new Map<string, Blob>();

/** Which stored videos to delete: everything past the newest ones that fit. The newest always stays. */
export function videosToDrop(list: ReadonlyArray<Omit<StoredVideo, "file">>, max = MAX_STORED_VIDEOS, bytes = MAX_STORED_VIDEO_BYTES): string[] {
  let size = 0;
  let count = 0;
  return [...list]
    .sort((a, b) => b.at - a.at)
    .filter((v, i) => {
      if (i > 0 && (count >= max || size + v.size > bytes)) return true;
      count++;
      size += v.size;
      return false;
    })
    .map((v) => v.id);
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      // Sizes and dates are kept apart from the files, so tidying up never loads a video.
      r.result.createObjectStore(STORE);
      r.result.createObjectStore("info", { keyPath: "id" });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(new Error("blocked"));
  });
}

/** Runs one transaction; resolves with the request's result once everything is written. */
async function run<T>(mode: IDBTransactionMode, work: (files: IDBObjectStore, info: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction([STORE, "info"], mode);
      const req = work(tx.objectStore(STORE), tx.objectStore("info"));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Keeps a video and returns its id. Saving goes on in the background and never fails the message. */
export function keepVideo(file: Blob): string {
  const id = crypto.randomUUID();
  memory.set(id, file);
  void save(id, file);
  return id;
}

async function save(id: string, file: Blob) {
  try {
    const mine = { id, size: file.size, at: Date.now() };
    const list = await run("readonly", (_, info) => info.getAll() as IDBRequest<Omit<StoredVideo, "file">[]>);
    const drop = videosToDrop([...list, mine]);
    if (drop.length)
      await run("readwrite", (files, info) => {
        for (const old of drop) files.delete(old);
        return drop.map((old) => info.delete(old)).at(-1)!;
      });
    await run("readwrite", (files, info) => {
      files.put(file, id);
      return info.put(mine);
    });
  } catch {
    /* private window or no room: the video can still be watched during this visit */
  }
}

/** The video, or null when it isn't on this device (any more). */
export async function findVideo(id: string): Promise<Blob | null> {
  const here = memory.get(id);
  if (here) return here;
  try {
    const found = await run("readonly", (files) => files.get(id) as IDBRequest<Blob | undefined>);
    return found ?? null;
  } catch {
    return null;
  }
}

/** After signing out, the next person on this device must not find these videos. */
export async function forgetVideos(): Promise<void> {
  memory.clear();
  try {
    await run("readwrite", (files, info) => {
      files.clear();
      return info.clear();
    });
  } catch {
    /* nothing was stored */
  }
}
