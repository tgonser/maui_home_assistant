import { test } from "node:test";
import assert from "node:assert/strict";
import { clockLabel, onTimeLabel, stepTime } from "./yardSchedule.ts";

test("clockLabel", () => {
  assert.equal(clockLabel("22:30:00"), "10:30 PM");
  assert.equal(clockLabel("00:15:00"), "12:15 AM");
  assert.equal(clockLabel("12:00:00"), "12:00 PM");
});

test("stepTime wraps round midnight", () => {
  assert.equal(stepTime("22:30:00", 15), "22:45:00");
  assert.equal(stepTime("23:45:00", 15), "00:00:00");
  assert.equal(stepTime("00:00:00", -15), "23:45:00");
});

test("onTimeLabel adds the offset to sunset", () => {
  assert.equal(onTimeLabel("2026-12-29T03:54:04+00:00", 15), "6:09 PM");
  assert.equal(onTimeLabel(undefined, 15), "");
});

import { encodeLook, lookSlotFor, parseLook } from "./yardSchedule.ts";

test("encodeLook / parseLook round trip, name cleaned, fits 255", () => {
  const groups = Array.from({ length: 21 }, (_, i) => ({ Grp: i + 1, Colr: (i % 15) + 1, Inten: 100 }));
  const raw = encodeLook("Party | night, 1:2", groups);
  assert.ok(raw.length <= 255);
  const look = parseLook(raw)!;
  assert.equal(look.name, "Party night 1 2");
  assert.equal(look.groups.length, 21);
  assert.deepEqual(look.groups[20], { grp: 21, color: 6, level: 100 });
  assert.equal(parseLook(""), null);
  assert.equal(parseLook("unknown"), null);
});

test("lookSlotFor: same name overwrites, else first empty, else none", () => {
  const a = "Xmas|1:4:50";
  assert.equal(lookSlotFor("xmas", { 1: "", 2: a }), 2);
  assert.equal(lookSlotFor("Party", { 1: a, 2: "" }), 2);
  assert.equal(lookSlotFor("Party", { 1: a, 2: a, 3: a, 4: a, 5: a, 6: a }), null);
});
