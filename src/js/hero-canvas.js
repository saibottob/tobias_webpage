import { $, reduceMotion } from "./dom.js";

/* ---------- Three.js hero canvas (homepage only) ---------- */
export function initHeroCanvas() {
  const canvas = $("#hero-canvas");
  if (!canvas || reduceMotion) return;

  return import("/js/hero.js")
    .then((m) => m.initHero(canvas))
    .catch(() => document.documentElement.classList.add("no-webgl"));
}
