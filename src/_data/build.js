// Wird von Eleventy zur Build-Zeit ausgewertet. Als Funktion exportiert, damit
// das Datum bei jedem Build neu bestimmt wird und nicht schon beim blossen
// Einlesen des Moduls (z. B. durch den Dev-Server-Watcher) entsteht.
module.exports = function () {
  const now = new Date();

  return {
    // Jahr für den Copyright-Hinweis im Footer, z. B. «© 2026».
    year: now.getFullYear(),
    // Vollständiger Build-Zeitpunkt, falls er später einmal gebraucht wird.
    date: now.toISOString(),
  };
};
