const test = require("node:test");
const assert = require("node:assert/strict");
const { linkedinEmbed, byPlatform, profileUrl } = require("../lib/social");

test("linkedinEmbed erkennt beide URL-Formen", () => {
  const expected = "https://www.linkedin.com/embed/feed/update/urn:li:activity:123";
  assert.equal(linkedinEmbed("https://www.linkedin.com/posts/name_titel-activity-123-abcd"), expected);
  assert.equal(linkedinEmbed("https://www.linkedin.com/feed/update/urn:li:activity:123/"), expected);
});

test("linkedinEmbed liefert für fremde URLs nichts", () => {
  assert.equal(linkedinEmbed("https://example.com/"), "");
  assert.equal(linkedinEmbed(undefined), "");
});

test("Plattformfilter ignorieren Gross-/Kleinschreibung", () => {
  const entries = [{ platform: "LinkedIn", url: "a" }, { platform: "x", url: "b" }];
  assert.deepEqual(byPlatform(entries, "linkedin"), [entries[0]]);
  assert.equal(profileUrl(entries, "X"), "b");
  assert.equal(profileUrl(entries, "mastodon"), "");
});
