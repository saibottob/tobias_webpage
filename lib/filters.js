const {
  normalizeCategory,
  displayCategory,
  categorySlug,
} = require("./categories");

function limit(arr, count) {
  return arr.slice(0, count);
}

function readingTime(html) {
  // Beschriftungen in Grafiken zählen nicht zum Lesetext.
  const words = String(html || "")
    .replace(/<svg\b[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function date(value, format) {
  const d = new Date(value);
  // Ausgeschriebene Daten: "14. Dezember 2026" bzw. ohne Jahr "14. Dezember".
  // Frontmatter-Daten sind Mitternacht UTC, deshalb auch in UTC ausgeben.
  if (format === "d. MMMM yyyy" || format === "d. MMMM") {
    return d.toLocaleDateString("de-CH", {
      day: "numeric",
      month: "long",
      ...(format === "d. MMMM yyyy" && { year: "numeric" }),
      timeZone: "UTC",
    });
  }
  if (!format || format === "dd.MM.yyyy") {
    return d.toLocaleDateString("de-CH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  return d.toLocaleDateString("de-CH");
}

/** Gruppiert sortierte Beiträge nach Jahr, die Reihenfolge bleibt erhalten. */
function groupByYear(posts) {
  const years = new Map();
  for (const post of posts) {
    const year = new Date(post.date).getUTCFullYear();
    if (!years.has(year)) years.set(year, []);
    years.get(year).push(post);
  }
  return [...years].map(([year, items]) => ({ year, items }));
}

/**
 * Teilt einen Titel für die zweifarbige Darstellung nach dem ersten
 * Doppelpunkt oder Gedankenstrich. Ohne Trennzeichen bleibt `accent` leer.
 */
function splitTitle(title) {
  const text = String(title || "");
  const match = text.match(/^(.+?(?::| –)) (.+)$/);
  return match ? { main: match[1], accent: match[2] } : { main: text, accent: "" };
}

module.exports = {
  limit,
  readingTime,
  date,
  groupByYear,
  splitTitle,
  displayCategory,
  categorySlug,
  normalizeCategory,
};
