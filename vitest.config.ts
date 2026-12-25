// The unit tests are written for Bun's runner (`bun test`). This config lets the same files run under
// Vitest too (`bunx vitest run`): `bun:test` maps to Vitest's identical describe/test/expect API.
import { fileURLToPath } from "node:url";

// A plain object (no import from "vitest"), so the config loads with `bunx vitest` and no install.
export default {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "bun:test": "vitest",
    },
  },
  test: {
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
    environment: "node",
  },
};
