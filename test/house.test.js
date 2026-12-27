const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const house = require("../src/_data/house.json");
const svg = fs.readFileSync(path.join(__dirname, "../src/_includes/graphics/house.html"), "utf8");

test("jedes Gerät der Hausgrafik hat genau eine Antwort und umgekehrt (ausser faqOnly)", () => {
  const spots = [...svg.matchAll(/g\.spot\("(\w+)", "(\w+)"/g)].map(([, group, id]) => `${group}-${id}`);
  const answers = Object.entries(house).flatMap(([group, items]) => 
    items.filter((item) => !item.faqOnly).map((item) => `${group}-${item.id}`)
  );
  assert.deepEqual(spots.sort(), answers.sort());
});
