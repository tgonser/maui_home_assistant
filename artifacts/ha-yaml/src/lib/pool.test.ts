import { test } from "node:test";
import assert from "node:assert/strict";
import { activeSchedules, careView, parseSchedule, pumpViews, poolWatts, heaterViews, waterTemp } from "./pool.ts";

const P = "back_yard_omnilogic_";
const mk = (rows: [string, string, Record<string, unknown>?][]) => new Map(rows.map(([id, state, attributes]) => [id, { state, attributes: attributes ?? {} }]));

test("schedule ids become readable times", () => {
  assert.deepEqual(parseSchedule(`switch.${P}pool_schedule_pool_filter_08_30_11_59_motuwethfrsasu`), {
    id: `switch.${P}pool_schedule_pool_filter_08_30_11_59_motuwethfrsasu`, what: "Pool filter", from: "8:30 AM", to: "11:59 AM", days: "Daily", enabled: true,
  });
  const s = parseSchedule(`switch.${P}backyard_schedule_lights_h2o_19_00_22_00_motuwethfrsasu`)!;
  assert.equal(s.what, "Lights H2O");
  assert.equal(s.from, "7:00 PM");
  assert.equal(s.to, "10:00 PM");
  assert.equal(parseSchedule(`switch.${P}pool_schedule_pool_lights_26_26_23_59_motuwethfrsasu`)!.from, "sunset");
  assert.equal(parseSchedule(`switch.${P}spa_schedule_none_13_33_00_00_su`), null);
  assert.equal(parseSchedule(`switch.${P}spa_schedule_spa_pump_12_00_14_00_sasu`)!.days, "Sat, Sun");
});

test("only switched-on schedules are listed, earliest first", () => {
  const st = mk([
    [`switch.${P}pool_schedule_pool_filter_14_00_16_00_motuwethfrsasu`, "on"],
    [`switch.${P}pool_schedule_pool_filter_08_30_11_59_motuwethfrsasu`, "on"],
    [`switch.${P}pool_schedule_fire_bowl_19_00_22_00_motuwethfrsasu`, "off"],
  ]);
  assert.deepEqual(activeSchedules(st).map((s) => s.from), ["8:30 AM", "2:00 PM"]);
});

test("pumps show speed and power only while running", () => {
  const st = mk([
    [`switch.${P}pool_pool_filter`, "on"], [`number.${P}pool_pool_filter_speed`, "50", { omni_current_rpm: 1600 }], [`sensor.${P}pool_pool_filter_power`, "233"],
    [`switch.${P}spa_spa_pump`, "off"], [`sensor.${P}spa_spa_pump_power`, "0"],
    [`button.${P}pool_pool_filter_low_speed`, "unknown", { speed: 25 }], [`button.${P}pool_pool_filter_medium_speed`, "unknown", { speed: 50 }], [`button.${P}pool_pool_filter_high_speed`, "unknown", { speed: 100 }],
    [`switch.${P}pool_edge_pump`, "off"], [`button.${P}pool_edge_pump_low_speed`, "unknown", { speed: 50 }], [`button.${P}pool_edge_pump_medium_speed`, "unknown", { speed: 50 }], [`button.${P}pool_edge_pump_high_speed`, "unknown", { speed: 100 }],
  ]);
  const v = pumpViews(st);
  assert.equal(v[0].label, "On · 1600 RPM · 233 W");
  assert.deepEqual(v[0].speeds.map((b) => `${b.label}${b.active ? "*" : ""}`), ["Low", "Medium*", "High"]);
  assert.deepEqual(v[1].speeds.map((b) => b.label), ["Medium", "High"]);
  assert.equal(v[2].label, "Off");
  assert.deepEqual(v[2].speeds, []);
  assert.equal(poolWatts(st), 233);
});

test("water care flags low salt, low ORP and an off chlorinator", () => {
  const st = mk([
    [`switch.${P}pool_chlorinator`, "off"], [`sensor.${P}pool_chlorinator_average_salt_level`, "2300"],
    [`sensor.${P}pool_ph_ph`, "7.5", { omni_target_value: 7.4 }], [`sensor.${P}pool_ph_orp`, "375"],
  ]);
  const c = careView(st);
  assert.equal(c.saltLow, true);
  assert.equal(c.orpLow, true);
  assert.equal(c.phTarget, 7.4);
  assert.equal(c.warnings.length, 3);
  const ok = careView(mk([[`switch.${P}pool_chlorinator`, "on"], [`sensor.${P}pool_chlorinator_average_salt_level`, "3200"], [`sensor.${P}pool_ph_ph`, "-1.2"]]));
  assert.equal(ok.ph, null);
  assert.deepEqual(ok.warnings, []);
});

test("heaters and water temperatures", () => {
  const st = mk([
    [`water_heater.${P}pool_heater`, "off", { current_temperature: 77, temperature: 86, min_temp: 75, max_temp: 90 }],
    [`sensor.${P}pool_watersensor`, "77"], [`sensor.${P}spa_watersensor`, "unknown"],
  ]);
  assert.deepEqual(heaterViews(st)[0], { id: `water_heater.${P}pool_heater`, name: "Pool heat", on: false, current: 77, target: 86, min: 75, max: 90 });
  assert.equal(waterTemp(st, "pool"), 77);
  assert.equal(waterTemp(st, "spa"), null);
});
