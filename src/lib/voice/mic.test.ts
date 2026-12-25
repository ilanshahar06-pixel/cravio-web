import { describe, expect, test } from "bun:test";
import { LANG_CODES } from "@/lib/langs";
import { isQuietEnd, MIC_COPY, micIssue, needsRecorder, recorderMimeType, restartDelay, resumeAudio } from "./mic";

describe("microphone reliability", () => {
  test("speech errors map to friendly issues", () => {
    expect(micIssue("not-allowed")).toBe("denied");
    expect(micIssue("NotAllowedError")).toBe("denied");
    expect(micIssue("no-speech")).toBe("no-speech");
    expect(micIssue("audio-capture")).toBe("no-mic");
    expect(micIssue("NotFoundError")).toBe("no-mic");
    expect(micIssue("network")).toBe("network");
    expect(micIssue("service-not-allowed")).toBe("blocked");
    expect(micIssue("weird")).toBe("failed");
    expect(micIssue(undefined)).toBe("failed");
  });

  test("recording + server transcription takes over when recognition can't work", () => {
    expect(needsRecorder("service-not-allowed")).toBe(true);
    expect(needsRecorder("network")).toBe(true);
    expect(needsRecorder("unsupported")).toBe(true);
    expect(needsRecorder("not-allowed")).toBe(false);
    expect(needsRecorder("no-speech")).toBe(false);
    expect(isQuietEnd("no-speech")).toBe(true);
    expect(isQuietEnd("network")).toBe(false);
  });

  test("restarts back off and stay bounded", () => {
    expect(restartDelay(0)).toBe(150);
    expect(restartDelay(1)).toBe(300);
    expect(restartDelay(3)).toBe(1200);
    expect(restartDelay(50)).toBeLessThanOrEqual(4000);
    expect(restartDelay(-2)).toBe(150);
  });

  test("picks a supported recording format, safely", () => {
    expect(recorderMimeType(undefined)).toBeUndefined();
    expect(recorderMimeType((t) => t === "audio/mp4")).toBe("audio/mp4");
    expect(recorderMimeType(() => { throw new Error("x"); })).toBeUndefined();
  });

  test("friendly messages in every language, the 5 core ones translated", () => {
    for (const l of LANG_CODES) for (const k of ["denied", "no-speech", "no-mic", "network", "blocked", "failed", "recording"] as const) expect(MIC_COPY[l][k].length).toBeGreaterThan(3);
    expect(MIC_COPY.he.denied).not.toBe(MIC_COPY.en.denied);
    expect(MIC_COPY.ar.network).not.toBe(MIC_COPY.en.network);
  });

  test("resuming audio only touches a suspended context and never throws", () => {
    let calls = 0;
    resumeAudio({ state: "suspended", resume: async () => { calls++; } });
    resumeAudio({ state: "running", resume: async () => { calls++; } });
    resumeAudio({ state: "suspended", resume: () => { throw new Error("closed"); } });
    resumeAudio(null);
    expect(calls).toBe(1);
  });
});
