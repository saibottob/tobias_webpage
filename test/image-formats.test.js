const test = require("node:test");
const assert = require("node:assert/strict");
const { imageFormats } = require("../lib/image-formats");

test("der Deploy auf GitHub erzeugt auch AVIF", () => {
  assert.deepEqual(imageFormats({ GITHUB_SERVER_URL: "https://github.com" }), ["avif", "webp", "jpeg"]);
});

test("Factory, Vorschau und lokale Builds lassen AVIF weg", () => {
  assert.deepEqual(imageFormats({}), ["webp", "jpeg"]);
  assert.deepEqual(imageFormats({ GITHUB_SERVER_URL: "http://forgejo.example:3000" }), ["webp", "jpeg"]);
});

test("IMAGE_FORMATS=full erzwingt alle Formate", () => {
  assert.deepEqual(imageFormats({ IMAGE_FORMATS: "full" }), ["avif", "webp", "jpeg"]);
});
