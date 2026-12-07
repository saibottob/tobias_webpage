const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { cacheBust } = require("../lib/cache-bust");

function build(t, files) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), "cache-bust-"));
  t.after(() => fs.rmSync(dist, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dist, name)), { recursive: true });
    fs.writeFileSync(path.join(dist, name), content);
  }
  cacheBust(dist);
  return (name) => fs.readFileSync(path.join(dist, name), "utf8");
}

// Die aufgeteilten Stylesheets (base.css, components.css, pages.css) werden
// alle in base.html verlinkt; base.css importiert zusätzlich variables.css.
const files = (color) => ({
  "index.html":
    '<link href="/css/base.css"><link href="/css/components.css"><link href="/css/pages.css"><script src="/js/main.js"></script><a href="https://example.com/x.js">x</a>',
  "css/base.css": '@import "variables.css";',
  "css/components.css": ".btn { color: var(--c); }",
  "css/pages.css": ".hero { padding: 1rem; }",
  "css/variables.css": `:root { --c: ${color}; }`,
  "js/main.js": 'import "./nav.js";',
  "js/nav.js": "export default 1;",
});

test("lokale CSS- und JS-Verweise bekommen einen Inhalts-Hash, externe nicht", (t) => {
  const read = build(t, files("red"));
  for (const sheet of ["base", "components", "pages"]) {
    assert.match(read("index.html"), new RegExp(`/css/${sheet}\\.css\\?v=[0-9a-f]{10}"`));
  }
  assert.match(read("index.html"), /\/js\/main\.js\?v=[0-9a-f]{10}"/);
  assert.match(read("index.html"), /"https:\/\/example\.com\/x\.js"/);
  assert.match(read("css/base.css"), /variables\.css\?v=[0-9a-f]{10}/);
  assert.match(read("js/main.js"), /\.\/nav\.js\?v=[0-9a-f]{10}/);
});

test("eine geänderte Abhängigkeit ändert nur die Version der abhängigen Datei", (t) => {
  const version = (read, name) => read("index.html").match(new RegExp(`${name}\\.css\\?v=([0-9a-f]+)`))[1];
  const red = build(t, files("red"));
  const blue = build(t, files("blue"));
  // variables.css ändert sich, also auch die Version des importierenden base.css
  assert.notEqual(version(red, "base"), version(blue, "base"));
  // die unabhängigen Stylesheets und Skripte behalten ihre Version
  assert.equal(version(red, "components"), version(blue, "components"));
  assert.equal(version(red, "pages"), version(blue, "pages"));
  const jsVersion = (read) => read("index.html").match(/main\.js\?v=([0-9a-f]+)/)[1];
  assert.equal(jsVersion(red), jsVersion(blue));
});
