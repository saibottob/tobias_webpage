const { BLOG_CATEGORIES, normalizeCategory } = require("./categories");

const warnedMessages = new Set();

function warnOnce(key, message) {
  if (warnedMessages.has(key)) return;
  warnedMessages.add(key);
  console.warn(message);
}

function warnIncompleteBlogPosts(posts) {
  for (const post of posts || []) {
    const missing = [];
    if (!String(post.data && post.data.description ? post.data.description : "").trim()) {
      missing.push("description");
    }
    if (!String(post.data && post.data.image ? post.data.image : "").trim()) {
      missing.push("image");
    }
    if (missing.length) {
      console.warn(`[seo] Blogpost ohne ${missing.join(" und ")}: ${post.inputPath}`);
    }
  }
}

function warnUnknownBlogCategories(posts) {
  for (const post of posts || []) {
    const raw = post.data && post.data.kategorie;
    if (raw === undefined || raw === null || String(raw).trim() === "") continue;

    const value = String(raw).trim();
    const normalized = normalizeCategory(value);
    const expected = BLOG_CATEGORIES.find(
      (category) => normalized && category === normalized.name
    );
    if (value === expected) continue;

    const hint = expected
      ? `erwartet "${expected}"`
      : `erlaubt sind ${BLOG_CATEGORIES.join(", ")}`;
    warnOnce(
      `category:${post.inputPath}:${value}`,
      `[seo] Blogkategorie "${value}" ist nicht normiert (${hint}): ${post.inputPath}`
    );
  }
}

module.exports = {
  warnOnce,
  warnIncompleteBlogPosts,
  warnUnknownBlogCategories,
};
