import { strToU8, zipSync } from "fflate";

export function projectZip(name: string, code: string): Uint8Array {
  if (!code.trim()) throw new Error("Empty project");
  // Keep the original standalone document intact so export cannot change execution order.
  return zipSync({
    "index.html": strToU8(code),
    "project.json": strToU8(JSON.stringify({ name, format: "standalone-html", exportedAt: new Date().toISOString() }, null, 2)),
  });
}

export function projectZipBase64(name: string, code: string): string {
  const bytes = projectZip(name, code);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
