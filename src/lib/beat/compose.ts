import type { ResolvedEngine } from "@/lib/engines";
import { lyricStarts, type BeatSpec } from "./spec";

/** Instructions for the model when it composes a Cravio Beat song. */
export function beatSystemPrompt(maxSeconds: number): string {
  return `You are Cravio Beat, the music studio inside Cravio. You compose songs as JSON data; Cravio's synthesizer plays them in the browser.
Reply with ONLY one JSON object (no markdown, no text around it) in exactly this shape:
{"title": string, "genre": string, "style": "synthwave" | "lofi" | "cyberpunk", "bpm": number, "key": string, "lead": "synth" | "guitar" | "piano" | "none", "seed": number, "summary": string,
 "sections": [{"name": string, "bars": number, "chords": string[], "energy": number, "drop": boolean, "lyrics": [{"text": string, "bar": number}]}]}

Rules:
- title: a catchy song title (max 60 characters), in the person's language unless they ask otherwise. genre: a short label such as "Synthwave", "Lo-Fi Hip Hop", "Cyberpunk Techno".
- style: the closest sound. synthwave = 80s neon, retro, driving; lofi = calm, chill, study, jazzy, soft; cyberpunk = dark, aggressive, futuristic, fast.
- bpm: 60-180 (lofi usually 70-90, synthwave 95-120, cyberpunk 120-150). key: like "A minor" or "C major".
- chords: one chord per bar (the list repeats through the section). Only symbols like C, Cm, C7, Cmaj7, Cm7, Csus2, Csus4, Cdim, Cadd9, C5, with # or b. Keep them in the key.
- energy: 0 to 1. Intro about 0.2, verse 0.5, chorus 0.8, outro 0.25. A drop section has "drop": true and energy 1; the section before it builds up.
- lead: the melody instrument ("guitar" plays a solo in sections with energy 0.7 or more; "none" for no melody).
- Length: a song lasts (total bars × 4 × 60 / bpm) seconds. Aim for 2 to 3.5 minutes for a song with words (1.5 to 3 for instrumentals) unless the person asks for another length, and never more than ${maxSeconds} seconds.
- A song with words is a COMPLETE song, never a sketch. Use this structure (section names in the person's language, e.g. in Hebrew "פתיחה", "בית 1", "פזמון", "בית 2", "גשר", "פזמון אחרון", "סיום"):
  Intro (instrumental) → Verse 1 → Chorus → Verse 2 → Chorus → Bridge → Final Chorus → Outro (instrumental).
  Verses: 6-8 bars with 4-8 lines that tell a story and move it forward; Verse 2 says something new, never a copy of Verse 1.
  Chorus: 8 bars with 4-6 lines and a memorable hook line; the same words every time it comes back (the Final Chorus may repeat the hook or add one closing line).
  Bridge: 4-8 bars with 2-4 lines that change the angle or emotion, at a different energy than the chorus.
- lyrics: original, singable lines in the person's language, with rhyme and rhythm that fit the beat. Each line is {"text": the words, "bar": when it is sung, in bars from the start of its section (0, 1, 1.5, 2...; quarter bars allowed, rising, smaller than the section's bars)}. Usually one line per bar, or two short lines per bar in fast songs. Keep each line under 80 characters.
- Leave lyrics empty ([]) for intros, outros, drops and instrumental parts, and for the whole song when the person asks for an instrumental, a beat, background music or sound effects. Never copy lyrics of an existing song.
- seed: any whole number from 1 to 999999; it shapes the melody.
- summary: 1-2 friendly sentences in the person's language about what you composed or changed.

When you get the current song, change only what is asked and keep everything else (same title, seed and sections unless the change needs them).`;
}

/** The person's request, with the current song when they are refining it. */
export function beatUserPrompt(request: string, current?: BeatSpec): string {
  if (!current) return `Request: ${request}`;
  const { summary: _summary, sections, ...rest } = current;
  // Lyrics go back in the same {"text", "bar"} shape the model writes them in.
  const song = {
    ...rest,
    sections: sections.map((full) => {
      const starts = lyricStarts(full);
      const { lyricBars: _bars, ...section } = full;
      return { ...section, lyrics: section.lyrics.map((text, i) => ({ text, bar: starts[i] })) };
    }),
  };
  return `Current song (JSON):\n${JSON.stringify(song)}\n\nChange request: ${request}`;
}

/** Extra direction for the builder when the person picked an engine other than apps or music. */
export const ENGINE_BUILD_HINTS: Partial<Record<ResolvedEngine, string>> = {
  slides: `ENGINE: PRESENTATION. Build a polished slide deck as one HTML page: full-screen 16:9 slides with a strong title slide, clear headings, short bullet points, visuals (emoji, inline SVG charts, images), smooth transitions, keyboard arrows, swipe and click navigation, a slide counter, progress bar and a full-screen button.
Cravio's builder shows a filmstrip of the slides, so the deck MUST talk to it:
- Whenever the slide changes (and once on load) run: try { parent.postMessage({ __cravioSlides: { index: <current 0-based index>, count: <number of slides>, titles: [<short title of each slide>], notes: [<one or two sentences of speaker notes per slide>] } }, "*") } catch (e) {}
- Listen for commands: window.addEventListener("message", function (e) { var c = e.data && e.data.__cravioCmd; if (!c) return; if (c.type === "go") showSlide(c.index); if (c.type === "report") reportSlides(); }); where reportSlides() posts the __cravioSlides message above.`,
  video: `ENGINE: VIDEO. Build a short animated video as one HTML page: a <canvas> stage drawn with requestAnimationFrame that plays a timed sequence of 3-8 scenes (title cards, animated shapes and text, transitions, emoji, gradients), with optional background music made with the Web Audio API. Total length 8-60 seconds unless asked otherwise.
- Keep the stage at the requested aspect ratio, centered, letterboxed to fit the window.
- Controls under the stage: play/pause, a timeline scrubber with the current time, and a "Download video" button that records the canvas (canvas.captureStream(30) plus the audio, if any, through a MediaStreamDestination) with MediaRecorder as WebM and downloads it.
- Time is the single source of truth: drawing a frame at time t must look the same whether reached by playing or by seeking.
Cravio's builder shows a timeline under the preview, so the video MUST talk to it:
- About 10 times a second while playing, and after every seek, pause or play, run: try { parent.postMessage({ __cravioVideo: { t: <current seconds>, duration: <total seconds>, playing: <boolean>, hasAudio: <boolean>, scenes: [{ name: "<short scene name>", start: <seconds>, end: <seconds> }] } }, "*") } catch (e) {}
- Listen for commands: window.addEventListener("message", function (e) { var c = e.data && e.data.__cravioCmd; if (!c) return; if (c.type === "play") play(); if (c.type === "pause") pause(); if (c.type === "seek") seek(c.t); if (c.type === "report") reportVideo(); }); where reportVideo() posts the __cravioVideo message above.`,
  "3d": `ENGINE: 3D. Build an interactive 3D experience with three.js, loaded as an ES module from https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js (and OrbitControls from https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js) via <script type="importmap"> and <script type="module">. Show the model with nice lighting, orbit controls, simple controls to change its shape, size or color, and an "Export STL" button that downloads the model for 3D printing (write the ASCII STL from the mesh geometry yourself).`,
  podcast: `ENGINE: PODCAST. Build a podcast studio page: an episode title and cover, a script written as a dialogue between two hosts (in the person's language), a play button that reads the script aloud with the browser's speechSynthesis (two different voices or pitches, matching the language), a transcript that highlights the line being read, play/pause/skip controls and a speed control.`,
};
