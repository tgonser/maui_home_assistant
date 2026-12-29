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
