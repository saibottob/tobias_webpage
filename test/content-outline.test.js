const test = require("node:test");
const assert = require("node:assert/strict");
const { graphicsToImages, startsWithImage, headingIds, tableOfContents, contentSection } = require("../lib/content-outline");

// Führt die Markdown-It-Regel mit einer minimalen Token-Liste aus.
function idsFor(titles) {
  let rule;
  headingIds({ core: { ruler: { push: (name, fn) => (rule = fn) } } });
  const tokens = titles.flatMap((content) => [
    { type: "heading_open", tag: "h2", attrs: {}, attrSet(name, value) { this.attrs[name] = value; } },
    { type: "inline", content },
  ]);
  rule({ tokens });
  return tokens.filter((token) => token.attrs).map((token) => token.attrs.id);
}

test("headingIds erzeugt lesbare und eindeutige IDs", () => {
  assert.deepEqual(idsFor(["🔋 Ohne Speicher", "Fazit", "Fazit", "❄️"]), [
    "ohne-speicher",
    "fazit",
    "fazit-2",
    "abschnitt",
  ]);
});

test("tableOfContents liest h2 mit ID und lässt führende Emojis weg", () => {
  const html =
    '<h2 id="a">🏔️ Das <em>Wasserschloss</em></h2><h3 id="x">Nein</h3><h2 id="b">🇳🇴 Oslo</h2><h2>Ohne ID</h2><h2 id="c">2027 zählt</h2>';
  assert.deepEqual(tableOfContents(html), [
    { id: "a", text: "Das Wasserschloss" },
    { id: "b", text: "Oslo" },
    { id: "c", text: "2027 zählt" },
  ]);
  assert.deepEqual(tableOfContents(undefined), []);
});

test("contentSection liefert den ersten passenden Abschnitt bis zur nächsten h2", () => {
  const html = '<h2 id="k">Rolle</h2><p>a</p><h2 id="t">Aufgaben</h2><h3>Teil</h3><ul><li>b</li></ul><h2>Wirkung</h2><p>c</p>';
  assert.deepEqual(contentSection(html, ["Fehlt", "Aufgaben"]), {
    title: "Aufgaben",
    html: "<h3>Teil</h3><ul><li>b</li></ul>",
  });
  assert.equal(contentSection(html, "Wirkung").html, "<p>c</p>");
  assert.equal(contentSection(html, ["Fehlt"]), null);
});

test("startsWithImage erkennt nur ein Bild ganz am Anfang", () => {
  assert.equal(startsWithImage('\n<p><img src="a.jpg" alt=""></p><p>Text</p>'), true);
  assert.equal(startsWithImage('<p>Text</p><p><img src="a.jpg" alt=""></p>'), false);
  assert.equal(startsWithImage(undefined), false);
});

test("graphicsToImages ersetzt Grafiken mit Standbild und lässt andere stehen", () => {
  const graphic = '<figure class="graphic" data-still="/a.png" data-alt="Netz"><svg><text>x</text></svg></figure>';
  assert.equal(
    graphicsToImages(`<p>Vor</p>${graphic}<p>Nach</p>`),
    '<p>Vor</p><p><img src="/a.png" alt="Netz" sizes="700px"></p><p>Nach</p>',
  );
  assert.equal(graphicsToImages("<figure><img></figure>"), "<figure><img></figure>");
});
