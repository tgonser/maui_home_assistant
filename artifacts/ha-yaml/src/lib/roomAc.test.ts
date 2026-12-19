import test from "node:test";
import assert from "node:assert/strict";
import { roomAcRows } from "../components/v2/EnergyScreen";

test("roomAcRows reads hours and cost per suite", () => {
  const st = new Map<string, any>([
    ["input_number.maui_ac_hours_today_beach", { state: "2.5" }],
    ["sensor.beach_ac_cost_today", { state: "1.37" }],
    ["binary_sensor.beach_ac_cooling", { state: "on" }],
  ]);
  const rows = roomAcRows(st);
  assert.equal(rows.length, 4);
  assert.equal(rows[0].name, "Beach");
  assert.equal(rows[0].cooling, true);
  assert.deepEqual(rows[0].cells[0], { hours: 2.5, cost: 1.37 });
  assert.equal(rows[1].cells[0].hours, null);
});
