const test = require("node:test");
const assert = require("node:assert/strict");
const { limit, readingTime, date } = require("../lib/filters");

test("limit kürzt die Liste, ohne das Original zu ändern", () => {
  const items = [1, 2, 3];
  assert.deepEqual(limit(items, 2), [1, 2]);
  assert.deepEqual(items, [1, 2, 3]);
});

test("readingTime rechnet mit 200 Wörtern pro Minute", () => {
  assert.equal(readingTime("wort ".repeat(600)), 3);
});

test("readingTime ist mindestens eine Minute und zählt keine HTML-Tags", () => {
  assert.equal(readingTime(""), 1);
  assert.equal(readingTime('<p class="a b c">kurz</p>'.repeat(50)), 1);
});

test("date formatiert Schweizer Datum", () => {
  assert.equal(date("2026-03-05T12:00:00Z"), "05.03.2026");
});
