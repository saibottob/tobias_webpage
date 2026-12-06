const {
  normalizeCategory,
  displayCategory,
  categorySlug,
} = require("./categories");

function limit(arr, count) {
  return arr.slice(0, count);
}

function readingTime(html) {
  const words = String(html || "")
    .replace(/<[^>]*>/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

function date(value, format) {
  const d = new Date(value);
  if (!format || format === "dd.MM.yyyy") {
    return d.toLocaleDateString("de-CH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  }
  return d.toLocaleDateString("de-CH");
}

module.exports = {
  limit,
  readingTime,
  date,
  displayCategory,
  categorySlug,
  normalizeCategory,
};
