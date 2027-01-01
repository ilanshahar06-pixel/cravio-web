import { test } from "bun:test";
import { strict as assert } from "node:assert";
import { unzipSync, strFromU8 } from "fflate";
import { readFileSync } from "node:fs";
import { projectZip } from "./project-export.server";

test("ZIP export checks Pro and ownership on the server", () => {
  const src = readFileSync(new URL("./project-export.functions.ts", import.meta.url), "utf8");
  assert.match(src, /requireSupabaseAuth/);
  assert.match(src, /creditState\(context\.userId\)/);
  assert.match(src, /eq\("owner_id", context\.userId\)/);
  assert.match(src, /if \(!isPro\) throw/);
});
test("empty creations cannot be exported", () => {
  assert.throws(() => projectZip("game", " "));
});
test("export preserves the entire standalone creation", () => {
  const code = '<html><style>body{margin:0}</style><script>console.log("game")</script></html>';
  const files = unzipSync(projectZip("game", code));
  const html = files["index.html"];
  assert.ok(html);
  assert.equal(strFromU8(html), code);
});