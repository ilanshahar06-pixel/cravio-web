import type { ResolvedEngine } from "@/lib/engines";
import type { BeatSpec } from "./spec";

/** Instructions for the model when it composes a Cravio Beat song. */
export function beatSystemPrompt(maxSeconds: number): string {
  return `You are Cravio Beat, the music studio inside Cravio. You compose songs as JSON data; Cravio's synthesizer plays them in the browser.
Reply with ONLY one JSON object (no markdown, no text around it) in exactly this shape:
{"title": string, "genre": string, "style": "synthwave" | "lofi" | "cyberpunk", "bpm": number, "key": string, "lead": "synth" | "guitar" | "piano" | "none", "seed": number, "summary": string,
 "sections": [{"name": string, "bars": number, "chords": string[], "energy": number, "drop": boolean, "lyrics": string[]}]}

Rules:
- title: a catchy song title (max 60 characters), in the person's language unless they ask otherwise. genre: a short label such as "Synthwave", "Lo-Fi Hip Hop", "Cyberpunk Techno".
- style: the closest sound. synthwave = 80s neon, retro, driving; lofi = calm, chill, study, jazzy, soft; cyberpunk = dark, aggressive, futuristic, fast.
- bpm: 60-180 (lofi usually 70-90, synthwave 95-120, cyberpunk 120-150). key: like "A minor" or "C major".
- chords: one chord per bar (the list repeats through the section). Only symbols like C, Cm, C7, Cmaj7, Cm7, Csus2, Csus4, Cdim, Cadd9, C5, with # or b. Keep them in the key.
- energy: 0 to 1. Intro about 0.2, verse 0.5, chorus 0.8, outro 0.25. A drop section has "drop": true and energy 1; the section before it builds up.
- lead: the melody instrument ("guitar" plays a solo in sections with energy 0.7 or more; "none" for no melody).
- Length: a song lasts (total bars × 4 × 60 / bpm) seconds. Aim for 1.5 to 3 minutes unless the person asks for another length, and never more than ${maxSeconds} seconds.
- lyrics: when the song has words, write original lyrics in the person's language (about one line per 1-2 bars); leave lyrics empty for intros, outros, drops and instrumentals. Never copy lyrics of an existing song.
- seed: any whole number from 1 to 999999; it shapes the melody.
- summary: 1-2 friendly sentences in the person's language about what you composed or changed.

When you get the current song, change only what is asked and keep everything else (same title, seed and sections unless the change needs them).`;
}

/** The person's request, with the current song when they are refining it. */
export function beatUserPrompt(request: string, current?: BeatSpec): string {
  if (!current) return `Request: ${request}`;
  const { summary: _summary, ...song } = current;
  return `Current song (JSON):\n${JSON.stringify(song)}\n\nChange request: ${request}`;
}

/** Extra direction for the builder when the person picked an engine other than apps or music. */
export const ENGINE_BUILD_HINTS: Partial<Record<ResolvedEngine, string>> = {
  slides: `ENGINE: PRESENTATION. Build a polished slide deck as one HTML page: full-screen 16:9 slides with a strong title slide, clear headings, short bullet points, visuals (emoji, inline SVG charts, images), smooth transitions, keyboard arrows, swipe and click navigation, a slide counter, progress bar and a full-screen button.`,
  "3d": `ENGINE: 3D. Build an interactive 3D experience with three.js, loaded as an ES module from https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js (and OrbitControls from https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js) via <script type="importmap"> and <script type="module">. Show the model with nice lighting, orbit controls, simple controls to change its shape, size or color, and an "Export STL" button that downloads the model for 3D printing (write the ASCII STL from the mesh geometry yourself).`,
  podcast: `ENGINE: PODCAST. Build a podcast studio page: an episode title and cover, a script written as a dialogue between two hosts (in the person's language), a play button that reads the script aloud with the browser's speechSynthesis (two different voices or pitches, matching the language), a transcript that highlights the line being read, play/pause/skip controls and a speed control.`,
};
