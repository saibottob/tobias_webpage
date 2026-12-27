"use strict";

/**
 * Gliederung von gerendertem Markdown: Anker für h2-Überschriften,
 * Inhaltsverzeichnis der Artikel und einzelne Abschnitte der Werdegang-Texte.
 */

const { categorySlug } = require("./categories");

const HEADING = /<h2\b([^>]*)>([\s\S]*?)<\/h2>/gi;

function plainText(html) {
  return String(html || "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Entfernt ein Emoji am Anfang, damit das Inhaltsverzeichnis ruhig bleibt. */
function withoutLeadingEmoji(text) {
  return text.replace(/^(?:[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D]+\s*)+/u, "");
}

/** Markdown-It-Regel: jede h2 bekommt eine auf der Seite eindeutige ID. */
function headingIds(md) {
  md.core.ruler.push("heading_ids", (state) => {
    const used = new Set();
    state.tokens.forEach((token, index) => {
      if (token.type !== "heading_open" || token.tag !== "h2") return;
      const base = categorySlug(state.tokens[index + 1].content) || "abschnitt";
      let id = base;
      for (let n = 2; used.has(id); n += 1) id = `${base}-${n}`;
      used.add(id);
      token.attrSet("id", id);
    });
  });
}

function tableOfContents(html) {
  return [...String(html || "").matchAll(HEADING)]
    .map(([, attributes, inner]) => ({
      id: (attributes.match(/\bid="([^"]+)"/) || [])[1],
      text: withoutLeadingEmoji(plainText(inner)),
    }))
    .filter((entry) => entry.id && entry.text);
}

/**
 * Liefert den ersten Abschnitt, dessen h2 einem der Namen entspricht, als
 * `{ title, html }`. Die Reihenfolge der Namen ist die Priorität.
 */
function contentSection(html, names) {
  const source = String(html || "");
  const headings = [...source.matchAll(HEADING)];
  for (const name of [].concat(names)) {
    const index = headings.findIndex((heading) => plainText(heading[2]) === name);
    if (index === -1) continue;
    const start = headings[index].index + headings[index][0].length;
    const next = headings[index + 1];
    return { title: name, html: source.slice(start, next ? next.index : undefined).trim() };
  }
  return null;
}

/** Beginnt der Text selbst mit einem Bild, entfällt das Titelbild darüber. */
function startsWithImage(html) {
  return /^\s*(?:<p>\s*)?<(?:img|picture|figure)\b/i.test(String(html || ""));
}

/**
 * Ersetzt animierte Grafiken durch ihr Standbild (`data-still`), weil
 * Feed-Reader Inline-SVG und das CSS der Website nicht verlässlich anzeigen.
 */
function graphicsToImages(html) {
  return String(html || "").replace(
    /<figure\b[^>]*\bdata-still="([^"]+)" data-alt="([^"]*)"[^>]*>[\s\S]*?<\/figure>/gi,
    '<p><img src="$1" alt="$2" sizes="700px"></p>',
  );
}

module.exports = { graphicsToImages, startsWithImage, headingIds, tableOfContents, contentSection };
