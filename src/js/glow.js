import { $$ } from "./dom.js";

/* ---------- Pillar cursor glow ---------- */
export function initGlow() {
  $$(".pillar").forEach((el) =>
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    })
  );
}
