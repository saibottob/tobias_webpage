"use strict";

/**
 * Cache-Busting für CSS- und JavaScript-Dateien.
 *
 * Nach dem Eleventy-Build werden alle im HTML referenzierten CSS- und
 * JS-Dateien mit einem Inhalts-Hash als Query-Parameter versehen
 * (`/css/base.css?v=…`). Importe innerhalb von CSS (`@import`) und
 * JavaScript (`import`/`export … from`) werden ebenfalls versioniert, damit
 * auch geänderte Abhängigkeiten einen neuen Hash erhalten.
 *
 * Der Hash wird aus dem finalen Dateiinhalt berechnet. Ändert sich eine Datei
 * oder eine ihrer Abhängigkeiten, ändert sich nur ihre Version; unveränderte
 * Dateien behalten denselben Hash und bleiben im Browser-Cache.
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const HASH_LENGTH = 10;
const ASSET_EXTENSIONS = new Set([".css", ".js", ".mjs"]);

function hashContent(content) {
  return crypto
    .createHash("sha256")
    .update(content)
    .digest("hex")
    .slice(0, HASH_LENGTH);
}

function splitUrl(value) {
  const hashIndex = value.indexOf("#");
  const hash = hashIndex === -1 ? "" : value.slice(hashIndex);
  const withoutHash = hashIndex === -1 ? value : value.slice(0, hashIndex);
  const queryIndex = withoutHash.indexOf("?");
  const pathname =
    queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
  return { pathname, hash };
}

function withVersion(value, version) {
  const { pathname, hash } = splitUrl(value);
  return `${pathname}?v=${version}${hash}`;
}

/**
 * Löst einen lokalen Asset-Pfad relativ zur importierenden Datei auf.
 * Externe URLs und bare Modul-Specifier (z. B. "three") werden ignoriert.
 */
function resolveAsset(specifier, ownerPath) {
  if (!specifier) return null;

  const { pathname } = splitUrl(specifier);
  if (!pathname || pathname.startsWith("#")) return null;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(pathname)) return null;

  if (pathname.startsWith("/")) {
    return path.posix.normalize(pathname);
  }

  // Relative Importe wie `./nav.js` und CSS-Imports wie `variables.css`
  // werden relativ zur importierenden Datei aufgelöst. Bare Modul-Specifier
  // ohne Dateiendung (z. B. "three") bleiben dem Import-Map überlassen.
  if (
    pathname.startsWith("./") ||
    pathname.startsWith("../") ||
    /\.(?:m?js|css)$/i.test(pathname)
  ) {
    return path.posix.normalize(
      path.posix.join(path.posix.dirname(ownerPath), pathname)
    );
  }

  return null;
}

function isAssetPath(urlPath) {
  return ASSET_EXTENSIONS.has(path.posix.extname(urlPath).toLowerCase());
}

class AssetHasher {
  constructor(dist) {
    this.dist = dist;
    this.versions = new Map();
    this.pending = new Set();
  }

  resolveFile(urlPath) {
    const rel = path.posix.normalize(urlPath.replace(/^\/+/, ""));
    if (
      !rel ||
      rel === "." ||
      rel.startsWith("../") ||
      path.posix.isAbsolute(rel)
    ) {
      return null;
    }

    const abs = path.join(this.dist, ...rel.split("/"));
    try {
      if (!fs.statSync(abs).isFile()) return null;
    } catch {
      return null;
    }

    return { rel, abs };
  }

  versionFor(urlPath) {
    const target = this.resolveFile(urlPath);
    if (!target) return null;
    if (this.versions.has(target.rel)) return this.versions.get(target.rel);
    if (this.pending.has(target.rel)) return null;

    this.pending.add(target.rel);
    const original = fs.readFileSync(target.abs, "utf8");
    const ext = path.posix.extname(target.rel).toLowerCase();
    const ownerPath = `/${target.rel}`;

    let content = original;
    if (ext === ".css") {
      content = rewriteCss(content, ownerPath, this);
    } else if (ext === ".js" || ext === ".mjs") {
      content = rewriteJs(content, ownerPath, this);
    }

    const version = hashContent(content);
    if (content !== original) {
      fs.writeFileSync(target.abs, content);
    }

    this.pending.delete(target.rel);
    this.versions.set(target.rel, version);
    return version;
  }
}

function rewriteCss(content, ownerPath, hasher) {
  return content.replace(
    /(@import\s+(?:url\(\s*)?)(["'])([^"']+)\2(\s*\)?)/g,
    (match, prefix, quote, specifier, suffix) => {
      const resolved = resolveAsset(specifier, ownerPath);
      if (!resolved || path.posix.extname(resolved).toLowerCase() !== ".css") {
        return match;
      }

      const version = hasher.versionFor(resolved);
      if (!version) return match;

      return `${prefix}${quote}${withVersion(specifier, version)}${quote}${suffix}`;
    }
  );
}

function rewriteJs(content, ownerPath, hasher) {
  return content.replace(
    /(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])([^"']+)\2/g,
    (match, prefix, quote, specifier) => {
      const resolved = resolveAsset(specifier, ownerPath);
      if (!resolved || !isAssetPath(resolved)) return match;

      const version = hasher.versionFor(resolved);
      if (!version) return match;

      return `${prefix}${quote}${withVersion(specifier, version)}${quote}`;
    }
  );
}

function rewriteImportMap(body, hasher) {
  return body.replace(
    /(["'])(\/[^"']+\.m?js)(?:\?[^"']*)?\1/gi,
    (match, quote, specifier) => {
      const resolved = resolveAsset(specifier, "/index.html");
      if (!resolved) return match;

      const version = hasher.versionFor(resolved);
      if (!version) return match;

      return `${quote}${withVersion(specifier, version)}${quote}`;
    }
  );
}

function rewriteHtml(html, hasher) {
  let result = html.replace(
    /(\b(?:href|src)\s*=\s*)(["'])(\/[^"']+?\.(?:css|m?js))(?:\?[^"']*)?\2/gi,
    (match, prefix, quote, specifier) => {
      const resolved = resolveAsset(specifier, "/index.html");
      if (!resolved) return match;

      const version = hasher.versionFor(resolved);
      if (!version) return match;

      return `${prefix}${quote}${withVersion(specifier, version)}${quote}`;
    }
  );

  result = result.replace(
    /(<script\b[^>]*\btype\s*=\s*["']importmap["'][^>]*>)([\s\S]*?)(<\/script>)/gi,
    (match, open, body, close) =>
      `${open}${rewriteImportMap(body, hasher)}${close}`
  );

  return result;
}

function walkFiles(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkFiles(full));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function cacheBust(outputDir = path.join(__dirname, "..", "dist")) {
  const dist = path.resolve(outputDir);
  if (!fs.existsSync(dist)) return { html: 0, assets: 0 };

  const hasher = new AssetHasher(dist);
  let htmlFiles = 0;

  for (const file of walkFiles(dist)) {
    if (!file.toLowerCase().endsWith(".html")) continue;

    const html = fs.readFileSync(file, "utf8");
    const next = rewriteHtml(html, hasher);
    if (next !== html) {
      fs.writeFileSync(file, next);
    }
    htmlFiles += 1;
  }

  return { html: htmlFiles, assets: hasher.versions.size };
}

module.exports = { cacheBust };
