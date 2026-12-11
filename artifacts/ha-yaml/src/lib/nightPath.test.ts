import { test } from "node:test";
import assert from "node:assert/strict";
import { clockLabel, nightPathHours, timeInputValue } from "./nightPath.ts";

test("clock labels", () => {
  assert.equal(clockLabel("22:00:00"), "10 PM");
  assert.equal(clockLabel("06:00:00"), "6 AM");
  assert.equal(clockLabel("00:30:00"), "12:30 AM");
  assert.equal(clockLabel("12:00:00"), "12 PM");
  assert.equal(clockLabel("unknown"), null);
});

test("hours text falls back to the default", () => {
  assert.equal(nightPathHours("22:00:00", "06:00:00"), "10 PM–6 AM");
  assert.equal(nightPathHours("21:30:00", "07:00:00"), "9:30 PM–7 AM");
  assert.equal(nightPathHours("unknown", undefined), "10 PM–6 AM");
});

test("time input value", () => {
  assert.equal(timeInputValue("22:00:00"), "22:00");
  assert.equal(timeInputValue("unavailable"), "");
});
