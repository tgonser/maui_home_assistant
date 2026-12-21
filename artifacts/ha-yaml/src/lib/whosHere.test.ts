import test from "node:test";
import assert from "node:assert/strict";
import { whosHere, agoText } from "./whosHere.ts";

test("whosHere splits Now (10 min) and Today (24 h)", () => {
  const now = Date.parse("2026-12-21T20:40:00Z");
  const st = new Map<string, any>([
    ["sensor.last_recognised_face", { state: "Emily", attributes: { last_seen: {
      Emily: "2026-12-21T10:35:00-10:00",   // 5 min ago → Now
      Ellen: "2026-12-21T08:40:00-10:00",   // 2 h ago → Today
      Old: "2026-12-19T10:00:00-10:00",     // too old → hidden
      Tom: "2026-12-21T09:00:00-10:00",     // phone home → Now, not Today
    } } }],
    ["person.tom", { state: "home", attributes: { friendly_name: "Tom" } }],
    ["person.away", { state: "not_home", attributes: { friendly_name: "Away" } }],
  ]);
  const r = whosHere(st, now);
  assert.deepEqual(r.now.map((p) => p.name), ["Emily", "Tom"]);
  assert.equal(r.now[0].how, "5 min ago");
  assert.equal(r.now[1].how, "phone home");
  assert.deepEqual(r.today.map((p) => p.name), ["Ellen"]);
  assert.equal(r.today[0].how, "2 h ago");
});

test("whosHere copes with nothing yet", () => {
  assert.deepEqual(whosHere(new Map(), Date.now()), { now: [], today: [] });
  assert.equal(agoText(30_000), "just now");
});
