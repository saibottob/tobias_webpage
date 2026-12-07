import { $$, reduceMotion } from "./dom.js";

/* ---------- Scroll reveals (Motion) ---------- */
export function initReveals() {
  if (reduceMotion) return;

  const items = $$("[data-reveal]");
  const M = window.Motion;
  // Motion.js kann blockiert sein oder gar nicht laden. Dann darf die
  // `js`-Klasse nicht stehen bleiben, sonst bleiben alle Reveal-Inhalte
  // unsichtbar (opacity: 0 in base.css).
  if (!M || typeof M.inView !== "function" || typeof M.animate !== "function") {
    document.documentElement.classList.remove("js");
    return;
  }

  items.forEach((el, i) => {
    M.inView(
      el,
      () => {
        // stagger siblings that enter together (cards in a grid)
        const delay = (i % 3) * 0.08;
        M.animate(
          el,
          { opacity: [0, 1], transform: ["translateY(28px)", "translateY(0px)"] },
          { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }
        );
      },
      { amount: 0.2 }
    );
  });
}
