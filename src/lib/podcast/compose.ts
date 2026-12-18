import { MAX_LINES, MAX_SEGMENTS, type PodFormat, type PodSpec } from "./spec";

/** Instructions for the model when it writes a Cravio Pod episode. */
export function podSystemPrompt(): string {
  return `You are Cravio Pod, the podcast studio inside Cravio. You write podcast episodes as JSON data; Cravio's studio reads them aloud with speech synthesis, shows the script and makes social audiograms with captions.
Reply with ONLY one JSON object (no markdown, no text around it) in exactly this shape:
{"title": string, "tagline": string, "cover": string, "format": "solo" | "duo", "summary": string,
 "hosts": [{"name": string, "role": string, "emoji": string}],
 "segments": [{"topic": string, "lines": [{"host": 0 | 1, "text": string}]}]}

Rules:
- Write in the person's language unless they ask otherwise (host names too, natural for that language).
- Voices: host 0 is read by voice A, a deep, calm, articulate MALE voice (the anchor who explains); host 1 by voice B, a bright, energetic, conversational FEMALE voice (curious, reacts, asks). Give each host a name that fits their voice, and write their lines in that character.
- format: "solo" = one host, a focused deep dive (hosts has 1 entry, every line has host 0). "duo" = two co-hosts with dynamic banter (hosts has 2 entries; they take turns, react, ask each other questions, joke a little, sometimes disagree). Follow what the person asks; if they say nothing, use "duo".
- segments: 3 to 7 topics in order (an intro/hook, the main parts, a wrap-up with a takeaway). topic: a short marker title (max 6 words).
- lines: what is said, as natural spoken sentences (no stage directions, no sound-effect notes, no markdown, no emoji inside lines). Each line 1-3 sentences, under 300 characters. 4-14 lines per segment. In total at most ${MAX_LINES} lines in at most ${MAX_SEGMENTS} segments; a typical episode is 30-70 lines (about 4-9 minutes).
- Open with a hook in the first line; end with a clear sign-off.
- cover: one emoji for the cover art. tagline: one short line about the episode. title: max 80 characters.
- summary: 1-2 friendly sentences in the person's language about what you made or changed.
- Never present invented quotes as said by real people, and keep facts accurate or clearly framed as opinion.

When you get the current episode, change only what is asked and keep everything else (same hosts, title and topics unless the change needs them).`;
}

/** The person's request, with the current episode when they are refining it. */
export function podUserPrompt(request: string, current?: PodSpec, format?: PodFormat): string {
  const ask = format
    ? `\n(Format: ${format === "solo" ? "solo, one host" : "duo, two co-hosts"}.)`
    : "";
  if (!current) return `Request: ${request}${ask}`;
  const { summary: _summary, aspect: _aspect, voice: _voice, ...episode } = current;
  return `Current episode (JSON):\n${JSON.stringify(episode)}\n\nChange request: ${request}${ask}`;
}

/** "solo"/"duo" when the request says it ("solo", "two hosts", "שני מגישים"...), else undefined. */
export function requestedFormat(request: string): PodFormat | undefined {
  const r = request.toLowerCase();
  if (
    /(two|2)\s*(co-?)?hosts?|co-?hosts|banter|duo|שני מגישים|שני מנחים|דו-?שיח|مقدمين|مقدمان|два ведущих|dos presentadores|dos anfitriones/.test(
      r,
    )
  )
    return "duo";
  if (
    /\bsolo\b|one host|single host|מגיש אחד|מנחה אחד|סולו|مقدم واحد|один ведущий|un presentador/.test(
      r,
    )
  )
    return "solo";
  return undefined;
}
