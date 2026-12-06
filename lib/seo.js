function coerceDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

/**
 * ISO-8601 with milliseconds, same shape as Date#toISOString().
 * An already formatted fallback is returned unchanged so sitemap
 * lastmod stays identical when `updated` is absent.
 */
function isoDate(value, fallback) {
  const primary = coerceDate(value);
  if (primary) return primary.toISOString();
  if (typeof fallback === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(fallback)) {
    return fallback;
  }
  const secondary = coerceDate(fallback);
  return secondary ? secondary.toISOString() : "";
}

function modifiedDate(item) {
  if (!item || typeof item !== "object") return coerceDate(item) || new Date();
  return coerceDate(item.data && item.data.updated) || coerceDate(item.date) || new Date();
}

function feedUpdated(collection) {
  let newest = null;
  for (const item of collection || []) {
    const current = modifiedDate(item);
    if (!newest || current > newest) newest = current;
  }
  return newest || new Date();
}

function sitemapEntries(pages) {
  return (pages || []).filter((page) => {
    const url = page && page.url;
    if (!url) return false;
    if (page.data && page.data.sitemap === false) return false;
    if (url === "/404.html" || url.endsWith("/404.html")) return false;
    if (/\.(xml|json)$/i.test(url)) return false;
    return true;
  });
}

function jsonld(value) {
  return JSON.stringify(value, null, 2).replace(/</g, "\\u003c");
}

module.exports = {
  coerceDate,
  isoDate,
  modifiedDate,
  feedUpdated,
  sitemapEntries,
  jsonld,
};
