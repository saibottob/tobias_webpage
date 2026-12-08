"use strict";

/**
 * Kleine Helfer für die Prüfung von JSON-LD im gebauten HTML. Die Templates
 * erzeugen die strukturierten Daten; lib/check-site.js stellt damit sicher,
 * dass sie gültig sind und die Person-Angaben auf Start- und Über-mich-Seite
 * vollständig bleiben.
 */

const JSON_LD_SCRIPT =
  /<script\b[^>]*\stype\s*=\s*(["'])application\/ld\+json\1[^>]*>([\s\S]*?)<\/script>/gi;

function parseJsonLdScripts(html) {
  const source = typeof html === "string" ? html : "";
  const scripts = [];

  for (const match of source.matchAll(JSON_LD_SCRIPT)) {
    try {
      scripts.push({
        data: JSON.parse(match[2]),
        error: null,
        index: match.index,
      });
    } catch (error) {
      scripts.push({
        data: null,
        error: error.message,
        index: match.index,
      });
    }
  }

  return scripts;
}

function isPersonSchema(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
  return types.includes("Person");
}

function findPersonIn(value) {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const person = findPersonIn(entry);
      if (person) return person;
    }
    return null;
  }

  if (!value || typeof value !== "object") return null;
  if (isPersonSchema(value)) return value;

  if (Array.isArray(value["@graph"])) {
    return findPersonIn(value["@graph"]);
  }

  return null;
}

function findPersonSchema(scripts) {
  for (const entry of scripts || []) {
    if (entry.error) continue;
    const person = findPersonIn(entry.data);
    if (person) return person;
  }
  return null;
}

/**
 * Harte Fehler: nur Felder, die aus src/_data/site.json stammen und damit
 * immer gesetzt sein müssen.
 */
function validatePersonSchema(person) {
  const issues = [];
  for (const field of ["name", "jobTitle", "url"]) {
    if (typeof person[field] !== "string" || !person[field].trim()) {
      issues.push(`Person-JSON-LD ohne ${field}`);
    }
  }
  return issues;
}

function hasLinkedInProfile(person) {
  const profiles = Array.isArray(person.sameAs) ? person.sameAs : [person.sameAs];
  return profiles.some(
    (url) => typeof url === "string" && /^https:\/\/(www\.)?linkedin\.com\//i.test(url)
  );
}

/**
 * Weiche Prüfung: Die LinkedIn-URL kommt aus src/_data/social.json. Fehlt sie
 * dort, wird sie laut Issue-Vorgabe nicht erfunden – der Build bleibt grün und
 * der offene Punkt wird nur als Warnung ausgegeben.
 */
function personSchemaWarnings(person) {
  return hasLinkedInProfile(person) ? [] : ["Person-JSON-LD ohne LinkedIn-URL in sameAs"];
}

/**
 * Eleventy legt HTML-Templates in einen Ordner: aus src/aboutme.html wird
 * dist/aboutme/index.html (im Build mit `npm run build:site` verifiziert).
 * Damit ein anderer Output-Pfad die Prüfung nicht grundlos scheitern lässt,
 * werden beide Schreibweisen akzeptiert; fehlt beides, bleibt es ein Fehler.
 */
function pageCandidates(rel) {
  if (rel.endsWith("/index.html")) {
    return [rel, `${rel.slice(0, -"/index.html".length)}.html`];
  }
  if (rel !== "index.html" && rel.endsWith(".html")) {
    return [rel, `${rel.slice(0, -".html".length)}/index.html`];
  }
  return [rel];
}

/**
 * Prüft die Person-Angaben auf den dafür vorgesehenen Seiten. Fehlt eine der
 * Seiten in dist/, wird das als Fehler gemeldet, statt sie stillschweigend zu
 * überspringen. So fällt auf, wenn sich der Output-Pfad einer Seite ändert und
 * die Prüfung sonst nie mehr laufen würde.
 *
 * Jeder Befund trägt eine `severity`: `error` bricht den Build ab, `warning`
 * erscheint nur in der Warnliste (z. B. eine fehlende LinkedIn-URL, die nicht
 * erfunden werden darf).
 *
 * @param {Map<string, {jsonLd?: Array}>|Record<string, {jsonLd?: Array}>} documents
 * @param {Iterable<string>} pageFiles
 * @returns {Array<{file: string, index: number, message: string, detail: string, severity: "error"|"warning"}>}
 */
function collectPersonPageIssues(documents, pageFiles) {
  const issues = [];
  const lookup = (rel) =>
    documents instanceof Map ? documents.get(rel) : documents && documents[rel];

  for (const rel of pageFiles || []) {
    const file = pageCandidates(rel).find((candidate) => lookup(candidate));
    const doc = file ? lookup(file) : null;

    if (!doc) {
      issues.push({
        file: rel,
        index: 0,
        message: "Person-JSON-LD-Seite fehlt in dist/",
        detail: `PERSON_PAGES in lib/check-site.js nennt ${rel}, aber die Seite wurde nicht gebaut (geprüft: ${pageCandidates(rel).join(", ")}).`,
        severity: "error",
      });
      continue;
    }

    const person = findPersonSchema(doc.jsonLd);
    if (!person) {
      issues.push({
        file,
        index: 0,
        message: "Person-JSON-LD fehlt",
        detail: "Start- und Über-mich-Seite brauchen ein Person-Schema.",
        severity: "error",
      });
      continue;
    }

    for (const message of validatePersonSchema(person)) {
      issues.push({
        file,
        index: 0,
        message,
        detail: "Siehe src/_includes/jsonld-person.html und src/_data/site.json.",
        severity: "error",
      });
    }

    for (const message of personSchemaWarnings(person)) {
      issues.push({
        file,
        index: 0,
        message,
        detail:
          "Profil-URL in src/_data/social.json (profiles → LinkedIn) ergänzen; das Feld wird bewusst nicht erfunden und bricht den Build nicht ab.",
        severity: "warning",
      });
    }
  }

  return issues;
}

module.exports = {
  parseJsonLdScripts,
  findPersonSchema,
  validatePersonSchema,
  personSchemaWarnings,
  pageCandidates,
  collectPersonPageIssues,
};
