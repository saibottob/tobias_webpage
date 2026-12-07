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

const files = (color) => ({
  "index.html": '<link href="/css/site.css"><script src="/js/main.js"></script><a href="https://example.com/x.js">x</a>',
  "css/site.css": '@import "variables.css";',
  "css/variables.css": `:root { --c: ${color}; }`,
  "js/main.js": 'import "./nav.js";',
  "js/nav.js": "export default 1;",
});

test("lokale CSS- und JS-Verweise bekommen einen Inhalts-Hash, externe nicht", (t) => {
  const read = build(t, files("red"));
  assert.match(read("index.html"), /\/css\/site\.css\?v=[0-9a-f]{10}"/);
  assert.match(read("index.html"), /\/js\/main\.js\?v=[0-9a-f]{10}"/);
  assert.match(read("index.html"), /"https:\/\/example\.com\/x\.js"/);
  assert.match(read("css/site.css"), /variables\.css\?v=[0-9a-f]{10}/);
  assert.match(read("js/main.js"), /\.\/nav\.js\?v=[0-9a-f]{10}/);
});

test("eine geänderte Abhängigkeit ändert die Version der importierenden Datei", (t) => {
  const version = (read, name) => read("index.html").match(new RegExp(`${name}\\?v=([0-9a-f]+)`))[1];
  const red = build(t, files("red"));
  const blue = build(t, files("blue"));
  assert.notEqual(version(red, "site\\.css"), version(blue, "site\\.css"));
  assert.equal(version(red, "main\\.js"), version(blue, "main\\.js"));
});
