// Smoke test for Cravio's public screens on a phone (390×844) and a desktop (1280×800):
// no page errors or serious console errors, no sideways scrolling, and the main content loads.
//
//   npm run test:e2e                         # starts `vite dev` on port 5179 by itself
//   E2E_BASE_URL=https://… npm run test:e2e  # or checks a running site
//
// Needs Playwright with Chromium (`npx playwright install chromium` once, if it isn't there).
// Screenshots are taken only for failures, into the system temp folder (never the repo).
import { execSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PAGES = ["/", "/arcade", "/marketplace", "/support", "/auth"];
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1280, height: 800 },
];
// Noise that is not a bug in the page: blocked/offline backends and the browser's own network lines.
const IGNORED_CONSOLE = [/Failed to load resource/i, /net::ERR_/i, /Failed to fetch/i, /NetworkError/i, /supabase/i, /status of 40[0-9]/i, /\[vite\]/i, /Download the React DevTools/i];

// The project's own Playwright, else a global install.
let playwright;
try {
  playwright = await import("playwright");
} catch {
  try {
    const root = execSync("npm root -g", { encoding: "utf8" }).trim();
    playwright = createRequire(join(root, "noop.js"))("playwright");
  } catch {
    console.error("Playwright is not installed. Run: npm i -D playwright && npx playwright install chromium");
    process.exit(2);
  }
}

let server = null;
let base = process.env.E2E_BASE_URL?.replace(/\/$/, "");
if (!base) {
  const port = Number(process.env.E2E_PORT || 5179);
  base = `http://127.0.0.1:${port}`;
  server = spawn("npx", ["vite", "dev", "--port", String(port), "--strictPort", "--host", "127.0.0.1"], { stdio: "ignore", detached: process.platform !== "win32" });
  const until = Date.now() + 90_000;
  for (;;) {
    try {
      const r = await fetch(base);
      if (r.ok || r.status < 500) break;
    } catch {
      /* not up yet */
    }
    if (Date.now() > until) {
      stop();
      console.error(`The dev server did not start on ${base}.`);
      process.exit(2);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

function stop() {
  if (!server) return;
  try {
    process.kill(process.platform === "win32" ? server.pid : -server.pid);
  } catch {
    server.kill();
  }
}

const shots = mkdtempSync(join(tmpdir(), "cravio-e2e-"));
const browser = await playwright.chromium.launch();
const failures = [];
try {
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
    // Skip the first-visit cookie banner so it doesn't cover content.
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem("cravio_cookie_consent", "1");
      } catch {
        /* storage blocked */
      }
    });
    for (const path of PAGES) {
      const page = await ctx.newPage();
      const problems = [];
      page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 200)}`));
      page.on("console", (m) => {
        if (m.type() !== "error") return;
        const text = m.text();
        if (!IGNORED_CONSOLE.some((r) => r.test(text))) problems.push(`console: ${text.slice(0, 200)}`);
      });
      const res = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 45_000 }).catch((e) => (problems.push(`navigation: ${e.message}`), null));
      if (res && res.status() >= 400) problems.push(`HTTP ${res.status()}`);
      await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(800);
      const m = await page.evaluate(() => {
        const el = document.scrollingElement || document.documentElement;
        const main = document.querySelector("main, [role=main], h1");
        return {
          sw: el.scrollWidth,
          cw: el.clientWidth,
          hasMain: !!main && main.getBoundingClientRect().height > 0,
          text: (document.body.innerText || "").trim().length,
        };
      });
      if (m.sw > m.cw + 1) problems.push(`sideways scroll: scrollWidth ${m.sw} > clientWidth ${m.cw}`);
      if (!m.hasMain || m.text < 40) problems.push(`main content missing (text length ${m.text})`);
      const label = `${vp.name.padEnd(7)} ${path}`;
      if (problems.length) {
        const file = join(shots, `${vp.name}${path.replace(/\W+/g, "_") || "_home"}.png`);
        await page.screenshot({ path: file }).catch(() => {});
        failures.push({ label, problems, file });
        console.log(`✗ ${label}\n    ${problems.join("\n    ")}`);
      } else {
        console.log(`✓ ${label}`);
      }
      await page.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  stop();
}
if (failures.length) {
  console.log(`\n${failures.length} failed. Screenshots: ${shots}`);
  process.exit(1);
}
console.log(`\nAll ${PAGES.length * VIEWPORTS.length} checks passed.`);
