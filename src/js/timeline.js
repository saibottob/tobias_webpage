import { $, reduceMotion } from "./dom.js";

/* ---------- Timeline line draws with scroll ---------- */
export function initTimeline() {
  const tl = $("#timeline");
  const fill = tl && $(".timeline-line i", tl);
  if (!fill) return;

  const M = window.Motion;
  if (reduceMotion || !M) {
    fill.style.transform = "scaleY(1)";
    return;
  }

  M.scroll(M.animate(fill, { transform: ["scaleY(0)", "scaleY(1)"] }, { ease: "linear" }), {
    target: tl,
    offset: ["start 80%", "end 60%"],
  });
}
