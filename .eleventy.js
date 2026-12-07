const path = require("path");
const { rssPlugin } = require("@11ty/eleventy-plugin-rss");
const filters = require("./lib/filters");
const socialFilters = require("./lib/social");
const { createImageDimensions } = require("./lib/images");
const {
  BLOG_CATEGORIES,
  normalizeCategory,
  categorySlug,
} = require("./lib/categories");
const {
  warnIncompleteBlogPosts,
  warnUnknownBlogCategories,
} = require("./lib/warnings");
const {
  isoDate,
  modifiedDate,
  feedUpdated,
  sitemapEntries,
  jsonld,
} = require("./lib/seo");
const { cacheBust } = require("./lib/cache-bust");

function registerFilters(eleventyConfig, filterSet) {
  for (const [name, filter] of Object.entries(filterSet)) {
    eleventyConfig.addFilter(name, filter);
  }
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(rssPlugin);

  eleventyConfig.addPassthroughCopy("src/assets/");
  eleventyConfig.addPassthroughCopy("src/css/");
  eleventyConfig.addPassthroughCopy("src/js/");
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  // Self-hosted animation libs
  eleventyConfig.addPassthroughCopy({
    "node_modules/three/build/three.module.js": "vendor/three/three.module.js",
    "node_modules/three/build/three.core.js": "vendor/three/three.core.js",
    "node_modules/animejs/dist/bundles/anime.esm.min.js": "vendor/anime.esm.min.js",
    "node_modules/motion/dist/motion.js": "vendor/motion.js",
  });

  registerFilters(eleventyConfig, filters);
  registerFilters(eleventyConfig, socialFilters);
  eleventyConfig.addFilter("isoDate", isoDate);
  eleventyConfig.addFilter("modifiedDate", modifiedDate);
  eleventyConfig.addFilter("feedUpdated", feedUpdated);
  eleventyConfig.addFilter("imageDimensions", createImageDimensions(path.join(__dirname, "src")));
  eleventyConfig.addFilter("sitemapEntries", sitemapEntries);
  eleventyConfig.addFilter("jsonld", jsonld);

  eleventyConfig.addWatchTarget("src/css/");

  // CSS/JS nach dem Build mit einem Inhalts-Hash versionieren, damit nach
  // einem Deploy keine veralteten Dateien aus dem Browser-Cache geladen werden.
  eleventyConfig.on("eleventy.after", function () {
    cacheBust(path.join(__dirname, "dist"));
  });

  eleventyConfig.addCollection("blog", function (collectionApi) {
    const posts = collectionApi.getFilteredByTag("blog").sort((a, b) => {
      return b.date - a.date; // Neueste zuerst
    });
    warnIncompleteBlogPosts(posts);
    warnUnknownBlogCategories(posts);
    return posts;
  });

  // Kategorien aus den tatsächlich vorhandenen Blogposts ableiten, damit neue
  // Frontmatter-Kategorien automatisch als Filter erscheinen. Bekannte
  // Kategorien behalten die Reihenfolge aus lib/categories.js.
  eleventyConfig.addCollection("blogCategories", function (collectionApi) {
    const categories = new Map();
    for (const post of collectionApi.getFilteredByTag("blog")) {
      const category = normalizeCategory(post.data && post.data.kategorie);
      if (!category) continue;

      const entry = categories.get(category.slug);
      if (entry) {
        entry.count += 1;
      } else {
        categories.set(category.slug, { ...category, count: 1 });
      }
    }

    const knownOrder = new Map(
      BLOG_CATEGORIES.map((name, index) => [categorySlug(name), index])
    );
    const unknownRank = BLOG_CATEGORIES.length;
    return [...categories.values()].sort((a, b) => {
      const rankA = knownOrder.has(a.slug) ? knownOrder.get(a.slug) : unknownRank;
      const rankB = knownOrder.has(b.slug) ? knownOrder.get(b.slug) : unknownRank;
      return rankA - rankB || a.name.localeCompare(b.name, "de");
    });
  });

  eleventyConfig.addCollection("experience", function (collectionApi) {
    return collectionApi.getFilteredByTag("experience").sort((a, b) => {
      return new Date(b.data.startDate) - new Date(a.data.startDate); // Neueste zuerst
    });
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      output: "dist",
    },
    templateFormats: ["njk", "html", "md"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dataTemplateEngine: "njk",
  };
};
