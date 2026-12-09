const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const linesPath = path.join(root, "src/js/hero/text-lines.js");

// text-lines.js ist ein ES-Modul ohne Browser-Abhängigkeit; es arbeitet nur mit
// übergebenen Elementen (wie hero/hud.js) und lässt sich deshalb direkt laden.
let linesPromise = null;

function loadLines() {
  if (!linesPromise) linesPromise = import(pathToFileURL(linesPath).href);
  return linesPromise;
}

/** Minimales Zeilen-Element mit den von prepareRevealLine genutzten Feldern. */
function makeLine(html) {
  const children = [];
  return {
    ownerDocument: {
      createElement(tagName) {
        return { tagName, className: "", innerHTML: "", style: {} };
      },
    },
    innerHTML: html,
    replaceChildren(node) {
      children.length = 0;
      children.push(node);
    },
    children,
  };
}

test("prepareRevealLine verpackt den Zeileninhalt und setzt den Startversatz", async () => {
  const { prepareRevealLine, REVEAL_LINE_CLASS, REVEAL_LINE_OFFSET } = await loadLines();

  const line = makeLine("Energie.");
  const inner = prepareRevealLine(line);

  assert.equal(line.children.length, 1);
  assert.equal(line.children[0], inner);
  assert.equal(inner.tagName, "span");
  assert.equal(inner.className, REVEAL_LINE_CLASS);
  assert.equal(inner.innerHTML, "Energie.");
  assert.equal(inner.style.transform, `translateY(${REVEAL_LINE_OFFSET})`);
});

test("prepareRevealLine erhält Markup mehrzeiliger Zeilen", async () => {
  const { prepareRevealLine } = await loadLines();

  const roleLine = makeLine("Smart Energy Specialist");
  const accentLine = makeLine('Lösungen. <em>Einblicke.</em>');

  const roleInner = prepareRevealLine(roleLine);
  const accentInner = prepareRevealLine(accentLine);

  // Die Rollenzeile (Klasse line--role im Template) bleibt unverändert lesbar.
  assert.equal(roleInner.innerHTML, "Smart Energy Specialist");
  assert.equal(accentInner.innerHTML, 'Lösungen. <em>Einblicke.</em>');
});

test("prepareRevealLine arbeitet jede Zeile unabhängig ab", async () => {
  const { prepareRevealLine } = await loadLines();

  const lines = ["Energie.", "Lösungen.", "Einblicke.", "Smart Energy Specialist"].map(makeLine);
  const inner = lines.map(prepareRevealLine);

  assert.equal(inner.length, 4);
  assert.deepEqual(
    inner.map((el) => el.innerHTML),
    ["Energie.", "Lösungen.", "Einblicke.", "Smart Energy Specialist"]
  );
  for (const [index, line] of lines.entries()) {
    assert.equal(line.children[0], inner[index]);
  }
});
