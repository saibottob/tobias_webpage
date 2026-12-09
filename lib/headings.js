"use strict";

/**
 * Kleine Helfer für die Prüfung der <h1>-Überschriften im gebauten HTML.
 * lib/check-site.js stellt damit sicher, dass jede Seite genau eine h1 hat
 * und die Startseite die berufliche Rolle nennt.
 */

const H1_PATTERN = /<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/gi;

const NAMED_ENTITIES = {
  amp: "&",
  apos: "'",
  gt: ">",
  lt: "<",
  nbsp: " ",
  quot: '"',
};

function fromCodePoint(code) {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return null;
  try {
    return String.fromCodePoint(code);
  } catch {
    return null;
  }
}

function decodeEntities(value) {
  return value.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) {
      return fromCodePoint(Number.parseInt(lower.slice(2), 16)) || match;
    }
    if (lower.startsWith("#")) {
      return fromCodePoint(Number.parseInt(lower.slice(1), 10)) || match;
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, lower)
      ? NAMED_ENTITIES[lower]
      : match;
  });
}

/**
 * Entfernt Kommentare und Tags. Tags werden durch ein Leerzeichen ersetzt,
 * damit aus `<span>Smart</span><span>Energy</span>` keine Wortverkettung wird.
 */
function normalizeHeadingText(value) {
  return decodeEntities(
    String(value || "")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]*>/g, " ")
  )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Liefert alle h1 mit normalisiertem Text und Position im HTML.
 *
 * @param {string} html
 * @returns {Array<{text: string, index: number}>}
 */
function collectH1(html) {
  const headings = [];
  for (const match of String(html || "").matchAll(H1_PATTERN)) {
    headings.push({
      text: normalizeHeadingText(match[1]),
      index: match.index,
    });
  }
  return headings;
}

/**
 * Prüft die h1 einer Seite. Jede Seite braucht genau eine h1; auf der
 * Startseite muss zusätzlich die erwartete Rolle vorkommen.
 *
 * @param {{file: string, html: string, expectedText?: string}} page
 * @returns {Array<{file: string, index: number, message: string, detail: string, severity: "error"}>}
 */
function findHeadingIssues({ file, html, expectedText = "" } = {}) {
  const headings = collectH1(html);
  const issues = [];

  if (headings.length === 0) {
    issues.push({
      file,
      index: 0,
      message: "<h1>-Überschrift fehlt",
      detail: "Jede Seite braucht genau eine h1.",
      severity: "error",
    });
  } else if (headings.length > 1) {
    issues.push({
      file,
      index: headings[1].index,
      message: "Mehrere <h1>-Überschriften",
      detail: `Gefunden: ${headings.length}. Pro Seite ist genau eine h1 erlaubt.`,
      severity: "error",
    });
  }

  const role = String(expectedText || "").trim();
  if (role && headings.length === 1 && !headings[0].text.includes(role)) {
    issues.push({
      file,
      index: headings[0].index,
      message: "Startseiten-h1 nennt die Rolle nicht",
      detail: `Erwartet: "${role}". Aktuell: "${headings[0].text}"`,
      severity: "error",
    });
  }

  return issues;
}

module.exports = {
  collectH1,
  findHeadingIssues,
  normalizeHeadingText,
};
