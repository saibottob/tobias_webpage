#!/usr/bin/env node
"use strict";

/**
 * Prüft den gebauten Eleventy-Output in dist/:
 *
 * - fehlende alt-Attribute auf Bildern
 * - fehlende width/height-Attribute auf lokalen Bildern (CLS-Schutz)
 *   Externe Bild-URLs sind ausgenommen, weil der Eleventy-Bild-Transform sie
 *   nicht auflösen und damit keine Masse setzen kann.
 * - fehlende oder mehrere <h1>-Überschriften (Startseiten-h1 mit Rolle)
 * - doppelte IDs innerhalb einer Seite
 * - fehlende, zu kurze/lange oder doppelte Meta-Descriptions
 * - interne Links und Ressourcen, die auf keine Datei zeigen
 * - Sprungziele (#anker), die es auf der Zielseite nicht gibt
 * - optional externe Links (nur Warnungen, niemals Fehler)
 *
 * Interne Fehler lassen den Build fehlschlagen. Externe Links werden
 * standardmässig nur in CI geprüft und dürfen den Build nie blockieren.
 *
 * Aufruf:
 *   node lib/check-site.js
 *   node lib/check-site.js --external     # externe Links prüfen
 *   node lib/check-site.js --no-external  # externe Links überspringen
 */

const fs = require("fs");
const path = require("path");
const {
  normalizeDescription,
  validateDescription,
  findDuplicateDescriptions,
} = require("./meta-descriptions");
const {
  parseJsonLdScripts,
  collectPersonPageIssues,
} = require("./structured-data");
const { findHeadingIssues } = require("./headings");

const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
const SITE_FILE = path.join(ROOT, "src", "_data", "site.json");
// Start- und Über-mich-Seite. Eleventy schreibt src/aboutme.html in einen
// Ordner (dist/aboutme/index.html); collectPersonPageIssues akzeptiert deshalb
// auch die flache Schreibweise aboutme.html.
const PERSON_PAGES = new Set(["index.html", "aboutme/index.html"]);
const HOME_PAGE = "index.html";

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);

const EXTERNAL_TIMEOUT_MS = 3000;
const EXTERNAL_CONCURRENCY = 16;

let siteUrl = "https://tobias-gatschet.ch/";
let siteJobTitle = "Smart Energy Specialist";
try {
  const site = JSON.parse(fs.readFileSync(SITE_FILE, "utf8"));
  if (site.url) siteUrl = site.url;
  if (site.jobTitle) siteJobTitle = site.jobTitle;
} catch {
  // Fallback bleibt aktiv; der Check soll nicht an fehlenden Metadaten scheitern.
}
if (!siteUrl.endsWith("/")) siteUrl += "/";

const siteOrigin = new URL(siteUrl).origin;

const externalEnabled = (() => {
  if (hasFlag("--no-external")) return false;
  if (hasFlag("--external")) return true;

  const env = process.env.CHECK_EXTERNAL_LINKS;
  if (env !== undefined) {
    return !["0", "false", "no", "off"].includes(env.toLowerCase());
  }

  // Im Build-Workflow (CI gesetzt) laufen die externen Prüfungen mit. Lokal
  // bleiben sie aus, damit ein Build ohne Netz nicht unnötig lange dauert.
  const ci = process.env.CI;
  return Boolean(ci) && !["0", "false", "no", "off"].includes(ci.toLowerCase());
})();

const errors = [];
const warnings = [];

function lineOf(html, index) {
  let line = 1;
  for (let i = 0; i < index && i < html.length; i += 1) {
    if (html.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

function addError(doc, index, message, detail) {
  errors.push({
    file: doc.rel,
    line: lineOf(doc.html, index),
    message,
    detail,
  });
}

function addWarning(doc, index, message, detail) {
  warnings.push({
    file: doc.rel,
    line: lineOf(doc.html, index),
    message,
    detail,
  });
}

function fromCodePoint(code, fallback) {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return fallback;
  try {
    return String.fromCodePoint(code);
  } catch {
    return fallback;
  }
}

function decodeHtmlEntities(value) {
  if (!value || value.indexOf("&") === -1) return value;

  return value.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) {
      return fromCodePoint(Number.parseInt(lower.slice(2), 16), match);
    }
    if (lower.startsWith("#")) {
      return fromCodePoint(Number.parseInt(lower.slice(1), 10), match);
    }

    const named = {
      amp: "&",
      apos: "'",
      gt: ">",
      lt: "<",
      nbsp: "\u00a0",
      quot: '"',
    };
    return Object.prototype.hasOwnProperty.call(named, lower)
      ? named[lower]
      : match;
  });
}

function parseAttributes(raw) {
  const attrs = {};
  let i = 0;

  while (i < raw.length) {
    while (i < raw.length && /\s/.test(raw[i])) i += 1;
    if (i >= raw.length) break;
    if (raw[i] === "/") {
      i += 1;
      continue;
    }

    const nameStart = i;
    while (i < raw.length && !/[\s=/>]/.test(raw[i])) i += 1;
    if (i === nameStart) {
      i += 1;
      continue;
    }

    const name = raw.slice(nameStart, i).toLowerCase();
    while (i < raw.length && /\s/.test(raw[i])) i += 1;

    let value = "";
    if (raw[i] === "=") {
      i += 1;
      while (i < raw.length && /\s/.test(raw[i])) i += 1;

      const quote = raw[i] === '"' || raw[i] === "'" ? raw[i] : null;
      if (quote) {
        i += 1;
        const valueStart = i;
        while (i < raw.length && raw[i] !== quote) i += 1;
        value = raw.slice(valueStart, i);
        if (i < raw.length) i += 1;
      } else {
        const valueStart = i;
        while (i < raw.length && !/[\s>]/.test(raw[i])) i += 1;
        value = raw.slice(valueStart, i);
      }
    }

    attrs[name] = decodeHtmlEntities(value);
  }

  return attrs;
}

/**
 * Liefert alle Start-Tags mit Attributen. Kommentare sowie Inhalte von
 * script/style/textarea/title werden übersprungen, damit dort enthaltenes
 * Markup keine falschen Treffer erzeugt.
 */
function* scanTags(html) {
  let i = 0;

  while (i < html.length) {
    const start = html.indexOf("<", i);
    if (start === -1) return;
    i = start;

    if (html.startsWith("<!--", i)) {
      const end = html.indexOf("-->", i + 4);
      i = end === -1 ? html.length : end + 3;
      continue;
    }

    if (html.startsWith("<![CDATA[", i)) {
      const end = html.indexOf("]]>", i + 9);
      i = end === -1 ? html.length : end + 3;
      continue;
    }

    const next = html[i + 1];
    if (next === "!" || next === "?") {
      const end = html.indexOf(">", i + 2);
      i = end === -1 ? html.length : end + 1;
      continue;
    }

    if (next === "/") {
      const end = html.indexOf(">", i + 2);
      i = end === -1 ? html.length : end + 1;
      continue;
    }

    let nameEnd = i + 1;
    while (nameEnd < html.length && /[a-zA-Z0-9:_-]/.test(html[nameEnd])) {
      nameEnd += 1;
    }
    if (nameEnd === i + 1) {
      i += 1;
      continue;
    }

    let quote = null;
    let tagEnd = nameEnd;
    for (; tagEnd < html.length; tagEnd += 1) {
      const char = html[tagEnd];
      if (quote) {
        if (char === quote) quote = null;
      } else if (char === '"' || char === "'") {
        quote = char;
      } else if (char === ">") {
        break;
      }
    }
    if (tagEnd >= html.length) return;

    const name = html.slice(i + 1, nameEnd).toLowerCase();
    const attrs = parseAttributes(html.slice(nameEnd, tagEnd));

    yield { name, attrs, index: i };

    // Der Inhalt dieser Elemente ist kein HTML und darf nicht geparst werden.
    if (["script", "style", "textarea", "title"].includes(name)) {
      const close = new RegExp(`</${name}\\s*>`, "gi");
      close.lastIndex = tagEnd + 1;
      const match = close.exec(html);
      if (match) {
        i = match.index + match[0].length;
        continue;
      }
    }

    i = tagEnd + 1;
  }
}

function parseSrcset(value) {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim().split(/\s+/)[0])
    .filter(Boolean);
}

/**
 * Nur Bilder, die der Eleventy-Bild-Transform aus src/ auflösen kann, bekommen
 * automatisch width/height. Absolute URLs (http:, https:, //) sowie data:- und
 * blob:-Quellen dürfen den Build daher nicht wegen fehlender Masse abbrechen.
 */
function isLocalImageSource(value) {
  if (!value) return false;
  const src = value.trim();
  if (!src) return false;
  if (src.startsWith("//")) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(src)) return false;
  return true;
}

function collectDocument(rel, html) {
  const doc = {
    rel,
    html,
    ids: new Map(),
    anchors: new Map(),
    description: null,
    jsonLd: [],
    refs: [],
  };

  for (const tag of scanTags(html)) {
    const { name, attrs, index } = tag;

    if (Object.prototype.hasOwnProperty.call(attrs, "id")) {
      const id = attrs.id;
      if (id === "") {
        addWarning(doc, index, "Leeres id-Attribut", `<${name}>`);
      } else if (doc.ids.has(id)) {
        addError(
          doc,
          index,
          `Doppelte ID "${id}"`,
          `Zuerst verwendet in Zeile ${doc.ids.get(id)}`
        );
      } else {
        doc.ids.set(id, lineOf(html, index));
      }
    }

    if (name === "a" && attrs.name) {
      if (!doc.anchors.has(attrs.name)) {
        doc.anchors.set(attrs.name, lineOf(html, index));
      }
    }

    if (
      name === "meta" &&
      (attrs.name || "").toLowerCase() === "description"
    ) {
      if (doc.description) {
        addError(doc, index, "Mehrere Meta-Descriptions", "Pro Seite ist genau eine erlaubt.");
      } else {
        doc.description = { value: attrs.content || "", index };
      }
    }

    if (name === "img" && !Object.prototype.hasOwnProperty.call(attrs, "alt")) {
      addError(
        doc,
        index,
        "<img> ohne alt-Attribut",
        attrs.src ? `Bild: ${attrs.src}` : "Bild ohne src"
      );
    }

    if (name === "img") {
      const sources = [attrs.src, ...parseSrcset(attrs.srcset)].filter(Boolean);
      const hasLocalSource = sources.some(isLocalImageSource);
      if (hasLocalSource) {
        const missing = ["width", "height"].filter((attr) => !attrs[attr]);
        if (missing.length > 0) {
          addError(
            doc,
            index,
            `<img> ohne ${missing.join("/")}-Attribut`,
            attrs.src ? `Bild: ${attrs.src}` : "Bild ohne src"
          );
        }
      }
    }

    if (
      name === "input" &&
      (attrs.type || "").toLowerCase() === "image" &&
      !Object.prototype.hasOwnProperty.call(attrs, "alt")
    ) {
      addError(doc, index, "<input type=\"image\"> ohne alt-Attribut");
    }

    if (name === "area" && !Object.prototype.hasOwnProperty.call(attrs, "alt")) {
      addError(doc, index, "<area> ohne alt-Attribut");
    }

    const addRef = (kind, attr, value) => {
      if (value === undefined || value === null) return;
      doc.refs.push({ kind, attr, value: value.trim(), index });
    };

    if (name === "a" || name === "area") {
      addRef("link", "href", attrs.href);
    }

    if (name === "link" && attrs.href) {
      const relValue = (attrs.rel || "").toLowerCase();
      const checkableRels = [
        "alternate",
        "apple-touch-icon",
        "icon",
        "manifest",
        "mask-icon",
        "modulepreload",
        "prefetch",
        "preload",
        "stylesheet",
      ];
      if (checkableRels.some((value) => relValue.split(/\s+/).includes(value))) {
        addRef("resource", "href", attrs.href);
      }
    }

    if (name === "script") addRef("resource", "src", attrs.src);
    if (name === "img") addRef("resource", "src", attrs.src);
    if (name === "source") {
      addRef("resource", "src", attrs.src);
      for (const value of parseSrcset(attrs.srcset)) {
        addRef("resource", "srcset", value);
      }
    }
    if (name === "img") {
      for (const value of parseSrcset(attrs.srcset)) {
        addRef("resource", "srcset", value);
      }
    }
    if (name === "video") {
      addRef("resource", "src", attrs.src);
      addRef("resource", "poster", attrs.poster);
    }
    if (name === "audio") addRef("resource", "src", attrs.src);
    if (name === "track") addRef("resource", "src", attrs.src);
    if (name === "iframe") addRef("resource", "src", attrs.src);
    if (name === "embed") addRef("resource", "src", attrs.src);
    if (name === "object") addRef("resource", "data", attrs.data);
  }

  doc.jsonLd = parseJsonLdScripts(html);
  for (const entry of doc.jsonLd) {
    if (entry.error) {
      addError(doc, entry.index, "JSON-LD ist kein gültiges JSON", entry.error);
    }
  }

  return doc;
}

function walkFiles(dir) {
  const result = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...walkFiles(full));
    } else if (entry.isFile()) {
      result.push(full);
    }
  }
  return result;
}

function isFile(file) {
  try {
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

function decodeUrlPart(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function classifyRef(value, docRel) {
  if (!value) return { type: "self" };
  if (value.startsWith("#")) {
    return { type: "self", hash: decodeUrlPart(value.slice(1)) };
  }

  let url;
  if (value.startsWith("//")) {
    try {
      url = new URL(`https:${value}`);
    } catch {
      return { type: "invalid", reason: "ungültige URL" };
    }
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) {
    try {
      url = new URL(value);
    } catch {
      return { type: "invalid", reason: "ungültige URL" };
    }

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return { type: "skip", reason: url.protocol };
    }
  } else {
    const base = new URL(docRel, siteUrl);
    try {
      url = new URL(value, base);
    } catch {
      return { type: "invalid", reason: "ungültige relative URL" };
    }
  }

  if (url.origin !== siteOrigin) {
    url.hash = "";
    return { type: "external", url: url.href };
  }

  return {
    type: "internal",
    pathname: decodeUrlPart(url.pathname),
    hash: url.hash ? decodeUrlPart(url.hash.slice(1)) : "",
  };
}

function resolveTarget(pathname) {
  let rel = pathname.replace(/^\/+/, "");
  rel = path.posix.normalize(rel);
  if (rel === ".") rel = "";

  if (rel === ".." || rel.startsWith("../") || path.posix.isAbsolute(rel)) {
    return null;
  }

  const candidates = [];
  if (rel === "" || pathname.endsWith("/")) {
    candidates.push(path.posix.join(rel, "index.html"));
  } else {
    candidates.push(rel);
    if (!path.posix.extname(rel)) {
      candidates.push(path.posix.join(rel, "index.html"));
    }
  }

  for (const candidate of candidates) {
    const abs = path.join(DIST, ...candidate.split("/"));
    if (isFile(abs)) {
      return { rel: candidate, abs };
    }
  }

  return null;
}

function checkFragment(fromDoc, targetDoc, hash, ref) {
  if (!hash) return;
  if (hash === "top" || hash.startsWith(":~:")) return;
  if (!targetDoc) return; // Fragment bei Nicht-HTML-Dateien ignorieren.

  if (!targetDoc.ids.has(hash) && !targetDoc.anchors.has(hash)) {
    addError(
      fromDoc,
      ref.index,
      `Sprungziel "#${hash}" existiert nicht`,
      `${ref.attr}="${ref.value}" in ${targetDoc.rel}`
    );
  }
}

function externalReason(status) {
  if (status === 403) return "Zugriff verweigert (HTTP 403)";
  if (status === 404) return "nicht gefunden (HTTP 404)";
  if (status === 405 || status === 501) {
    return `Prüfung per HEAD nicht erlaubt (HTTP ${status})`;
  }
  if (status === 429) return "Rate-Limit (HTTP 429)";
  if (status >= 500) return `Serverfehler (HTTP ${status})`;
  return `HTTP ${status}`;
}

async function requestExternal(url, method) {
  const response = await fetch(url, {
    method,
    redirect: "follow",
    signal: AbortSignal.timeout(EXTERNAL_TIMEOUT_MS),
    headers: {
      "user-agent": "Mozilla/5.0 (compatible; tobias-gatschet.ch link checker)",
      ...(method === "GET" ? { range: "bytes=0-0" } : {}),
    },
  });

  // Antwortkörper bei GET nicht herunterladen; wir brauchen nur den Status.
  if (response.body) {
    try {
      await response.body.cancel();
    } catch {
      // Ignorieren: Der Status reicht für die Prüfung.
    }
  }

  return response;
}

async function checkExternal(urls) {
  const unique = [...new Set(urls)];
  const results = [];
  let next = 0;

  async function worker() {
    while (next < unique.length) {
      const url = unique[next];
      next += 1;

      try {
        let response = await requestExternal(url, "HEAD");

        // Manche Server beantworten HEAD nicht, obwohl die Seite existiert.
        if (response.status === 405 || response.status === 501) {
          response = await requestExternal(url, "GET");
        }

        if (response.status >= 400) {
          results.push({ url, reason: externalReason(response.status) });
        }
      } catch (error) {
        let reason = (error && error.message) || "nicht erreichbar";
        if (error && error.name === "TimeoutError") {
          reason = "Zeitüberschreitung";
        } else if (
          !error ||
          error.name === "TypeError" ||
          /fetch failed/i.test(reason)
        ) {
          reason = "nicht erreichbar (Netzwerkfehler)";
        }
        results.push({ url, reason });
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(EXTERNAL_CONCURRENCY, unique.length) },
    () => worker()
  );
  await Promise.all(workers);

  return results;
}

function printItem(prefix, item) {
  const location = item.line ? `${item.file}:${item.line}` : item.file;
  console.log(`${prefix} ${location}: ${item.message}`);
  if (item.detail) console.log(`         ${item.detail}`);
}

async function main() {
  if (!fs.existsSync(DIST)) {
    console.error(
      "✖ dist/ fehlt. Zuerst `npm run build:site` (Eleventy) ausführen."
    );
    process.exitCode = 1;
    return;
  }

  const htmlFiles = walkFiles(DIST)
    .filter((file) => file.endsWith(".html"))
    .sort();

  if (htmlFiles.length === 0) {
    console.error("✖ Keine HTML-Dateien in dist/ gefunden.");
    process.exitCode = 1;
    return;
  }

  console.log(
    `🔍 Prüfe ${htmlFiles.length} HTML-Dateien in dist/ auf Links, alt-Texte, Bildmasse, h1, doppelte IDs und Meta-Descriptions …`
  );

  const documents = new Map();
  for (const abs of htmlFiles) {
    const rel = path.relative(DIST, abs).split(path.sep).join("/");
    const html = fs.readFileSync(abs, "utf8");
    documents.set(rel, collectDocument(rel, html));
  }

  const descriptionEntries = [];
  for (const doc of documents.values()) {
    const headingIssues = findHeadingIssues({
      file: doc.rel,
      html: doc.html,
      expectedText: doc.rel === HOME_PAGE ? siteJobTitle : "",
    });
    for (const issue of headingIssues) {
      const item = {
        file: issue.file,
        line: lineOf(doc.html, issue.index),
        message: issue.message,
        detail: issue.detail,
      };
      if (issue.severity === "warning") {
        warnings.push(item);
      } else {
        errors.push(item);
      }
    }

    if (!doc.description) {
      addError(
        doc,
        0,
        "Meta-Description fehlt",
        "Jede Seite braucht eine eigene description mit 120–160 Zeichen."
      );
      continue;
    }

    const result = validateDescription(doc.description.value);
    if (!result.valid) {
      addError(
        doc,
        doc.description.index,
        `Meta-Description ${result.reason}`,
        `Aktuell: "${normalizeDescription(doc.description.value)}"`
      );
    }

    descriptionEntries.push({
      file: doc.rel,
      description: doc.description.value,
    });
  }

  for (const duplicate of findDuplicateDescriptions(descriptionEntries)) {
    const doc = documents.get(duplicate.file);
    addError(
      doc,
      doc.description.index,
      "Doppelte Meta-Description",
      `Gleicher Text wie in ${duplicate.first}`
    );
  }

  for (const issue of collectPersonPageIssues(documents, PERSON_PAGES)) {
    const doc = documents.get(issue.file);
    const item = {
      file: issue.file,
      line: doc ? lineOf(doc.html, issue.index) : 1,
      message: issue.message,
      detail: issue.detail,
    };

    if (issue.severity === "warning") {
      warnings.push(item);
    } else {
      errors.push(item);
    }
  }

  const externalUrls = new Set();

  for (const doc of documents.values()) {
    for (const ref of doc.refs) {
      const target = classifyRef(ref.value, doc.rel);

      if (target.type === "skip" || target.type === "self") {
        if (target.type === "self") {
          checkFragment(doc, doc, target.hash, ref);
        }
        continue;
      }

      if (target.type === "invalid") {
        addError(
          doc,
          ref.index,
          `Ungültiger ${ref.attr}-Wert "${ref.value}"`,
          target.reason
        );
        continue;
      }

      if (target.type === "external") {
        if (ref.kind === "link") externalUrls.add(target.url);
        continue;
      }

      const resolved = resolveTarget(target.pathname);
      if (!resolved) {
        addError(
          doc,
          ref.index,
          `${ref.kind === "link" ? "Interner Link" : "Ressource"} nicht gefunden: ${ref.value}`,
          `Erwartet unter dist/${target.pathname.replace(/^\/+/, "")}`
        );
        continue;
      }

      if (ref.kind === "link") {
        checkFragment(doc, documents.get(resolved.rel), target.hash, ref);
      }
    }
  }

  if (externalEnabled && externalUrls.size > 0 && errors.length === 0) {
    console.log(
      `🌐 Prüfe ${externalUrls.size} externe Links (Fehler sind nur Warnungen) …`
    );
    const externalFailures = await checkExternal([...externalUrls]);
    for (const failure of externalFailures) {
      warnings.push({
        file: "externe Links",
        line: 0,
        message: `Externer Link nicht erreichbar – ${failure.reason}: ${failure.url}`,
      });
    }
  } else if (externalUrls.size > 0 && errors.length === 0) {
    console.log(
      `ℹ ${externalUrls.size} externe Links übersprungen (mit --external prüfen).`
    );
  } else if (externalUrls.size > 0) {
    console.log(
      `ℹ ${externalUrls.size} externe Links nicht geprüft, weil bereits Fehler gefunden wurden.`
    );
  }

  if (warnings.length > 0) {
    console.log(`\n⚠ ${warnings.length} Warnung(en):`);
    for (const warning of warnings) printItem("  ⚠", warning);
  }

  if (errors.length > 0) {
    console.log(`\n✖ ${errors.length} Fehler:`);
    for (const error of errors) printItem("  ✖", error);
    console.log(
      "\nDer Build wurde abgebrochen. Bitte die oben genannten Stellen korrigieren."
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `\n✔ Prüfung erfolgreich: ${htmlFiles.length} Seiten, 0 Fehler, ${warnings.length} Warnung(en).`
  );
}

main().catch((error) => {
  console.error("✖ Link-/HTML-Prüfung unerwartet fehlgeschlagen:");
  console.error(error);
  process.exitCode = 1;
});
