import { $, $$, reduceMotion } from "./dom.js";
import { prepareRevealLine } from "./hero/text-lines.js";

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
  // Jede Zeile – auch die Rollenzeile `.line--role` – bekommt einen inneren
  // Span, der aus dem beschnittenen Block hereinfährt.
  const inner = $$(".line", title).map(prepareRevealLine);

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
