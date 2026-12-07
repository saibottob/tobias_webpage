const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { createImageDimensions } = require("../lib/images");

// Kleinstes gültiges PNG: 1x1 Pixel
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

function setup(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "images-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "assets"));
  fs.writeFileSync(path.join(root, "assets", "punkt.png"), PNG);
  t.mock.method(console, "warn", () => {});
  return createImageDimensions(root);
}

test("liest die Grösse aus der Datei, auch bei absoluter URL und Query", (t) => {
  const dimensions = setup(t);
  assert.deepEqual(dimensions("/assets/punkt.png?v=1"), { width: 1, height: 1 });
  assert.deepEqual(dimensions("https://example.com/assets/punkt.png"), { width: 1, height: 1 });
});

test("angegebene Breite und Höhe haben Vorrang", (t) => {
  assert.deepEqual(setup(t)("/assets/fehlt.png", "1200", 630), { width: 1200, height: 630 });
});

test("fehlende Dateien und Pfade ausserhalb des Ordners ergeben null", (t) => {
  const dimensions = setup(t);
  assert.equal(dimensions("/assets/fehlt.png"), null);
  assert.equal(dimensions("/../../etc/passwd"), null);
  assert.equal(dimensions("relativ.png"), null);
});
