import { strToU8, zipSync } from "fflate";

export function canExportProject(isPro: boolean, code: string): boolean {
  return isPro && code.trim().length > 0;
}

export function projectZip(name: string, code: string): Uint8Array {
  if (!code.trim()) throw new Error("Empty project");
  // Keep the original standalone document intact so export cannot change execution order.
  return zipSync({
    "index.html": strToU8(code),
    "project.json": strToU8(JSON.stringify({ name, format: "standalone-html", exportedAt: new Date().toISOString() }, null, 2)),
  });
}

export function downloadProjectZip(name: string, code: string, isPro: boolean) {
  if (!canExportProject(isPro, code)) throw new Error("Export unavailable");
  const bytes = projectZip(name, code);
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${name.replace(/[\\/:*?"<>|]/g, "-") || "cravio"}.zip`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}