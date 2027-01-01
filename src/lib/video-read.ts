// Reads a whole video on the device: moments along all of it as labelled sheets, and everything
// said in it as timed text. The video file itself is never uploaded: only the sheets go with the
// message, and its sound goes to the transcriber in short pieces.
import {
  audioChunks, AUDIO_RATE, clock, isSilent, MAX_AUDIO_CHUNKS, MAX_VIDEO_AUDIO_BYTES, momentTimes,
  MOMENTS_PER_SHEET, sheetGrid, shiftStamps, videoNote, wavBytes, AUDIO_CHUNK_SECONDS, type VideoSound,
} from "./large-files";
import { mapLimit } from "./podcast/tts";

export type ReadVideo = { still: string; sheets: string[]; moments: number; duration: number; sound: VideoSound; note: string };

const waitFor = (el: HTMLMediaElement, ev: string, ms = 15000) =>
  new Promise<void>((resolve, reject) => {
    const done = (ok: boolean) => () => {
      clearTimeout(t);
      el.removeEventListener(ev, yes);
      el.removeEventListener("error", no);
      if (ok) resolve();
      else reject(new Error(`video ${ev}`));
    };
    const yes = done(true);
    const no = done(false);
    const t = setTimeout(no, ms);
    el.addEventListener(ev, yes);
    el.addEventListener("error", no);
  });

async function seek(video: HTMLVideoElement, to: number) {
  const done = waitFor(video, "seeked");
  video.currentTime = to;
  await done;
}

/** A browser recording has no length written in it: jumping far past its end reveals it. */
async function realDuration(video: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(video.duration)) return video.duration;
  const known = new Promise<void>((resolve) => {
    const t = setTimeout(resolve, 10_000);
    const check = () => {
      if (!Number.isFinite(video.duration)) return;
      clearTimeout(t);
      video.removeEventListener("durationchange", check);
      resolve();
    };
    video.addEventListener("durationchange", check);
  });
  await seek(video, 1e7).catch(() => {});
  await known;
  return Number.isFinite(video.duration) ? video.duration : video.currentTime;
}

async function readPictures(f: File, onProgress: (p: number) => void) {
  const url = URL.createObjectURL(f);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  try {
    const ready = waitFor(video, "loadedmetadata", 30_000);
    video.src = url;
    await ready;
    if (!video.videoWidth) throw new Error("no picture");
    const duration = await realDuration(video);
    const times = momentTimes(duration);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d")!;
    const sheets: string[] = [];
    let still = "";
    let moments = 0;
    for (let from = 0; from < times.length; from += MOMENTS_PER_SHEET) {
      const part = times.slice(from, from + MOMENTS_PER_SHEET);
      const g = sheetGrid(part.length, video.videoWidth, video.videoHeight);
      canvas.width = g.width;
      canvas.height = g.height;
      ctx.fillStyle = "#0b0716";
      ctx.fillRect(0, 0, g.width, g.height);
      const label = Math.max(16, Math.round(g.cellW / 16));
      ctx.font = `700 ${label}px system-ui, sans-serif`;
      ctx.textBaseline = "middle";
      for (const [i, at] of part.entries()) {
        try {
          await seek(video, at);
        } catch {
          continue;
        }
        const x = g.gap + (i % g.cols) * (g.cellW + g.gap);
        const y = g.gap + Math.floor(i / g.cols) * (g.cellH + g.gap);
        ctx.drawImage(video, x, y, g.cellW, g.cellH);
        const text = clock(at);
        ctx.fillStyle = "rgba(0,0,0,.6)";
        ctx.fillRect(x, y, ctx.measureText(text).width + label * 0.8, label * 1.6);
        ctx.fillStyle = "#fff";
        ctx.fillText(text, x + label * 0.4, y + label * 0.8);
        moments++;
        // The still: a large, sharp frame from early in the video.
        if (!still && (at >= 1 || from + i + 1 >= Math.min(3, times.length))) still = stillOf(video);
        onProgress((from + i + 1) / times.length);
      }
      sheets.push(canvas.toDataURL("image/jpeg", 0.72));
    }
    if (!moments) throw new Error("no moments");
    return { duration, sheets, still: still || stillOf(video), moments };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(url);
  }
}

function stillOf(video: HTMLVideoElement): string {
  const c = document.createElement("canvas");
  const k = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight));
  c.width = Math.round(video.videoWidth * k);
  c.height = Math.round(video.videoHeight * k);
  c.getContext("2d")!.drawImage(video, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}

function base64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function readSound(f: File, duration: number, onProgress: (p: number) => void): Promise<{ sound: VideoSound; transcript: string }> {
  if (f.size > MAX_VIDEO_AUDIO_BYTES) return { sound: "failed", transcript: "" };
  let mono: Float32Array;
  try {
    const audio = await new OfflineAudioContext(1, 1, AUDIO_RATE).decodeAudioData(await f.arrayBuffer());
    mono = audio.getChannelData(0);
    for (let ch = 1; ch < audio.numberOfChannels; ch++) {
      const other = audio.getChannelData(ch);
      for (let i = 0; i < mono.length; i++) mono[i] = mono[i]! + (other[i]! - mono[i]!) / (ch + 1);
    }
  } catch {
    // Browsers give the same error for "no soundtrack" and "can't decode it".
    return { sound: "none", transcript: "" };
  }
  const pieces = audioChunks(mono.length).filter((c) => !isSilent(mono.subarray(c.start, c.end)));
  if (!pieces.length) return { sound: "none", transcript: "" };
  const { transcribeVideo } = await import("./voice/voice.functions");
  let done = 0;
  let failed = 0;
  const texts = await mapLimit(pieces, 3, async (c) => {
    try {
      const r = await transcribeVideo({ data: { audio: base64(wavBytes(mono.subarray(c.start, c.end))) } });
      if (r.ok) return shiftStamps(r.text, c.at);
      failed++;
    } catch {
      failed++;
    } finally {
      onProgress(++done / pieces.length);
    }
    return "";
  });
  const transcript = texts.filter(Boolean).join("\n");
  if (failed === pieces.length) return { sound: "failed", transcript: "" };
  if (!transcript) return { sound: failed ? "failed" : "none", transcript: "" };
  return { sound: failed ? "gaps" : duration > MAX_AUDIO_CHUNKS * AUDIO_CHUNK_SECONDS ? "first" : "full", transcript };
}

export async function readVideo(f: File, onProgress?: (p: number) => void): Promise<ReadVideo> {
  let a = 0;
  let b = 0;
  const tick = () => onProgress?.(a * 0.6 + b * 0.4);
  const pics = await readPictures(f, (p) => { a = p; tick(); });
  const { sound, transcript } = await readSound(f, pics.duration, (p) => { b = p; tick(); });
  return {
    ...pics,
    sound,
    note: videoNote({ name: f.name, duration: pics.duration, moments: pics.moments, sheets: pics.sheets.length, sound, transcript }),
  };
}
