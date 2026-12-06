import { initNav } from "./nav.js";
import { initScroll } from "./scroll.js";
import { initTheme } from "./theme.js";
import { initReveals } from "./reveal.js";
import { initHeroText } from "./hero-text.js";
import { initTimeline } from "./timeline.js";
import { initGlow } from "./glow.js";
import { initBlogFilter } from "./blog-filter.js";
import { initFeedCopy, initEmailCopy, initShareCopy } from "./copy-link.js";
import { initHeroCanvas } from "./hero-canvas.js";

const modules = [
  ["Navigation", initNav],
  ["Scroll-Fortschritt", initScroll],
  ["Theme-Umschalter", initTheme],
  ["Scroll-Reveals", initReveals],
  ["Hero-Text", initHeroText],
  ["Timeline", initTimeline],
  ["Glow-Effekt", initGlow],
  ["Blog-Filter", initBlogFilter],
  ["Feed-Link kopieren", initFeedCopy],
  ["E-Mail-Adresse kopieren", initEmailCopy],
  ["Beitragslink kopieren", initShareCopy],
  ["Hero-Canvas", initHeroCanvas],
];

/* Jedes Modul startet unabhängig: Ein Fehler wird zentral geloggt und entfernt
   die `js`-Klasse, damit keine Reveal-Inhalte unsichtbar bleiben. Die übrigen
   Module laufen trotzdem weiter. */
for (const [name, init] of modules) {
  Promise.resolve()
    .then(() => init())
    .catch((err) => {
      console.error(`[site] ${name} konnte nicht gestartet werden.`, err);
      document.documentElement.classList.remove("js");
    });
}
