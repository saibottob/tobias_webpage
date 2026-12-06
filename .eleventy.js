const path = require("path");
const { rssPlugin } = require("@11ty/eleventy-plugin-rss");
const filters = require("./lib/filters");
const socialFilters = require("./lib/social");
const { createImageDimensions } = require("./lib/images");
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

  eleventyConfig.addCollection("blog", function (collectionApi) {
    const posts = collectionApi.getFilteredByTag("blog").sort((a, b) => {
      return b.date - a.date; // Neueste zuerst
    });
    warnIncompleteBlogPosts(posts);
    warnUnknownBlogCategories(posts);
    return posts;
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
