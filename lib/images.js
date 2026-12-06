const fs = require("fs");
const path = require("path");
const { imageSize } = require("image-size");
const { warnOnce } = require("./warnings");

const dimensionCache = new Map();

function positiveInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const number = Number(value);
  if (!Number.isFinite(number)) return null;
  const rounded = Math.round(number);
  return rounded > 0 ? rounded : null;
}

function createImageDimensions(inputDir) {
  const root = path.resolve(inputDir);

  return function imageDimensions(src, widthOverride, heightOverride) {
    const width = positiveInt(widthOverride);
    const height = positiveInt(heightOverride);
    if (width && height) return { width, height };
    if (!src || typeof src !== "string") return null;

    let pathname = src.split("#")[0].split("?")[0];
    if (/^https?:\/\//i.test(pathname)) {
      try {
        const absolute = new URL(pathname);
        if (!absolute.pathname.startsWith("/assets/")) return null;
        pathname = absolute.pathname;
      } catch {
        return null;
      }
    }
    if (!pathname.startsWith("/")) return null;

    const relative = pathname.replace(/^\/+/, "");
    const file = path.resolve(root, relative);
    const insideRoot = file === root || file.startsWith(root + path.sep);
    if (!insideRoot) {
      warnOnce(pathname, `[seo] Bildpfad ausserhalb von src ignoriert: ${pathname}`);
      return null;
    }

    let stat = null;
    try {
      const candidate = fs.statSync(file);
      if (candidate.isFile()) stat = candidate;
    } catch {
      stat = null;
    }
    if (!stat) {
      warnOnce(pathname, `[seo] og:image ohne lesbare Datei, Breite/Höhe entfallen: ${pathname}`);
      return null;
    }

    const cached = dimensionCache.get(pathname);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) return cached.result;

    let result = null;
    try {
      const dims = imageSize(fs.readFileSync(file));
      if (dims && positiveInt(dims.width) && positiveInt(dims.height)) {
        result = { width: dims.width, height: dims.height };
      } else {
        warnOnce(pathname, `[seo] Bildgrösse nicht erkannt: ${pathname}`);
      }
    } catch (error) {
      warnOnce(pathname, `[seo] Bildgrösse nicht lesbar (${pathname}): ${error.message}`);
    }

    dimensionCache.set(pathname, { mtimeMs: stat.mtimeMs, size: stat.size, result });
    return result;
  };
}

module.exports = {
  createImageDimensions,
};
