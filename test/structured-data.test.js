const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseJsonLdScripts,
  findPersonSchema,
  validatePersonSchema,
  personSchemaWarnings,
  pageCandidates,
  collectPersonPageIssues,
} = require("../lib/structured-data");

const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: "Tobias Gatschet",
  jobTitle: "Smart Energy Specialist",
  url: "https://tobias-gatschet.ch/",
  sameAs: ["https://www.linkedin.com/in/tobias-gatschet-396441198/"],
};

function htmlWithJsonLd(value) {
  return `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
}

function docWith(value) {
  return { jsonLd: parseJsonLdScripts(htmlWithJsonLd(value)) };
}

test("parseJsonLdScripts liest gültiges JSON-LD und meldet defektes JSON", () => {
  const scripts = parseJsonLdScripts(
    `${htmlWithJsonLd({ "@type": "Person", name: "Test" })}<script type="application/ld+json">{kaputt</script>`
  );

  assert.equal(scripts.length, 2);
  assert.equal(scripts[0].data.name, "Test");
  assert.equal(scripts[0].error, null);
  assert.equal(scripts[1].data, null);
  assert.match(scripts[1].error, /JSON/);
});

test("findPersonSchema findet Person auch in Listen und @graph", () => {
  const scripts = parseJsonLdScripts(
    `${htmlWithJsonLd([
      { "@type": "WebSite", name: "Website" },
      { "@type": ["Thing", "Person"], name: "Tobias" },
    ])}${htmlWithJsonLd({ "@graph": [{ "@type": "Person", name: "Aus Graph" }] })}`
  );

  assert.equal(findPersonSchema(scripts).name, "Tobias");
  assert.equal(findPersonSchema(scripts.slice(1)).name, "Aus Graph");
  assert.equal(findPersonSchema([]), null);
});

test("validatePersonSchema verlangt Name, Rolle und URL (harte Fehler)", () => {
  assert.deepEqual(validatePersonSchema(PERSON), []);

  const issues = validatePersonSchema({ name: "Tobias Gatschet" });
  assert.equal(issues.length, 2);
  assert.ok(issues.some((issue) => issue.includes("jobTitle")));
  assert.ok(issues.some((issue) => issue.includes("url")));
});

test("personSchemaWarnings meldet eine fehlende LinkedIn-URL nur als Warnung", () => {
  assert.deepEqual(personSchemaWarnings(PERSON), []);
  assert.deepEqual(
    personSchemaWarnings({ ...PERSON, sameAs: ["https://x.com/GatschetTobias"] }),
    ["Person-JSON-LD ohne LinkedIn-URL in sameAs"]
  );
  assert.equal(personSchemaWarnings({ ...PERSON, sameAs: undefined }).length, 1);
});

test("pageCandidates akzeptiert Ordner- und flache Ausgabe", () => {
  // Eleventy schreibt src/aboutme.html als dist/aboutme/index.html.
  assert.deepEqual(pageCandidates("aboutme/index.html"), [
    "aboutme/index.html",
    "aboutme.html",
  ]);
  assert.deepEqual(pageCandidates("aboutme.html"), [
    "aboutme.html",
    "aboutme/index.html",
  ]);
  assert.deepEqual(pageCandidates("index.html"), ["index.html"]);
});

test("collectPersonPageIssues meldet fehlende Seiten statt sie zu überspringen", () => {
  const issues = collectPersonPageIssues(new Map(), ["index.html", "aboutme/index.html"]);

  assert.equal(issues.length, 2);
  assert.deepEqual(
    issues.map((issue) => issue.file),
    ["index.html", "aboutme/index.html"]
  );
  for (const issue of issues) {
    assert.equal(issue.severity, "error");
    assert.match(issue.message, /fehlt in dist\//);
    assert.match(issue.detail, new RegExp(issue.file.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }
});

test("collectPersonPageIssues nutzt den tatsächlichen Ausgabepfad der Seite", () => {
  const documents = new Map([
    ["index.html", docWith(PERSON)],
    ["aboutme/index.html", docWith(PERSON)],
  ]);

  assert.deepEqual(collectPersonPageIssues(documents, ["index.html", "aboutme.html"]), []);
});

test("collectPersonPageIssues prüft das Person-Schema jeder Seite", () => {
  const documents = new Map([
    ["index.html", docWith(PERSON)],
    ["aboutme/index.html", docWith({ "@type": "WebSite" })],
  ]);

  const issues = collectPersonPageIssues(documents, documents.keys());

  assert.equal(issues.length, 1);
  assert.equal(issues[0].file, "aboutme/index.html");
  assert.equal(issues[0].severity, "error");
  assert.match(issues[0].message, /Person-JSON-LD fehlt/);
  assert.deepEqual(
    collectPersonPageIssues(new Map([["index.html", documents.get("index.html")]]), [
      "index.html",
    ]),
    []
  );
});

test("collectPersonPageIssues macht aus fehlendem LinkedIn nur eine Warnung", () => {
  const { sameAs, ...withoutSameAs } = PERSON;
  const documents = new Map([
    ["index.html", docWith(withoutSameAs)],
    ["aboutme/index.html", docWith(withoutSameAs)],
  ]);

  const issues = collectPersonPageIssues(documents, ["index.html", "aboutme/index.html"]);

  assert.equal(issues.length, 2);
  for (const issue of issues) {
    assert.equal(issue.severity, "warning");
    assert.match(issue.message, /LinkedIn/);
  }
});
