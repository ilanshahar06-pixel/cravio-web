import { test } from "node:test";
import { strict as assert } from "node:assert";
import { unzipSync, strFromU8 } from "fflate";
import { canExportProject, projectZip } from "./project-export";

test("ZIP export is exclusive to Pro", () => {
  assert.equal(canExportProject(false, "<html>game</html>"), false);
  assert.equal(canExportProject(true, "<html>game</html>"), true);
});
test("empty creations cannot be exported", () => {
  assert.equal(canExportProject(true, " "), false);
});
test("export preserves the entire standalone creation", () => {
  const code = '<html><style>body{margin:0}</style><script>console.log("game")</script></html>';
  const files = unzipSync(projectZip("game", code));
  const html = files["index.html"];
  assert.ok(html);
  assert.equal(strFromU8(html), code);
});