"use strict";

/**
 * Regeln für Meta-Descriptions:
 *
 * - jede Seite braucht einen eigenen Text
 * - 120 bis 160 Zeichen (ohne umgebende Leerzeichen)
 * - keine zwei Seiten teilen sich denselben Text
 *
 * Die Prüfung läuft nach dem Build in lib/check-site.js über die tatsächlich
 * erzeugten HTML-Dateien. So werden auch geerbte oder generierte Seiten
 * erfasst, nicht nur die Quelldateien mit Frontmatter.
 */

const MIN_DESCRIPTION_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 160;

function normalizeDescription(value) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim();
}

function descriptionLength(value) {
  return Array.from(normalizeDescription(value)).length;
}

/**
 * @returns {{valid: boolean, length: number, reason: string}}
 */
function validateDescription(value) {
  const text = normalizeDescription(value);
  const length = descriptionLength(text);

  if (!text) {
    return { valid: false, length, reason: "fehlt" };
  }
  if (length < MIN_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      length,
      reason: `zu kurz (${length} Zeichen, mindestens ${MIN_DESCRIPTION_LENGTH})`,
    };
  }
  if (length > MAX_DESCRIPTION_LENGTH) {
    return {
      valid: false,
      length,
      reason: `zu lang (${length} Zeichen, maximal ${MAX_DESCRIPTION_LENGTH})`,
    };
  }

  return { valid: true, length, reason: "" };
}

/**
 * Findet Seiten mit identischer Meta-Description. Erwartet Einträge in der
 * Form { file, description } und liefert pro Duplikat das erste Vorkommen.
 *
 * @returns {Array<{file: string, first: string, description: string}>}
 */
function findDuplicateDescriptions(entries) {
  const seen = new Map();
  const duplicates = [];

  for (const entry of entries) {
    const text = normalizeDescription(entry && entry.description);
    if (!text) continue;

    if (seen.has(text)) {
      duplicates.push({
        file: entry.file,
        first: seen.get(text),
        description: text,
      });
    } else {
      seen.set(text, entry.file);
    }
  }

  return duplicates;
}

module.exports = {
  MIN_DESCRIPTION_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  normalizeDescription,
  descriptionLength,
  validateDescription,
  findDuplicateDescriptions,
};
