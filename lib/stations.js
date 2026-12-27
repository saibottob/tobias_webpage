"use strict";

/**
 * Fasst die Werdegang-Einträge zu Stationen für «Mein Weg» zusammen.
 * Einträge mit demselben Frontmatter-Wert `station` (z. B. Bachelor und Master
 * an der ETH) bilden eine Station. Ohne die optionalen `station…`-Felder
 * erscheint ein Eintrag mit Titel und Zeitraum.
 */
function buildStations(entries) {
  const groups = new Map();
  for (const entry of entries) {
    const key = entry.data.station || entry.url;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(entry);
  }

  const time = (entry) => new Date(entry.data.startDate).getTime();
  return [...groups.values()]
    .map((items) => {
      const sorted = [...items].sort((a, b) => time(b) - time(a));
      const field = (name) => sorted.map((item) => item.data[name]).find(Boolean) || "";
      return {
        name: field("stationName") || sorted[0].data.title,
        role: field("stationRole"),
        years: field("stationYears") || sorted[0].data.period,
        icon: field("stationIcon"),
        start: Math.min(...sorted.map(time)),
        items: sorted,
      };
    })
    .sort((a, b) => a.start - b.start); // Älteste zuerst, wie auf dem Weg
}

module.exports = { buildStations };
