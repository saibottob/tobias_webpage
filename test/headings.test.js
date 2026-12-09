const test = require("node:test");
const assert = require("node:assert/strict");
const {
  collectH1,
  findHeadingIssues,
  normalizeHeadingText,
} = require("../lib/headings");

test("normalizeHeadingText entfernt Markup und normalisiert Leerraum und Entities", () => {
  assert.equal(
    normalizeHeadingText("  Energie.\n <span>Lösungen.</span> &amp; <em>Einblicke.</em>  "),
    "Energie. Lösungen. & Einblicke."
  );
  assert.equal(normalizeHeadingText("Smart&nbsp;Energy &#x26; Specialist"), "Smart Energy & Specialist");
  assert.equal(normalizeHeadingText("<!-- Hinweis --><strong>Text</strong>"), "Text");
});

test("collectH1 liefert Text und Position aller h1", () => {
  const html = [
    '<h1 class="h-display">Energie. <span class="accent">Lösungen.</span></h1>',
    '<h2>Zwischentitel</h2>',
    "<h1>Smart Energy Specialist</h1>",
  ].join("\n");

  const headings = collectH1(html);
  assert.equal(headings.length, 2);
  assert.equal(headings[0].text, "Energie. Lösungen.");
  assert.equal(headings[1].text, "Smart Energy Specialist");
  assert.ok(headings[0].index < headings[1].index);
  assert.deepEqual(collectH1("<p>ohne Überschrift</p>"), []);
});

test("findHeadingIssues akzeptiert genau eine h1 mit der Rolle", () => {
  const html =
    '<h1 class="h-display"><span>Energie.</span><span>Lösungen.</span>' +
    "<span>Smart</span> <span>Energy</span> <span>Specialist</span></h1>";

  assert.deepEqual(
    findHeadingIssues({ file: "index.html", html, expectedText: "Smart Energy Specialist" }),
    []
  );
});

test("findHeadingIssues meldet eine fehlende h1", () => {
  const issues = findHeadingIssues({ file: "leer.html", html: "<p>Nur Text</p>" });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].severity, "error");
  assert.match(issues[0].message, /fehlt/);
});

test("findHeadingIssues meldet mehrere h1 an der zweiten Position", () => {
  const html = "<h1>Erste</h1>\n<h1>Zweite</h1>";
  const issues = findHeadingIssues({ file: "index.html", html });

  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /Mehrere/);
  assert.equal(issues[0].index, html.indexOf("<h1>Zweite"));
  assert.match(issues[0].detail, /Gefunden: 2/);
});

test("findHeadingIssues verlangt die Rolle auf der Startseite", () => {
  const html = "<h1>Energie. Lösungen. Einblicke.</h1>";
  const issues = findHeadingIssues({
    file: "index.html",
    html,
    expectedText: "Smart Energy Specialist",
  });

  assert.equal(issues.length, 1);
  assert.match(issues[0].message, /Rolle/);
  assert.match(issues[0].detail, /Energie\. Lösungen\. Einblicke\./);
  assert.equal(issues[0].index, 0);
});
