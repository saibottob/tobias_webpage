const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", file), "utf8");
const script = read(".github/scripts/deploy-ftps.sh");
const workflow = read(".github/workflows/deploy-website.yml");

test("Upload: mehrere Dateien gleichzeitig und genug Zeit für einen langsamen Server", () => {
  assert.match(script, /"--parallel=4"/);
  const minutes = Number(workflow.match(/timeout-minutes: (\d+)/)[1]);
  assert.ok(minutes >= 45, `Zeitlimit ist nur ${minutes} Minuten`);
});

test("Upload: Bilder, CSS und JS vor den Seiten, ohne etwas auszulassen", () => {
  assert.match(script, /ASSET_DIRS = \("assets", "css", "js"\)/);
  const assets = script.indexOf("*asset_mirrors,");
  const pages = script.indexOf("pages_mirror,");
  assert.ok(assets > 0 && pages > assets);
  // Der zweite Durchgang lässt genau die Ordner aus, die der erste hochlädt.
  assert.match(script, /for name in asset_dirs[\s\S]*--exclude/);
});
