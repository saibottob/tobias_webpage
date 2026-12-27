const test = require("node:test");
const assert = require("node:assert/strict");
const { byPlatform, profileUrl } = require("../lib/social");

test("Plattformfilter ignorieren Gross-/Kleinschreibung", () => {
  const entries = [{ platform: "LinkedIn", url: "a" }, { platform: "x", url: "b" }];
  assert.deepEqual(byPlatform(entries, "linkedin"), [entries[0]]);
  assert.equal(profileUrl(entries, "X"), "b");
  assert.equal(profileUrl(entries, "mastodon"), "");
});
