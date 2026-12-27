const test = require("node:test");
const assert = require("node:assert/strict");
const { buildStations } = require("../lib/stations");

const entry = (url, startDate, data = {}) => ({
  url,
  data: { startDate, title: `Titel ${url}`, period: `Zeit ${url}`, ...data },
});

test("buildStations fasst Einträge mit gleicher Station zusammen, älteste zuerst", () => {
  const stations = buildStations([
    entry("/neu/", "2025-10-01"),
    entry("/bachelor/", "2018-08-01", { station: "eth", stationName: "ETH" }),
    entry("/master/", "2020-05-01", { station: "eth", stationName: "ETH" }),
    entry("/alt/", "2017-01-01", { stationRole: "Web", stationIcon: "chat" }),
  ]);
  assert.deepEqual(stations.map((s) => s.name), ["Titel /alt/", "ETH", "Titel /neu/"]);
  assert.deepEqual(stations[1].items.map((i) => i.url), ["/master/", "/bachelor/"]);
  assert.equal(stations[0].role, "Web");
});

test("ohne Stationsfelder gelten Titel und Zeitraum des Eintrags", () => {
  const [station] = buildStations([entry("/x/", "2026-01-01")]);
  assert.equal(station.name, "Titel /x/");
  assert.equal(station.years, "Zeit /x/");
  assert.equal(station.icon, "");
});
