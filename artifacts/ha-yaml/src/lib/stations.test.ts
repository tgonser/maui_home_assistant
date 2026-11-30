import { test } from "node:test";
import assert from "node:assert/strict";
import { STATIONS, isStationUrl, stationFor } from "./stations.ts";

test("stations are stream addresses the wake-up package recognises", () => {
  for (const s of STATIONS) assert.ok(isStationUrl(s.url), s.label);
  assert.equal(isStationUrl("spotify:playlist:abc"), false);
  assert.equal(stationFor("https://kmno.streamguys1.com/live")?.label, "Mana'o Radio");
  assert.ok(STATIONS.every((s) => s.url.length < 255), "fits input_text (max 255)");
});
