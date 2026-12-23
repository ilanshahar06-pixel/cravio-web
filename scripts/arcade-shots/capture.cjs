// Step 2: runs each game in headless Chromium, plays it for a moment with simulated input,
// and saves a mid-game frame (board, sprites and HUD visible) to public/arcade/shots/<id>.jpg.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const dir = process.argv[2];
const out = path.join(__dirname, "../../public/arcade/shots");
fs.mkdirSync(out, { recursive: true });
const only = process.argv[3] ? process.argv[3].split(",") : null;

(async () => {
  const browser = await chromium.launch();
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".html") && (!only || only.includes(f.replace(".html", ""))));
  for (const f of files) {
    const id = f.replace(".html", "");
    const page = await browser.newPage({ viewport: { width: 640, height: 400 }, deviceScaleFactor: 1 });
    // Same random sequence every run, so the pictures are reproducible.
    await page.addInitScript(() => {
      let s = 7;
      Math.random = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    });
    await page.setContent(fs.readFileSync(path.join(dir, f), "utf8"), { waitUntil: "load" });
    await page.waitForTimeout(300);
    let best = null;
    for (let attempt = 0; attempt < 3 && !best; attempt++) {
      await page.keyboard.press(" ");
      await page.mouse.click(320, 260);
      const keys = ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown", " "];
      for (let i = 0; i < 14; i++) {
        const k = keys[(i * 3 + attempt) % keys.length];
        await page.keyboard.down(k);
        if (i % 3 === 0) await page.mouse.click(120 + ((i * 97) % 400), 120 + ((i * 53) % 220));
        await page.waitForTimeout(110);
        await page.keyboard.up(k);
        const state = await page.evaluate(() => K.state);
        if (state !== "play") break;
        if (i >= 9) {
          const shot = await page.screenshot({ type: "jpeg", quality: 82 });
          // Keep it only if the round was still running when the frame was taken.
          if ((await page.evaluate(() => K.state)) === "play") best = shot;
          break;
        }
      }
    }
    if (!best) {
      // Still a real frame of the game: its attract-mode demo, without the title overlay.
      await page.evaluate(() => { K.state = "play"; K.G.init(K); });
      // Light taps keep tap-to-fly games airborne while the frame is taken.
      for (let i = 0; i < 4; i++) {
        await page.keyboard.press(" ");
        await page.waitForTimeout(170);
      }
      best = await page.screenshot({ type: "jpeg", quality: 82 });
      console.log("demo frame:", id);
    }
    fs.writeFileSync(path.join(out, `${id}.jpg`), best);
    await page.close();
  }
  await browser.close();
  console.log(`saved ${files.length} screenshots to ${out}`);
})();
