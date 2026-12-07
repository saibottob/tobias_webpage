import { $, reduceMotion } from "./dom.js";

/* ---------- Three.js hero canvas (homepage only) ---------- */
export function initHeroCanvas() {
  const canvas = $("#hero-canvas");
  if (!canvas || reduceMotion) return;

  // Wer Daten sparen will, bekommt keine 700 KB WebGL-Szene nachgeladen.
  const connection =
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection;
  if (connection && connection.saveData) return;

  let started = false;
  let observer = null;

  const start = () => {
    if (started) return;
    started = true;
    observer?.disconnect();

    import("/js/hero.js")
      .then((m) => m.initHero(canvas))
      .catch(() => document.documentElement.classList.add("no-webgl"));
  };

  // Erst laden, wenn die Szene tatsächlich in die Nähe des Viewports kommt.
  if (typeof IntersectionObserver !== "function") {
    start();
    return;
  }

  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) start();
    },
    { rootMargin: "200px 0px" }
  );
  observer.observe(canvas);
}
