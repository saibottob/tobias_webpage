import { createHud, createPauseToggle } from "./hero/hud.js";
import { createScene } from "./hero/scene.js";
import {
  createSimulation,
  smoothSimulation,
  stepSimulation,
} from "./hero/simulation.js";

/**
 * Einstiegspunkt der Hero-Animation.
 *
 * Hier werden nur noch die Teile zusammengesetzt und gestartet: die reine
 * Simulationslogik aus `hero/simulation.js`, das HUD aus `hero/hud.js` und die
 * Three.js-Szene aus `hero/scene.js`. Der Aufruf von `initHero(canvas)` bleibt
 * unverändert.
 */
export function initHero(canvas) {
  const scene = createScene(canvas);
  if (!scene) return;

  const sim = createSimulation();
  const smooth = { ...sim };
  const hud = createHud({
    time: document.getElementById("hud-time"),
    pv: document.getElementById("hud-pv"),
    load: document.getElementById("hud-load"),
    soc: document.getElementById("hud-soc"),
    grid: document.getElementById("hud-grid"),
    water: document.getElementById("hud-water"),
    town: document.getElementById("hud-town"),
  });
  const pause = createPauseToggle(document.getElementById("hud-pause"));

  let visible = true;
  new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(canvas);

  // Eigene Uhr statt THREE.Clock, damit hero.js kein Three.js mehr importiert.
  // `start` entspricht dem bisherigen clock.elapsedTime, `last` dem Delta.
  const start = performance.now() / 1000;
  let last = start;

  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible || document.hidden) return;
    const current = (typeof now === "number" ? now : performance.now()) / 1000;
    const dt = Math.min(current - last, 0.05);
    last = current;
    const t = current - start;
    if (pause.paused) return;

    stepSimulation(sim, dt, t);
    smoothSimulation(smooth, sim, dt);
    scene.update(sim, smooth, t, dt);
    hud.update(smooth, t, dt);
    scene.render();
  }

  // Wie zuvor wird der erste Frame direkt gezeichnet.
  frame(performance.now());
}
