const path = require("path");
const { rssPlugin } = require("@11ty/eleventy-plugin-rss");
const { eleventyImageTransformPlugin } = require("@11ty/eleventy-img");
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
  personSchema,
} = require("./lib/seo");
const { cacheBust } = require("./lib/cache-bust");
const { imageFormats } = require("./lib/image-formats");
const {
  graphicsToImages,
  startsWithImage,
  headingIds,
  tableOfContents,
  contentSection,
} = require("./lib/content-outline");
const { buildStations } = require("./lib/stations");

function registerFilters(eleventyConfig, filterSet) {
  for (const [name, filter] of Object.entries(filterSet)) {
    eleventyConfig.addFilter(name, filter);
  }
}

// Breite der erzeugten Bildvarianten. Einzelne Bilder können dies mit
// `eleventy:widths` überschreiben (siehe Templates); sehr kleine Bilder wie
// Social-Icons werden mit `eleventy:ignore` ausgelassen.
const IMAGE_WIDTHS = [320, 480, 640, 960, 1280, 1600, 1920];

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(rssPlugin);

  // Bilder beim Build in AVIF/WebP/JPEG umwandeln, mehrere Breiten erzeugen und
  // mit width/height ausliefern. Die optimierten Dateien landen unter
  // /assets/images/optimized/ in dist/.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: imageFormats(),
    widths: IMAGE_WIDTHS,
    urlPath: "/assets/images/optimized/",
    htmlOptions: {
      imgAttributes: {
        decoding: "async",
      },
    },
  });

  // Markdown-Bilder erhalten ebenfalls Lazy-Loading und eine Grössenangabe,
  // damit der Bild-Transform sinnvolle srcset-Kandidaten wählen kann. Die
  // Angabe entspricht der Textbreite von Blog- und Erfahrungsseiten (max. 700px).
  eleventyConfig.amendLibrary("md", function (md) {
    headingIds(md);
    const defaultImage = md.renderer.rules.image;
    md.renderer.rules.image = function (tokens, index, options, env, self) {
      const token = tokens[index];
      token.attrSet("loading", "lazy");
      token.attrSet("decoding", "async");
      if (!token.attrGet("sizes")) {
        token.attrSet("sizes", "(min-width: 780px) 700px, 90vw");
      }
      return defaultImage(tokens, index, options, env, self);
    };
  });

  eleventyConfig.addPassthroughCopy("src/assets/");
  eleventyConfig.addPassthroughCopy("src/css/");
  eleventyConfig.addPassthroughCopy("src/js/");
  eleventyConfig.addPassthroughCopy("src/robots.txt");

  registerFilters(eleventyConfig, filters);
  registerFilters(eleventyConfig, socialFilters);
  eleventyConfig.addFilter("isoDate", isoDate);
  eleventyConfig.addFilter("modifiedDate", modifiedDate);
  eleventyConfig.addFilter("feedUpdated", feedUpdated);
  eleventyConfig.addFilter("imageDimensions", createImageDimensions(path.join(__dirname, "src")));
  eleventyConfig.addFilter("sitemapEntries", sitemapEntries);
  eleventyConfig.addFilter("jsonld", jsonld);
  eleventyConfig.addFilter("personSchema", personSchema);
  eleventyConfig.addFilter("tableOfContents", tableOfContents);
  eleventyConfig.addFilter("contentSection", contentSection);
  eleventyConfig.addFilter("graphicsToImages", graphicsToImages);
  eleventyConfig.addFilter("startsWithImage", startsWithImage);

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

  // «Mein Weg» auf der Über-mich-Seite, siehe lib/stations.js.
  eleventyConfig.addCollection("stations", function (collectionApi) {
    return buildStations(collectionApi.getFilteredByTag("experience"));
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
