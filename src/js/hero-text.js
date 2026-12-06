import { $, $$, reduceMotion } from "./dom.js";

/* ---------- Hero text (Anime.js) ---------- */
export async function initHeroText() {
  const title = $("#hero-title");
  if (!title || reduceMotion) return;

  let anime;
  try {
    // Dynamischer Import: Ohne Anime.js bleibt der restliche Seitenstart intakt
    // und der Hero-Text einfach sichtbar.
    anime = await import("animejs");
  } catch (err) {
    console.error("[site] Anime.js konnte nicht geladen werden.", err);
    return;
  }

  const { animate, stagger } = anime;
  const lines = $$(".line", title);
  lines.forEach((l) => {
    l.innerHTML = `<span style="display:inline-block">${l.innerHTML}</span>`;
  });

  const inner = lines.map((l) => l.firstElementChild);
  inner.forEach((el) => (el.style.transform = "translateY(110%)"));
  animate(inner, {
    translateY: ["110%", "0%"],
    duration: 1100,
    delay: stagger(120, { start: 150 }),
    ease: "outExpo",
  });

  const rest = $$("[data-hero-in]");
  rest.forEach((el) => (el.style.opacity = 0));
  animate(rest, {
    opacity: [0, 1],
    translateY: [20, 0],
    duration: 900,
    delay: stagger(120, { start: 500 }),
    ease: "outQuart",
  });
}
