const test = require("node:test");
const assert = require("node:assert/strict");
const {
  isoDate,
  modifiedDate,
  feedUpdated,
  sitemapEntries,
  jsonld,
} = require("../lib/seo");

const post = (published, updated) => ({ date: new Date(published), data: { updated } });

test("isoDate liefert ISO-8601 und nutzt sonst den Ersatzwert", () => {
  assert.equal(isoDate("2026-01-02"), "2026-01-02T00:00:00.000Z");
  assert.equal(isoDate(undefined, "2026-01-02T03:04:05.000Z"), "2026-01-02T03:04:05.000Z");
  assert.equal(isoDate("kein Datum"), "");
});

test("modifiedDate bevorzugt updated vor dem Veröffentlichungsdatum", () => {
  assert.equal(modifiedDate(post("2026-01-01", "2026-02-01")).toISOString().slice(0, 10), "2026-02-01");
  assert.equal(modifiedDate(post("2026-01-01")).toISOString().slice(0, 10), "2026-01-01");
});

test("feedUpdated nimmt die neueste Änderung aller Beiträge", () => {
  const posts = [post("2026-03-01"), post("2026-01-01", "2026-04-01")];
  assert.equal(feedUpdated(posts).toISOString().slice(0, 10), "2026-04-01");
});

test("sitemapEntries lässt 404, XML/JSON und ausgeschlossene Seiten weg", () => {
  const pages = [
    { url: "/" },
    { url: "/404.html" },
    { url: "/feed.xml" },
    { url: "/daten.json" },
    { url: "/intern/", data: { sitemap: false } },
    { url: false },
  ];
  assert.deepEqual(sitemapEntries(pages).map((page) => page.url), ["/"]);
});

test("jsonld kann den umgebenden Script-Block nicht schliessen", () => {
  const output = jsonld({ name: "</script><script>alert(1)</script>" });
  assert.ok(!output.includes("<"));
  assert.equal(JSON.parse(output).name, "</script><script>alert(1)</script>");
});
