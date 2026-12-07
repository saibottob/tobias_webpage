const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { build } = require("esbuild");

const root = path.resolve(__dirname, "..");
const STUB_NAMESPACE = "hero-canvas-test-stub";

// hero-canvas.js ist ein Browser-Modul. Für den Test wird es mit esbuild
// gebündelt und die DOM-Helfer sowie die Three.js-Szene werden durch Stubs
// ersetzt. So lässt sich die Lade-Logik ohne Browser prüfen.
async function bundleHeroCanvas() {
  const result = await build({
    entryPoints: [path.join(root, "src/js/hero-canvas.js")],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    plugins: [
      {
        name: "hero-canvas-stubs",
        setup(build) {
          build.onResolve({ filter: /^\.\/dom\.js$/ }, () => ({
            path: "dom",
            namespace: STUB_NAMESPACE,
          }));
          build.onResolve({ filter: /^\/js\/hero\.js$/ }, () => ({
            path: "hero",
            namespace: STUB_NAMESPACE,
          }));
          build.onLoad(
            { filter: /.*/, namespace: STUB_NAMESPACE },
            (args) => {
              if (args.path === "dom") {
                return {
                  contents: [
                    "export let reduceMotion = false;",
                    "globalThis.__setHeroReduceMotion = (value) => { reduceMotion = Boolean(value); };",
                    "export const $ = () => globalThis.__heroCanvas;",
                  ].join("\n"),
                  loader: "js",
                };
              }
              if (args.path === "hero") {
                return {
                  contents: [
                    "export function initHero(canvas) {",
                    "  (globalThis.__heroCalls ||= []).push(canvas);",
                    "}",
                  ].join("\n"),
                  loader: "js",
                };
              }
              throw new Error(`Unbekannter Stub: ${args.path}`);
            }
          );
        },
      },
    ],
  });

  const source = result.outputFiles[0].text;
  return import(
    `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`
  );
}

let heroCanvasPromise = null;

function loadHeroCanvas() {
  if (!heroCanvasPromise) heroCanvasPromise = bundleHeroCanvas();
  return heroCanvasPromise;
}

class FakeIntersectionObserver {
  static instances = [];

  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.disconnected = false;
    FakeIntersectionObserver.instances.push(this);
  }

  observe(element) {
    this.element = element;
  }

  disconnect() {
    this.disconnected = true;
  }
}

function reset() {
  globalThis.__heroCanvas = { id: "hero-canvas" };
  globalThis.__heroCalls = [];
  globalThis.__setHeroReduceMotion(false);
  Object.defineProperty(globalThis.navigator, "connection", {
    value: undefined,
    configurable: true,
  });
  delete globalThis.IntersectionObserver;
  FakeIntersectionObserver.instances = [];
}

function setSaveData(saveData) {
  Object.defineProperty(globalThis.navigator, "connection", {
    value: { saveData },
    configurable: true,
  });
}

function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

test("lädt die Szene bei saveData gar nicht", async () => {
  const { initHeroCanvas } = await loadHeroCanvas();
  reset();
  setSaveData(true);
  globalThis.IntersectionObserver = FakeIntersectionObserver;

  initHeroCanvas();
  await tick();

  assert.equal(FakeIntersectionObserver.instances.length, 0);
  assert.equal(globalThis.__heroCalls.length, 0);
});

test("startet erst, wenn das Canvas sichtbar wird", async () => {
  const { initHeroCanvas } = await loadHeroCanvas();
  reset();
  setSaveData(false);
  globalThis.IntersectionObserver = FakeIntersectionObserver;

  initHeroCanvas();
  await tick();

  assert.equal(globalThis.__heroCalls.length, 0);
  assert.equal(FakeIntersectionObserver.instances.length, 1);

  const observer = FakeIntersectionObserver.instances[0];
  assert.equal(observer.element, globalThis.__heroCanvas);
  assert.equal(observer.options.rootMargin, "200px 0px");

  observer.callback([{ isIntersecting: false }]);
  await tick();
  assert.equal(globalThis.__heroCalls.length, 0);

  observer.callback([{ isIntersecting: true }]);
  await tick();
  assert.equal(globalThis.__heroCalls.length, 1);
  assert.equal(globalThis.__heroCalls[0], globalThis.__heroCanvas);
  assert.equal(observer.disconnected, true);

  // Weitere Einträge dürfen die Szene nicht erneut starten.
  observer.callback([{ isIntersecting: true }]);
  await tick();
  assert.equal(globalThis.__heroCalls.length, 1);
});

test("startet ohne IntersectionObserver sofort", async () => {
  const { initHeroCanvas } = await loadHeroCanvas();
  reset();
  setSaveData(false);

  initHeroCanvas();
  await tick();

  assert.equal(globalThis.__heroCalls.length, 1);
});

test("beachtet prefers-reduced-motion und fehlendes Canvas", async () => {
  const { initHeroCanvas } = await loadHeroCanvas();
  reset();
  setSaveData(false);
  globalThis.__setHeroReduceMotion(true);
  globalThis.IntersectionObserver = FakeIntersectionObserver;

  initHeroCanvas();
  await tick();
  assert.equal(globalThis.__heroCalls.length, 0);
  assert.equal(FakeIntersectionObserver.instances.length, 0);

  reset();
  setSaveData(false);
  globalThis.__heroCanvas = null;
  globalThis.IntersectionObserver = FakeIntersectionObserver;

  initHeroCanvas();
  await tick();
  assert.equal(globalThis.__heroCalls.length, 0);
  assert.equal(FakeIntersectionObserver.instances.length, 0);
});
