// Step 1 of the Arcade screenshot capture: writes every catalog game's real HTML to a folder.
// Run: bun scripts/arcade-shots/export-html.ts <outDir>   then   node scripts/arcade-shots/capture.cjs <outDir>
import { mkdirSync, writeFileSync } from "node:fs";
import { ARCADE_GAMES } from "../../src/lib/arcade-catalog";
import { arcadeGameHtml } from "../../src/lib/arcade/games";

const out = process.argv[2];
if (!out) throw new Error("usage: export-html.ts <outDir>");
mkdirSync(out, { recursive: true });
for (const g of ARCADE_GAMES) writeFileSync(`${out}/${g.id}.html`, arcadeGameHtml(g, "en"));
console.log(`${ARCADE_GAMES.length} games written to ${out}`);
