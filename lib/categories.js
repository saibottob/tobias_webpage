/**
 * Zentrale Normalisierung der Blog-Kategorien.
 *
 * `normalizeCategory` liefert für einen beliebigen Frontmatter-Wert den
 * Anzeigenamen und den URL-tauglichen Slug. Alle anderen Module (Filter,
 * Build-Warnungen, künftige Kategorie-Seiten) leiten daraus ab, damit die
 * Regeln nur an einer Stelle gepflegt werden müssen.
 */

const BLOG_CATEGORIES = Object.freeze([
  "Technik",
  "Gesellschaft",
  "Innovation",
  "Nachhaltigkeit",
  "Perspektiven",
]);

// Ältere Beiträge verwenden noch "Politik"; angezeigt wird "Gesellschaft".
const CATEGORY_ALIASES = Object.freeze({
  politik: "gesellschaft",
});

function categorySlug(name) {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeCategory(value) {
  if (value === undefined || value === null) return null;

  const raw = String(value).trim();
  if (!raw) return null;

  const key = raw.toLowerCase();
  const canonicalKey = CATEGORY_ALIASES[key] || key;
  const known = BLOG_CATEGORIES.find(
    (category) => category.toLowerCase() === canonicalKey
  );
  const name = known || canonicalKey.charAt(0).toUpperCase() + canonicalKey.slice(1);

  return { name, slug: categorySlug(name) };
}

function displayCategory(value) {
  const category = normalizeCategory(value);
  return category ? category.name : "";
}

module.exports = {
  BLOG_CATEGORIES,
  normalizeCategory,
  displayCategory,
  categorySlug,
};
