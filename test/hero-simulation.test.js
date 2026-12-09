const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { build } = require("esbuild");

const root = path.resolve(__dirname, "..");
const simulationPath = path.join(root, "src/js/hero/simulation.js");
const heroPath = path.join(root, "src/js/hero.js");
// Echte Three.js-Bibliothek; nur der WebGL-Renderer wird im Test ersetzt.
const threePath = path.join(path.dirname(require.resolve("three")), "three.module.js");

// hero/simulation.js ist ein ES-Modul ohne Abhängigkeiten. Es wird direkt
// geladen – ohne Browser, ohne Three.js und ohne Bündelung.
let simulationPromise = null;

function loadSimulation() {
  if (!simulationPromise) {
    simulationPromise = import(pathToFileURL(simulationPath).href);
  }
  return simulationPromise;
}

/** Simuliert `steps` Schritte und liefert den Zustand nach jedem Schritt. */
async function runSteps(options = {}, steps = 1, { dt = 0.05, t0 = 0 } = {}) {
  const { createSimulation, stepSimulation, smoothSimulation } =
    await loadSimulation();
  const sim = createSimulation(options);
  const smooth = { ...sim };
  const frames = [];
  for (let i = 0; i < steps; i++) {
    const t = t0 + i * dt;
    stepSimulation(sim, dt, t);
    smoothSimulation(smooth, sim, dt);
    frames.push({ ...sim });
  }
  return frames;
}

const STEPS_PER_DAY = 1920; // 96 s pro Tag bei dt = 0.05 s
const close = (a, b, epsilon = 1e-9) =>
  Math.abs(a - b) <= epsilon * Math.max(1, Math.abs(a), Math.abs(b));

test("Tagesverlauf: Solarertrag folgt der Sonne", async () => {
  const { solarFactor, solarPower } = await loadSimulation();
  const power = (h) => solarPower(solarFactor(h), 0.88, 0);

  assert.equal(power(0), 0, "nachts keine Sonne");
  assert.equal(power(4), 0);
  assert.equal(power(22), 0);

  const morning = power(8);
  const noon = power(12.5);
  const evening = power(17);
  assert.ok(morning > 0, "morgens liefert die PV-Anlage Strom");
  assert.ok(noon > morning, "mittags mehr als morgens");
  assert.ok(noon > evening, "mittags mehr als abends");
  assert.ok(noon > 6, "Spitzenleistung liegt bei über 6 kW");

  // Regen dämpft den Ertrag, Wolken ebenso.
  assert.ok(solarPower(solarFactor(12.5), 0.88, 1) < noon);
  assert.ok(solarPower(solarFactor(12.5), 0.76, 0) < noon);
});

test("Simulation läuft im Tagesrhythmus und bleibt im Wertebereich", async () => {
  const frames = await runSteps({}, STEPS_PER_DAY + 1);

  frames.forEach((frame) => {
    assert.ok(frame.h >= 0 && frame.h < 24, `Stunde ${frame.h}`);
    assert.ok(frame.pv >= 0, "PV-Ertrag ist nie negativ");
    assert.ok(frame.load > 0, "es gibt immer eine Grundlast");
    assert.ok(frame.soc >= 0 && frame.soc <= 100, `Speicher ${frame.soc}`);
    assert.ok(frame.tank >= 0 && frame.tank <= 100, `Tank ${frame.tank}`);
  });

  const hours = frames.map((f) => f.h);
  assert.ok(
    hours.some((h) => h < 6) && hours.some((h) => h > 18),
    "die Simulation durchläuft einen ganzen Tag"
  );
  assert.ok(Math.max(...frames.map((f) => f.pv)) > 5, "mittags gibt es Ertrag");
  assert.ok(Math.min(...frames.map((f) => f.pv)) === 0, "nachts kein Ertrag");
});

test("Speicher wird nicht negativ und lädt nicht über 100 %", async () => {
  // Drei Tage, bewusst mit leerem Speicher und leerem Tank gestartet.
  const frames = await runSteps({ soc: 0, tank: 0 }, STEPS_PER_DAY * 3);

  let charged = false;
  let discharged = false;
  frames.forEach((frame) => {
    assert.ok(frame.soc >= 0, "Speicherstand fällt nie unter 0 %");
    assert.ok(frame.soc <= 100, "Speicherstand steigt nicht über 100 %");
    assert.ok(frame.tank >= 0, "Regenwassertank fällt nie unter 0 %");
    assert.ok(frame.tank <= 100, "Regenwassertank läuft nicht über");
    if (frame.charge > 0) charged = true;
    if (frame.dis > 0) discharged = true;
    assert.ok(!(frame.charge > 0 && frame.dis > 0), "laden und entladen zugleich");
  });

  assert.ok(charged, "tagsüber wird geladen");
  assert.ok(discharged, "nachts wird entladen");
});

test("Bilanz: Solar plus Entladung deckt Verbrauch, Ladung und Netzaustausch", async () => {
  const frames = await runSteps({}, STEPS_PER_DAY * 2);

  frames.forEach((f) => {
    assert.ok(close(f.pv + f.dis, f.load + f.charge + f.exp - f.imp), "Energiebilanz");
    assert.ok(!(f.exp > 0 && f.imp > 0), "kein gleichzeitiger Bezug und Einspeisung");
    assert.ok(f.exp >= 0 && f.imp >= 0, "Leistungen sind nicht negativ");
    assert.equal(f.direct, Math.min(f.pv, f.load));
    // Ohne Entladung gilt die reine Solarbilanz.
    if (f.dis === 0) {
      assert.ok(close(f.pv, f.load + f.charge + f.exp - f.imp), "Solarbilanz");
    }
  });
});

test("Netzleistung ist positiv beim Bezug und negativ bei Einspeisung", async () => {
  const { gridNet } = await loadSimulation();
  assert.ok(close(gridNet({ exp: 0, imp: 2.5 }), 2.5));
  assert.ok(close(gridNet({ exp: 3, imp: 0 }), -3));
  assert.equal(gridNet({ exp: 0, imp: 0 }), 0);
});

test("levelOf bildet eine Leistung auf eine Flussstärke zwischen 0 und 1 ab", async () => {
  const { levelOf } = await loadSimulation();

  assert.equal(levelOf(0), 0, "ohne Leistung fliesst nichts");
  assert.equal(levelOf(0.049), 0, "unter der Schwelle fliesst nichts");
  assert.ok(levelOf(0.05) > 0.25, "ab der Schwelle beginnt der Fluss");
  assert.ok(levelOf(0.05) <= 1);

  // Standardmaximum ist 4 kW, darüber wird auf 1 begrenzt.
  assert.ok(close(levelOf(2), 0.75));
  assert.equal(levelOf(4), 1);
  assert.equal(levelOf(100), 1);
  assert.equal(levelOf(100, 4), 1);

  // Grössere Leistung ergibt immer einen stärkeren Fluss.
  assert.ok(levelOf(3) > levelOf(1));
});

test("Leistungsbilanz achtet auf Speichergrenzen und Ladeleistung", async () => {
  const { energyBalance } = await loadSimulation();

  // Überschuss lädt mit maximal 3 kW, der Rest wird eingespeist.
  const surplus = energyBalance(8, 2, 50);
  assert.equal(surplus.direct, 2);
  assert.equal(surplus.charge, 3);
  assert.equal(surplus.exp, 3);
  assert.equal(surplus.imp, 0);

  // Voller Speicher nimmt nichts mehr auf.
  const full = energyBalance(8, 2, 98);
  assert.equal(full.charge, 0);
  assert.equal(full.exp, 6);

  // Defizit entlädt mit maximal 3 kW, der Rest kommt aus dem Netz.
  const deficit = energyBalance(0, 5, 50);
  assert.equal(deficit.discharge, 3);
  assert.equal(deficit.imp, 2);

  // Tiefentladung wird vermieden.
  const empty = energyBalance(0, 5, 12);
  assert.equal(empty.discharge, 0);
  assert.equal(empty.imp, 5);
});

test("E-Auto pendelt zwischen Parkplatz und Carport", async () => {
  const { carPosition, CAR_PARK_X } = await loadSimulation();

  assert.deepEqual(carPosition(8), { carX: 10, parked: false });
  assert.deepEqual(carPosition(12), { carX: CAR_PARK_X, parked: true });
  assert.deepEqual(carPosition(20), { carX: 10, parked: false });

  // Die Einfahrt wird stetig durchfahren.
  const arriving = carPosition(9.45).carX;
  assert.ok(arriving < 10 && arriving > CAR_PARK_X);
});

test("HUD-Hilfen liefern Uhrzeit und Tagesphase", async () => {
  const { formatTime, dayPhase } = await loadSimulation();

  assert.equal(formatTime(0), "00:00");
  assert.equal(formatTime(9.5), "09:30");
  assert.equal(formatTime(23.99), "23:59");

  assert.equal(dayPhase(3), "Nacht");
  assert.equal(dayPhase(8), "Morgen");
  assert.equal(dayPhase(12), "Mittag");
  assert.equal(dayPhase(16), "Nachmittag");
  assert.equal(dayPhase(20), "Abend");
  assert.equal(dayPhase(23), "Nacht");
});

test("Flussstärken bleiben zwischen 0 und 1", async () => {
  const { flowLevels } = await loadSimulation();
  const frames = await runSteps({}, 400);

  frames.forEach((frame) => {
    const levels = flowLevels(frame, 3);
    Object.entries(levels).forEach(([id, level]) => {
      assert.ok(level >= 0 && level <= 1, `${id}: ${level}`);
    });
  });
});

test("Simulation ist deterministisch", async () => {
  const a = await runSteps({}, 200);
  const b = await runSteps({}, 200);
  assert.deepEqual(a, b);
});

test("simulation.js kennt weder Three.js noch die Browser-Umgebung", () => {
  const source = fs.readFileSync(simulationPath, "utf8");

  assert.ok(!/^\s*import\s/m.test(source), "keine Importe");
  assert.ok(!/\brequire\s*\(/.test(source), "kein require");
  assert.ok(!/["']three["']/.test(source), "kein Three.js");

  const globals = [
    "document",
    "window",
    "navigator",
    "localStorage",
    "requestAnimationFrame",
    "IntersectionObserver",
  ];
  globals.forEach((name) => {
    assert.ok(
      !new RegExp(`\\b${name}\\b`).test(source),
      `kein Zugriff auf ${name}`
    );
  });
});

/**
 * Führt `hero.js` ohne Browser aus: Three.js läuft echt (ausser dem
 * WebGL-Renderer), DOM und Animation-Frames sind minimale Attrappen. Die
 * Simulation wird von einer Hülle umschlossen, die ihre Aufrufe mitschreibt.
 * So fällt jeder verbliebene Verweis auf eine entfernte Hilfsfunktion als
 * ReferenceError auf, und die HUD-Ausgabe lässt sich gegen die echten
 * Simulationswerte prüfen.
 */
async function runHeroScene(frames = 3) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hero-scene-"));
  const bundlePath = path.join(tmpDir, "hero.bundle.mjs");
  const rafQueue = [];
  const elements = new Map();

  const makeElement = (id) => ({
    id,
    textContent: "",
    innerHTML: "",
    className: "",
    dataset: {},
    style: { setProperty() {}, transform: "" },
    classList: { add() {}, remove() {} },
    setAttribute() {},
    appendChild() {},
    addEventListener() {},
  });

  const documentStub = {
    hidden: false,
    documentElement: {
      dataset: { theme: "dark" },
      classList: { add() {} },
    },
    createElement(tag) {
      if (tag !== "canvas") return makeElement(tag);
      return {
        width: 0,
        height: 0,
        getContext() {
          return {
            createRadialGradient: () => ({ addColorStop() {} }),
            fillRect() {},
            set fillStyle(_value) {},
          };
        },
      };
    },
    getElementById(id) {
      if (!elements.has(id)) elements.set(id, makeElement(id));
      return elements.get(id);
    },
  };

  const saved = {
    document: globalThis.document,
    window: globalThis.window,
    IntersectionObserver: globalThis.IntersectionObserver,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    heroSimCalls: globalThis.__heroSimCalls,
  };

  const stubPlugin = {
    name: "hero-test-stubs",
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^three$/ }, () => ({
        path: path.join(tmpDir, "three-stub.js"),
      }));
      // hero.js importiert die Simulation direkt, hero/scene.js und
      // hero/hud.js relativ aus dem hero/-Ordner.
      pluginBuild.onResolve(
        { filter: /^(?:\.\/hero\/|\.\/)simulation\.js$/ },
        () => ({ path: path.join(tmpDir, "simulation-stub.js") })
      );
    },
  };

  fs.writeFileSync(
    path.join(tmpDir, "three-stub.js"),
    `export * from ${JSON.stringify(threePath)};\n` +
      "export class WebGLRenderer {\n" +
      "  setPixelRatio() {}\n" +
      "  setSize() {}\n" +
      "  render() {}\n" +
      "}\n"
  );
  fs.writeFileSync(
    path.join(tmpDir, "simulation-stub.js"),
    `import * as sim from ${JSON.stringify(simulationPath)};\n` +
      `export * from ${JSON.stringify(simulationPath)};\n` +
      "const calls = { create: 0, step: 0, smooth: 0, flow: 0, states: [] };\n" +
      "globalThis.__heroSimCalls = calls;\n" +
      "export const createSimulation = (...args) => { calls.create += 1; return sim.createSimulation(...args); };\n" +
      "export const stepSimulation = (state, ...args) => {\n" +
      "  calls.step += 1;\n" +
      "  const result = sim.stepSimulation(state, ...args);\n" +
      "  calls.states.push({ ...result });\n" +
      "  return result;\n" +
      "};\n" +
      "export const smoothSimulation = (...args) => { calls.smooth += 1; return sim.smoothSimulation(...args); };\n" +
      "export const flowLevels = (...args) => { calls.flow += 1; return sim.flowLevels(...args); };\n"
  );

  try {
    await build({
      entryPoints: [heroPath],
      outfile: bundlePath,
      bundle: true,
      format: "esm",
      platform: "neutral",
      plugins: [stubPlugin],
      logLevel: "silent",
    });

    globalThis.document = documentStub;
    globalThis.window = {
      innerWidth: 1280,
      innerHeight: 800,
      devicePixelRatio: 1,
      addEventListener() {},
    };
    globalThis.IntersectionObserver = class {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback([{ isIntersecting: true }]);
      }
      disconnect() {}
    };
    globalThis.requestAnimationFrame = (callback) => rafQueue.push(callback);

    const { initHero } = await import(pathToFileURL(bundlePath).href);
    assert.doesNotThrow(
      () => initHero({ clientWidth: 1280, clientHeight: 800 }),
      "initHero läuft ohne verbliebene Verweise auf entfernte Hilfsfunktionen"
    );

    for (let i = 0; i < frames; i++) {
      const nextFrame = rafQueue.shift();
      assert.ok(nextFrame, `Frame ${i + 1} wurde angefordert`);
      assert.doesNotThrow(() => nextFrame(), `Frame ${i + 1} läuft fehlerfrei`);
    }

    return {
      calls: globalThis.__heroSimCalls,
      elements,
    };
  } finally {
    globalThis.document = saved.document;
    globalThis.window = saved.window;
    globalThis.IntersectionObserver = saved.IntersectionObserver;
    globalThis.requestAnimationFrame = saved.requestAnimationFrame;
    if (saved.heroSimCalls === undefined) delete globalThis.__heroSimCalls;
    else globalThis.__heroSimCalls = saved.heroSimCalls;
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

test("hero.js verwendet die Simulationswerte für Szene und HUD", async () => {
  const { calls, elements } = await runHeroScene(3);
  const { formatTime, dayPhase } = await loadSimulation();

  assert.equal(calls.create, 1, "die Simulation wird einmal erzeugt");
  assert.ok(calls.step >= 3, "jeder Frame rechnet einen Simulationsschritt");
  assert.equal(calls.smooth, calls.step, "jeder Schritt wird geglättet");
  assert.ok(calls.flow >= calls.step, `die Flussstärken kommen aus der Simulation (flow=${calls.flow}, step=${calls.step})`);
  assert.ok(calls.states.length >= 3, "der Zustand pro Schritt liegt vor");

  // Die HUD-Zeit stammt direkt aus dem simulierten Zustand.
  const hudTime = elements.get("hud-time").textContent;
  assert.ok(
    calls.states.some((state) => hudTime === `${formatTime(state.h)} · ${dayPhase(state.h)}`),
    `HUD-Zeit ${hudTime} entspricht einem Simulationsschritt`
  );

  const hudSoc = elements.get("hud-soc").textContent;
  assert.ok(
    calls.states.some((state) => hudSoc.startsWith(`${Math.round(state.soc)} %`)),
    `HUD-Speicher ${hudSoc} entspricht einem Simulationsschritt`
  );

  ["hud-pv", "hud-load", "hud-grid", "hud-water"].forEach((id) => {
    assert.notEqual(elements.get(id).textContent, "", `${id} wurde gefüllt`);
  });
});

test("hero.js lässt sich mit der Simulation bündeln", async () => {
  const result = await build({
    entryPoints: [heroPath],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    external: ["three"],
  });

  const bundle = result.outputFiles[0].text;
  assert.ok(bundle.includes("stepSimulation"), "Simulation steckt im Bundle");
  assert.ok(bundle.length > 0);
});

test("keine Funktion in simulation.js ist länger als 80 Zeilen", () => {
  const lines = fs.readFileSync(simulationPath, "utf8").split("\n");
  const lengths = [];

  lines.forEach((line, index) => {
    const start = /^export function (\w+)/.exec(line);
    if (!start) return;
    const end = lines.indexOf("}", index);
    assert.ok(end > index, `Ende von ${start[1]} gefunden`);
    lengths.push({ name: start[1], lines: end - index + 1 });
  });

  assert.ok(lengths.length >= 10, "die Funktionen wurden gefunden");
  lengths.forEach(({ name, lines: count }) => {
    assert.ok(count <= 80, `${name} ist ${count} Zeilen lang`);
  });
});
