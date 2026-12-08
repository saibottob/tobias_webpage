const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const root = path.resolve(__dirname, "..");
const hudPath = path.join(root, "src/js/hero/hud.js");

// hero/hud.js und hero/simulation.js sind ES-Module ohne Three.js und ohne
// Browser-Abhängigkeit. Sie lassen sich direkt laden.
let hudPromise = null;

function loadHud() {
  if (!hudPromise) hudPromise = import(pathToFileURL(hudPath).href);
  return hudPromise;
}

function makeState(overrides = {}) {
  return {
    h: 9.5,
    pv: 4.26,
    load: 1.04,
    soc: 45.6,
    charge: 0,
    dis: 0,
    tank: 40.4,
    rain: 0,
    irr: 0,
    exp: 0,
    imp: 0,
    ...overrides,
  };
}

/** Minimales DOM-Element, das nur die genutzten Felder bereitstellt. */
function makeElement() {
  return {
    textContent: "",
    attributes: {},
    clicks: [],
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
    addEventListener(type, handler) {
      if (type === "click") this.clicks.push(handler);
    },
    click() {
      this.clicks.forEach((handler) => handler());
    },
  };
}

test("hudValues formatiert die Simulationswerte wie bisher", async () => {
  const { hudValues } = await loadHud();

  const values = hudValues(makeState(), "Raumplanung");
  assert.deepEqual(values, {
    time: "09:30 · Morgen",
    pv: "4.3 kW",
    load: "1.0 kW",
    soc: "46 %",
    grid: "ausgeglichen",
    water: "40 %",
    town: "Raumplanung",
  });
});

test("hudValues zeigt Laden, Entladen, Regen und Garten an", async () => {
  const { hudValues } = await loadHud();

  const charging = hudValues(makeState({ charge: 2 }), "Mitsprache");
  assert.equal(charging.soc, "46 % ↑");

  const discharging = hudValues(makeState({ dis: 2 }), "Mitsprache");
  assert.equal(discharging.soc, "46 % ↓");

  const rain = hudValues(makeState({ rain: 0.5 }), "Mitsprache");
  assert.equal(rain.water, "40 % ↑ Regen");

  const irrigation = hudValues(makeState({ irr: 0.5 }), "Mitsprache");
  assert.equal(irrigation.water, "40 % ↓ Garten");
});

test("hudValues kennzeichnet Netzbezug und Einspeisung", async () => {
  const { hudValues } = await loadHud();

  assert.equal(hudValues(makeState({ imp: 2.5 }), "x").grid, "↓ 2.5 kW");
  assert.equal(hudValues(makeState({ exp: 2.5 }), "x").grid, "↑ 2.5 kW");
  // Unterhalb der Schwelle gilt der Austausch als ausgeglichen.
  assert.equal(hudValues(makeState({ imp: 0.04 }), "x").grid, "ausgeglichen");
});

test("hudTopic wechselt die Gemeinde-Themen im Sechs-Sekunden-Takt", async () => {
  const { HUD_TOPICS, hudTopic } = await loadHud();

  assert.equal(hudTopic(0), HUD_TOPICS[0]);
  assert.equal(hudTopic(5.99), HUD_TOPICS[0]);
  assert.equal(hudTopic(6), HUD_TOPICS[1]);
  assert.equal(hudTopic(6 * HUD_TOPICS.length), HUD_TOPICS[0]);
});

test("updateHud schreibt nur in die übergebenen Elemente", async () => {
  const { updateHud } = await loadHud();
  const time = makeElement();
  const town = makeElement();

  updateHud({ time, town, pv: null }, makeState(), 0);

  assert.equal(time.textContent, "09:30 · Morgen");
  assert.equal(town.textContent, "Rahmenbedingungen");
  // Nicht übergebene Elemente werden übersprungen, ohne zu werfen.
  updateHud({}, makeState(), 0);
});

test("createHud aktualisiert das DOM höchstens alle 0,2 Sekunden", async () => {
  const { createHud } = await loadHud();
  const time = makeElement();
  const hud = createHud({ time });

  assert.equal(hud.update(makeState({ h: 9.5 }), 0, 0.1), true);
  assert.equal(time.textContent, "09:30 · Morgen");

  // Innerhalb des Intervalls bleibt das DOM unverändert.
  assert.equal(hud.update(makeState({ h: 10.5 }), 0, 0.1), false);
  assert.equal(time.textContent, "09:30 · Morgen");

  // Nach Ablauf des Intervalls wird wieder geschrieben.
  assert.equal(hud.update(makeState({ h: 12.5 }), 0, 0.1), true);
  assert.equal(time.textContent, "12:30 · Mittag");
});

test("createPauseToggle schaltet Zustand, Beschriftung und ARIA-Attribute", async () => {
  const { createPauseToggle } = await loadHud();
  const button = makeElement();
  const changes = [];
  const pause = createPauseToggle(button, { onChange: (p) => changes.push(p) });

  assert.equal(pause.paused, false);
  assert.equal(button.attributes["aria-pressed"], "false");
  assert.equal(button.attributes["aria-label"], "Animation pausieren");
  assert.equal(button.textContent, "❚❚");
  assert.equal(button.clicks.length, 1);

  button.click();
  assert.equal(pause.paused, true);
  assert.equal(button.attributes["aria-pressed"], "true");
  assert.equal(button.attributes["aria-label"], "Animation fortsetzen");
  assert.equal(button.textContent, "▶");

  button.click();
  assert.equal(pause.paused, false);
  assert.equal(button.attributes["aria-pressed"], "false");
  assert.equal(button.attributes["aria-label"], "Animation pausieren");
  assert.equal(button.textContent, "❚❚");

  pause.set(true);
  assert.equal(pause.paused, true);
  assert.equal(button.textContent, "▶");

  // `set` meldet die Änderung wie `toggle` über onChange.
  assert.deepEqual(changes, [true, false, true]);
});

test("createPauseToggle meldet set() nur bei echter Änderung", async () => {
  const { createPauseToggle } = await loadHud();
  const button = makeElement();
  const changes = [];
  const pause = createPauseToggle(button, { onChange: (p) => changes.push(p) });

  assert.equal(pause.set(true), true);
  assert.equal(button.attributes["aria-pressed"], "true");
  assert.equal(button.textContent, "▶");
  assert.deepEqual(changes, [true]);

  // Derselbe Zustand erneut gesetzt: keine Änderung, keine Meldung.
  pause.set(true);
  assert.deepEqual(changes, [true]);

  pause.set(false);
  assert.equal(button.attributes["aria-pressed"], "false");
  assert.equal(button.textContent, "❚❚");
  assert.deepEqual(changes, [true, false]);

  // Nicht-boolesche Werte werden wie bisher auf Boolean abgebildet.
  pause.set(1);
  assert.equal(pause.paused, true);
  assert.deepEqual(changes, [true, false, true]);
});

test("createPauseToggle startet mit der Beschriftung aus dem HTML", async () => {
  const { createPauseToggle } = await loadHud();
  const button = makeElement();
  const changes = [];

  createPauseToggle(button, { onChange: (p) => changes.push(p) });

  // Entspricht dem Ausgangs-Markup von #hud-pause in src/index.html.
  assert.equal(button.attributes["aria-pressed"], "false");
  assert.equal(button.attributes["aria-label"], "Animation pausieren");
  assert.equal(button.textContent, "❚❚");
  // Die Initialisierung ist keine Zustandsänderung.
  assert.deepEqual(changes, []);
});

test("createPauseToggle kommt ohne Button aus", async () => {
  const { createPauseToggle } = await loadHud();
  const pause = createPauseToggle(null);

  assert.equal(pause.paused, false);
  assert.doesNotThrow(() => pause.toggle());
  assert.equal(pause.paused, true);
});

test("hud.js nutzt keine globalen Selektoren und kein Three.js", () => {
  const source = fs.readFileSync(hudPath, "utf8");

  assert.ok(!/\brequire\s*\(/.test(source), "kein require");
  assert.ok(!/["']three["']/.test(source), "kein Three.js");
  assert.ok(!/\bgetElementById\b/.test(source), "kein getElementById");
  assert.ok(!/\bquerySelector/.test(source), "kein querySelector");
  assert.ok(!/\bdocument\b/.test(source), "kein Zugriff auf document");
  assert.ok(!/\bwindow\b/.test(source), "kein Zugriff auf window");
});

test("keine Funktion in hud.js ist länger als 80 Zeilen", () => {
  const lines = fs.readFileSync(hudPath, "utf8").split("\n");
  const lengths = [];

  lines.forEach((line, index) => {
    const start = /^(?:export\s+)?function\s+(\w+)/.exec(line);
    if (!start) return;
    let depth = 0;
    let end = index;
    for (let i = index; i < lines.length; i++) {
      for (const char of lines[i]) {
        if (char === "{") depth++;
        else if (char === "}") depth--;
      }
      if (depth === 0) {
        end = i;
        break;
      }
    }
    assert.ok(end > index, `Ende von ${start[1]} gefunden`);
    lengths.push({ name: start[1], lines: end - index + 1 });
  });

  assert.ok(lengths.length >= 5, "die Funktionen wurden gefunden");
  lengths.forEach(({ name, lines: count }) => {
    assert.ok(count <= 80, `${name} ist ${count} Zeilen lang`);
  });
});
