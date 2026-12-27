import { initTheme } from "./theme.js";
import { initScene } from "./scene.js";
import { initStations } from "./stations.js";
import { initBarriers } from "./barriers.js";
import { initBlogFilter } from "./blog-filter.js";
import { initFeedCopy, initEmailCopy, initShareCopy } from "./copy-link.js";

const modules = [
  ["Theme-Umschalter", initTheme],
  ["Energie/Sicherheit", initScene],
  ["Stationen", initStations],
  ["Schranken", initBarriers],
  ["Blog-Filter", initBlogFilter],
  ["Feed-Link kopieren", initFeedCopy],
  ["E-Mail-Adresse kopieren", initEmailCopy],
  ["Beitragslink kopieren", initShareCopy],
];

/* Jedes Modul startet unabhängig: Ein Fehler wird zentral geloggt und entfernt
   die `js`-Klasse. Ohne sie zeigt das CSS alle Inhalte statt nur die
   ausgewählten. Die übrigen Module laufen trotzdem weiter. */
for (const [name, init] of modules) {
  Promise.resolve()
    .then(() => init())
    .catch((err) => {
      console.error(`[site] ${name} konnte nicht gestartet werden.`, err);
      document.documentElement.classList.remove("js");
    });
}
