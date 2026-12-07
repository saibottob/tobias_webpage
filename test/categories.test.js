const test = require("node:test");
const assert = require("node:assert/strict");
const {
  BLOG_CATEGORIES,
  normalizeCategory,
  displayCategory,
  categorySlug,
} = require("../lib/categories");

test("categorySlug entfernt Umlaut-Akzente und Sonderzeichen", () => {
  assert.equal(categorySlug("Zürich & Umgebung!"), "zurich-umgebung");
});

test("normalizeCategory normiert die Schreibweise bekannter Kategorien", () => {
  assert.deepEqual(normalizeCategory("  technik "), { name: "Technik", slug: "technik" });
});

test("die alte Kategorie Politik wird als Gesellschaft geführt", () => {
  assert.equal(displayCategory("Politik"), "Gesellschaft");
});

test("unbekannte Kategorien werden grossgeschrieben übernommen", () => {
  assert.equal(displayCategory("energie"), "Energie");
});

test("leere Werte ergeben keine Kategorie", () => {
  for (const value of [undefined, null, "", "   "]) {
    assert.equal(normalizeCategory(value), null);
    assert.equal(displayCategory(value), "");
  }
});

test("jede bekannte Kategorie hat einen eigenen Slug", () => {
  const slugs = BLOG_CATEGORIES.map(categorySlug);
  assert.equal(new Set(slugs).size, slugs.length);
});
