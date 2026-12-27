const test = require("node:test");
const assert = require("node:assert/strict");
const { limit, readingTime, date, groupByYear, splitTitle } = require("../lib/filters");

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

test("readingTime zählt Beschriftungen in SVG-Grafiken nicht", () => {
  assert.equal(readingTime(`<svg><text>${"wort ".repeat(600)}</text></svg>`), 1);
});

test("date formatiert Schweizer Datum", () => {
  assert.equal(date("2026-03-05T12:00:00Z"), "05.03.2026");
});

test("date schreibt Monate aus und rechnet in UTC", () => {
  assert.equal(date("2026-12-14T00:00:00Z", "d. MMMM yyyy"), "14. Dezember 2026");
  assert.equal(date("2026-03-01T00:00:00Z", "d. MMMM"), "1. März");
});

test("groupByYear behält die Reihenfolge der Beiträge", () => {
  const posts = ["2026-12-14", "2026-01-01", "2025-08-01"].map((d) => ({ date: new Date(d) }));
  assert.deepEqual(
    groupByYear(posts).map(({ year, items }) => [year, items.length]),
    [[2026, 2], [2025, 1]]
  );
});

test("splitTitle trennt nach Doppelpunkt oder Gedankenstrich", () => {
  assert.deepEqual(splitTitle("LoRa: Weit funken"), { main: "LoRa:", accent: "Weit funken" });
  assert.deepEqual(splitTitle("Recht auf Laden – Warum"), { main: "Recht auf Laden –", accent: "Warum" });
  assert.deepEqual(splitTitle("13. AHV-Rente: Nein – Ja"), { main: "13. AHV-Rente:", accent: "Nein – Ja" });
  assert.deepEqual(splitTitle("Ohne Trennung"), { main: "Ohne Trennung", accent: "" });
});
