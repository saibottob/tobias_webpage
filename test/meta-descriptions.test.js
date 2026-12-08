const test = require("node:test");
const assert = require("node:assert/strict");
const {
  MIN_DESCRIPTION_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  normalizeDescription,
  descriptionLength,
  validateDescription,
  findDuplicateDescriptions,
} = require("../lib/meta-descriptions");

function textOfLength(length) {
  return "a".repeat(length);
}

test("normalizeDescription trimmt und vereinheitlicht Leerraum", () => {
  assert.equal(
    normalizeDescription("  Ein   Text\nmit\tLeerraum  "),
    "Ein Text mit Leerraum"
  );
  assert.equal(normalizeDescription(undefined), "");
});

test("descriptionLength zählt Zeichen statt UTF-16-Einheiten", () => {
  assert.equal(descriptionLength("Grüezi 🚀"), 8);
});

test("Descriptions an den Grenzen von 120 und 160 Zeichen sind gültig", () => {
  assert.deepEqual(validateDescription(textOfLength(MIN_DESCRIPTION_LENGTH)), {
    valid: true,
    length: MIN_DESCRIPTION_LENGTH,
    reason: "",
  });
  assert.deepEqual(validateDescription(textOfLength(MAX_DESCRIPTION_LENGTH)), {
    valid: true,
    length: MAX_DESCRIPTION_LENGTH,
    reason: "",
  });
});

test("zu kurze, zu lange und fehlende Descriptions werden abgelehnt", () => {
  const short = validateDescription(textOfLength(MIN_DESCRIPTION_LENGTH - 1));
  assert.equal(short.valid, false);
  assert.match(short.reason, /zu kurz/);

  const long = validateDescription(textOfLength(MAX_DESCRIPTION_LENGTH + 1));
  assert.equal(long.valid, false);
  assert.match(long.reason, /zu lang/);

  const empty = validateDescription("   ");
  assert.equal(empty.valid, false);
  assert.match(empty.reason, /fehlt/);
});

test("gleiche Descriptions werden als Duplikat erkannt", () => {
  const duplicates = findDuplicateDescriptions([
    { file: "index.html", description: "Ein Text" },
    { file: "blog.html", description: "  Ein   Text " },
    { file: "kontakt.html", description: "Ein anderer Text" },
  ]);

  assert.deepEqual(duplicates, [
    {
      file: "blog.html",
      first: "index.html",
      description: "Ein Text",
    },
  ]);
});
