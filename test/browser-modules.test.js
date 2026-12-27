const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

// Die Browser-Module greifen erst in ihren init-Funktionen auf das DOM zu,
// ihre reine Logik lässt sich deshalb direkt laden und prüfen.
const load = (name) =>
  import(pathToFileURL(path.resolve(__dirname, "../src/js", name)).href);

test("resolveTheme: gespeicherte Wahl gewinnt, sonst gilt das Gerät", async () => {
  const { resolveTheme } = await load("theme.js");
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme("ungültig", false), "light");
});

test("matchesPost verbindet Kategorie und Suche", async () => {
  const { matchesPost } = await load("blog-filter.js");
  const post = { category: "technik", search: "LoRa einfach erklärt" };
  assert.equal(matchesPost(post, { category: "all", query: "" }), true);
  assert.equal(matchesPost(post, { category: "technik", query: " LORA " }), true);
  assert.equal(matchesPost(post, { category: "gesellschaft", query: "lora" }), false);
  assert.equal(matchesPost(post, { category: "all", query: "windkraft" }), false);
  assert.equal(matchesPost({}, { category: "all", query: undefined }), true);
});

test("Schranken: der Titel wechselt erst, wenn alle zu sind", async () => {
  const { toggleBarrier, barrierSummary } = await load("barriers.js");
  const start = [true, false, false, false];
  assert.deepEqual(barrierSummary(start), { title: "open", allOpen: false });
  const closed = toggleBarrier(start, 0);
  assert.deepEqual(closed, [false, false, false, false]);
  assert.deepEqual(start, [true, false, false, false]);
  assert.equal(barrierSummary(closed).title, "closed");
  assert.equal(barrierSummary([true, true, true, true]).allOpen, true);
});

test("stationState unterscheidet vergangene, aktive und spätere Stationen", async () => {
  const { stationState } = await load("stations.js");
  assert.deepEqual([0, 1, 2].map((i) => stationState(i, 1)), ["past", "active", "future"]);
});

test("nextAnswer öffnet ein Gerät, wechselt und schliesst beim zweiten Klick", async () => {
  const { nextAnswer } = await load("scene.js");
  assert.equal(nextAnswer(null, "energy-speicher"), "energy-speicher");
  assert.equal(nextAnswer("energy-speicher", "energy-netz"), "energy-netz");
  assert.equal(nextAnswer("energy-netz", "energy-netz"), null);
});
