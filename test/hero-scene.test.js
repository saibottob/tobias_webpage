const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { build } = require("esbuild");

const root = path.resolve(__dirname, "..");
const scenePath = path.join(root, "src/js/hero/scene.js");
const heroPath = path.join(root, "src/js/hero.js");
const simulationPath = path.join(root, "src/js/hero/simulation.js");
const hudPath = path.join(root, "src/js/hero/hud.js");
const STUB_NAMESPACE = "hero-scene-test-stub";

/**
 * Minimales Three.js für den Szene-Test. Die Klassen speichern nur, was die
 * Szene tatsächlich liest und schreibt, und sammeln Materialien/Renderer für
 * die Prüfungen. So läuft `createScene` ohne WebGL und ohne Browser.
 */
const THREE_STUB = `
class Vector3 {
  constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
  copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
  clone() { return new Vector3(this.x, this.y, this.z); }
  add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  lerp(v, a) { this.x += (v.x - this.x) * a; this.y += (v.y - this.y) * a; this.z += (v.z - this.z) * a; return this; }
  setScalar(s) { this.x = this.y = this.z = s; return this; }
  toArray(array, offset = 0) { array[offset] = this.x; array[offset + 1] = this.y; array[offset + 2] = this.z; return array; }
  project() { this.x = 0; this.y = 0; this.z = 0; return this; }
}
class Vector2 {
  constructor(x = 0, y = 0) { this.x = x; this.y = y; }
}
class Color {
  constructor(hex = 0) { this.hex = hex; }
  setHex(hex) { this.hex = hex; return this; }
  copy(color) { this.hex = color.hex; return this; }
  lerp() { return this; }
  toArray(array, offset = 0) { array[offset] = 1; array[offset + 1] = 1; array[offset + 2] = 1; return array; }
}
class Material {
  constructor(params = {}) {
    Object.assign(this, params);
    this.color = new Color(params.color);
    this.opacity = params.opacity === undefined ? 1 : params.opacity;
    (globalThis.__materials ||= []).push(this);
  }
}
class MeshBasicMaterial extends Material {}
class LineBasicMaterial extends Material {}
class PointsMaterial extends Material {}
class SpriteMaterial extends Material {}
class Object3D {
  constructor() {
    this.position = new Vector3();
    this.rotation = { x: 0, y: 0, z: 0 };
    this.scale = new Vector3(1, 1, 1);
    this.children = [];
    this.visible = true;
    this.material = null;
  }
  add(...objects) { this.children.push(...objects); return this; }
  lookAt() {}
  localToWorld(vector) { return vector; }
}
class Scene extends Object3D {}
class Group extends Object3D {}
class Mesh extends Object3D {
  constructor(geometry, material) { super(); this.geometry = geometry; this.material = material; }
}
class LineSegments extends Mesh {}
class Line extends Mesh {}
class Points extends Mesh {}
class Sprite extends Object3D {
  constructor(material) { super(); this.material = material; }
}
class GridHelper extends Object3D {}
class PerspectiveCamera extends Object3D {
  constructor(fov, aspect, near, far) { super(); this.fov = fov; this.aspect = aspect; this.near = near; this.far = far; }
  updateProjectionMatrix() {}
}
class WebGLRenderer {
  constructor({ canvas }) {
    if (globalThis.__failWebGL) throw new Error("kein WebGL");
    this.canvas = canvas;
    this.renders = 0;
    (globalThis.__renderers ||= []).push(this);
  }
  setPixelRatio(value) { this.pixelRatio = value; }
  setSize(w, h, updateStyle) { this.size = { w, h, updateStyle }; }
  render() { this.renders += 1; }
}
class Geometry {
  constructor(...args) { this.args = args; }
  translate() { return this; }
  rotateX() { return this; }
  rotateY() { return this; }
  setFromPoints(points) { this.points = points; return this; }
  setAttribute(name, attribute) { (this.attributes ||= {})[name] = attribute; return this; }
}
class BoxGeometry extends Geometry {}
class EdgesGeometry extends Geometry {}
class ExtrudeGeometry extends Geometry {}
class PlaneGeometry extends Geometry {}
class BufferGeometry extends Geometry {}
class TorusGeometry extends Geometry {}
class SphereGeometry extends Geometry {}
class CylinderGeometry extends Geometry {}
class IcosahedronGeometry extends Geometry {}
class OctahedronGeometry extends Geometry {}
class ConeGeometry extends Geometry {}
class Shape extends Geometry {}
class CanvasTexture {
  constructor(canvas) { this.canvas = canvas; }
}
class BufferAttribute {
  constructor(array, itemSize) { this.array = array; this.itemSize = itemSize; this.needsUpdate = false; }
}
class QuadraticBezierCurve3 {
  constructor(a, b, c) { this.a = a; this.b = b; this.c = c; }
  getPoint(t, target = new Vector3()) {
    const mt = 1 - t;
    target.x = mt * mt * this.a.x + 2 * mt * t * this.b.x + t * t * this.c.x;
    target.y = mt * mt * this.a.y + 2 * mt * t * this.b.y + t * t * this.c.y;
    target.z = mt * mt * this.a.z + 2 * mt * t * this.b.z + t * t * this.c.z;
    return target;
  }
  getPoints(segments = 32) {
    return Array.from({ length: segments + 1 }, (_, i) => this.getPoint(i / segments));
  }
}
const MathUtils = { degToRad: (degrees) => (degrees * Math.PI) / 180 };
const DoubleSide = 2;
export {
  Vector2, Vector3, Color, MeshBasicMaterial, LineBasicMaterial, PointsMaterial,
  SpriteMaterial, Scene, Group, Mesh, LineSegments, Line, Points, Sprite,
  GridHelper, PerspectiveCamera, WebGLRenderer, BoxGeometry, EdgesGeometry,
  ExtrudeGeometry, PlaneGeometry, BufferGeometry, TorusGeometry, SphereGeometry,
  CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, ConeGeometry, Shape,
  CanvasTexture, BufferAttribute, QuadraticBezierCurve3, MathUtils, DoubleSide,
};
`;

async function bundleScene() {
  const result = await build({
    entryPoints: [scenePath],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    plugins: [
      {
        name: "hero-scene-stubs",
        setup(build) {
          build.onResolve({ filter: /^three$/ }, () => ({
            path: "three",
            namespace: STUB_NAMESPACE,
          }));
          build.onLoad({ filter: /.*/, namespace: STUB_NAMESPACE }, () => ({
            contents: THREE_STUB,
            loader: "js",
          }));
        },
      },
    ],
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`
  );
}

let scenePromise = null;

function loadScene() {
  if (!scenePromise) scenePromise = bundleScene();
  return scenePromise;
}

function makeCanvas() {
  return { clientWidth: 1200, clientHeight: 800 };
}

function makeLabelElement() {
  return {
    className: "",
    dataset: {},
    innerHTML: "",
    style: {
      setProperty(name, value) {
        this[name] = value;
      },
      transform: "",
      opacity: "",
    },
    appendChild() {},
  };
}

function resetDom() {
  globalThis.__materials = [];
  globalThis.__renderers = [];
  globalThis.__labels = [];
  globalThis.__failWebGL = false;

  const listeners = new Map();
  const labelRoot = { children: [], appendChild(child) { this.children.push(child); } };
  globalThis.document = {
    documentElement: {
      dataset: { theme: "dark" },
      classList: {
        values: new Set(),
        add(value) { this.values.add(value); },
        contains(value) { return this.values.has(value); },
      },
    },
    createElement(tag) {
      if (tag === "canvas") {
        return {
          width: 0,
          height: 0,
          getContext() {
            return {
              createRadialGradient() { return { addColorStop() {} }; },
              set fillStyle(value) {},
              fillRect() {},
            };
          },
        };
      }
      const element = makeLabelElement();
      globalThis.__labels.push(element);
      return element;
    },
    getElementById(id) {
      return id === "hero-labels" ? labelRoot : null;
    },
  };
  globalThis.window = {
    innerWidth: 1200,
    innerHeight: 800,
    devicePixelRatio: 2,
    addEventListener(type, handler) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(handler);
    },
    emit(type, event = {}) {
      (listeners.get(type) || []).forEach((handler) => handler(event));
    },
  };
}

function makeState(overrides = {}) {
  return {
    h: 12,
    sunF: 0.8,
    rain: 0.2,
    irr: 0,
    pv: 5,
    load: 1,
    base: 0.5,
    hp: 0.2,
    car: 0,
    charge: 1,
    dis: 0,
    exp: 1,
    imp: 0,
    soc: 60,
    tank: 50,
    carX: 3,
    parked: true,
    ...overrides,
  };
}

/** Alle Funktionsrümpfe in einer Quelldatei mit ihrer Zeilenlänge. */
function functionLengths(source) {
  const pattern = /(?:export\s+)?function\s+([A-Za-z0-9_]+)\s*\(/g;
  const result = [];
  let match;
  while ((match = pattern.exec(source)) !== null) {
    const bodyStart = source.indexOf("{", match.index);
    let depth = 0;
    let bodyEnd = bodyStart;
    for (let i = bodyStart; i < source.length; i++) {
      if (source[i] === "{") depth += 1;
      else if (source[i] === "}") {
        depth -= 1;
        if (depth === 0) {
          bodyEnd = i;
          break;
        }
      }
    }
    const lines = source.slice(match.index, bodyEnd + 1).split("\n").length;
    result.push({ name: match[1], lines });
  }
  return result;
}

test("createScene baut die Szene auf, passt sie an und aktualisiert sie", async () => {
  resetDom();
  const { createScene } = await loadScene();
  const canvas = makeCanvas();

  const scene = createScene(canvas);
  assert.ok(scene);
  assert.equal(typeof scene.update, "function");
  assert.equal(typeof scene.render, "function");
  assert.equal(typeof scene.resize, "function");
  assert.equal(typeof scene.applyTheme, "function");

  const renderer = globalThis.__renderers.at(-1);
  assert.deepEqual(renderer.size, { w: 1200, h: 800, updateStyle: false });
  assert.equal(renderer.pixelRatio, 2);

  // Beim Aufbau wird die dunkle Palette gesetzt.
  assert.ok(globalThis.__materials.some((mat) => mat.color.hex === 0x0f2160));
  document.documentElement.dataset.theme = "light";
  window.emit("themechange");
  assert.ok(globalThis.__materials.some((mat) => mat.color.hex === 0xffffff));

  assert.equal(globalThis.__labels.length, 9);
  scene.update(makeState(), makeState(), 3, 0.016);

  globalThis.__labels.forEach((label) => {
    assert.match(label.style.transform, /^translate\(/);
  });
  assert.match(globalThis.__labels[7].style.transform, /^translate\(/);
  assert.equal(globalThis.__labels[7].style.opacity, 1);

  scene.render();
  assert.equal(renderer.renders, 1);

  // Auch ein voller Regen-/Nachtzustand darf die Szene nicht brechen.
  scene.update(
    makeState({ sunF: 0, rain: 1, tank: 100, carX: 9.8, parked: false }),
    makeState({ sunF: 0, rain: 1, tank: 100 }),
    12,
    0.016
  );
  assert.equal(globalThis.__labels[7].style.opacity, 0);
});

test("createScene meldet fehlendes WebGL wie bisher", async () => {
  resetDom();
  globalThis.__failWebGL = true;
  const { createScene } = await loadScene();

  assert.equal(createScene(makeCanvas()), null);
  assert.ok(document.documentElement.classList.contains("no-webgl"));
});

test("hero.js setzt nur noch zusammen und exportiert initHero", () => {
  const hero = fs.readFileSync(heroPath, "utf8");

  assert.match(hero, /export function initHero\(canvas\)/);
  assert.match(hero, /from "\.\/hero\/scene\.js"/);
  assert.match(hero, /from "\.\/hero\/hud\.js"/);
  assert.match(hero, /from "\.\/hero\/simulation\.js"/);
  assert.doesNotMatch(hero, /from "three"/);
  assert.doesNotMatch(hero, /new THREE/);
  assert.doesNotMatch(hero, /WebGLRenderer|PerspectiveCamera|BufferGeometry|MeshBasicMaterial/);

  const initHero = functionLengths(hero).find((fn) => fn.name === "initHero");
  assert.ok(initHero, "initHero fehlt");
  assert.ok(initHero.lines <= 80, `initHero ist ${initHero.lines} Zeilen lang`);
});

test("simulation.js und scene.js bleiben von Three.js getrennt", () => {
  const simulation = fs.readFileSync(simulationPath, "utf8");
  const scene = fs.readFileSync(scenePath, "utf8");

  assert.doesNotMatch(simulation, /from\s+["']three["']/);
  assert.doesNotMatch(simulation, /THREE\./);
  assert.match(scene, /from\s+["']three["']/);
  assert.match(scene, /export function createScene/);
});

test("keine Funktion in den ausgelagerten Hero-Dateien ist länger als 80 Zeilen", () => {
  for (const file of [scenePath, simulationPath, hudPath]) {
    const source = fs.readFileSync(file, "utf8");
    const tooLong = functionLengths(source).filter((fn) => fn.lines > 80);
    assert.deepEqual(tooLong, [], `${path.basename(file)} hat zu lange Funktionen`);
  }
});
