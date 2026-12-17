import { test } from "node:test";
import assert from "node:assert/strict";
import { agoText, isMotionSensor, lastMotionFromHistory, recentMotion } from "./motionList.ts";
import { modeGuard } from "./houseMode.ts";

const st = (entity_id: string, state: string, attributes: Record<string, unknown>, last_changed = "2026-11-24T10:00:00Z") =>
  ({ entity_id, state, attributes, last_changed, last_updated: last_changed }) as never;

test("motion sensors exclude cameras and sub-entities", () => {
  assert.equal(isMotionSensor(st("binary_sensor.stair", "off", { device_class: "motion", friendly_name: "USL-Motion_Stair" })), true);
  assert.equal(isMotionSensor(st("binary_sensor.pool_g6_ptz_motion", "on", { device_class: "motion", friendly_name: "Pool G6 PTZ Motion" })), false);
  assert.equal(isMotionSensor(st("binary_sensor.motion_bath_battery", "off", {})), false);
});

test("recentMotion: active first, then newest", () => {
  const m = new Map([
    ["a", st("binary_sensor.a", "off", { device_class: "motion", friendly_name: "A" }, "2026-11-24T10:00:00Z")],
    ["b", st("binary_sensor.b", "off", { device_class: "motion", friendly_name: "B" }, "2026-11-24T11:00:00Z")],
    ["c", st("binary_sensor.c", "on", { device_class: "motion", friendly_name: "C" }, "2026-11-24T09:00:00Z")],
  ]);
  const lastOn = new Map([["binary_sensor.a", Date.parse("2026-11-24T10:00:00Z")], ["binary_sensor.b", Date.parse("2026-11-24T11:00:00Z")]]);
  assert.deepEqual(recentMotion(m, lastOn).map((x) => x.name), ["C", "B", "A"]);
  assert.equal(agoText(0, 30_000), "just now");
  assert.equal(agoText(0, 5 * 60_000), "5 min ago");
  assert.equal(agoText(0, 3 * 86_400_000), "3 days ago");
});

test("modeGuard locks Owners after 48 h away on Vacation", () => {
  const now = Date.parse("2026-11-24T10:00:00Z");
  const m = new Map([
    ["input_select.maui_house_mode", st("input_select.maui_house_mode", "Vacation", {})],
    ["device_tracker.tom_iphone17_temp", st("device_tracker.tom_iphone17_temp", "not_home", {}, "2026-11-20T10:00:00Z")],
  ]);
  assert.equal(modeGuard(m, now).ownersLocked, true);
  m.set("input_select.maui_house_mode", st("input_select.maui_house_mode", "Suspend", {}));
  assert.equal(modeGuard(m, now).ownersLocked, false);
});

test("a restart is not motion: idle sensors use history, not their reset last_changed", () => {
  const restart = "2026-11-27T16:01:00Z";
  const m = new Map([
    ["a", st("binary_sensor.a", "off", { device_class: "motion", friendly_name: "A" }, restart)],
    ["b", st("binary_sensor.b", "off", { device_class: "motion", friendly_name: "B" }, restart)],
  ]);
  const hist = lastMotionFromHistory({
    "binary_sensor.a": [{ s: "off", lu: 1795700000 }, { s: "on", lu: 1795701000 }, { s: "off", lu: 1795701100 }, { s: "unavailable", lu: 1795795200 }, { s: "on", lu: 1795795260 }, { s: "off", lu: 1795795300 }],
    "binary_sensor.b": [{ s: "unknown", lu: 1795795260 }, { s: "off", lu: 1795795261 }],
  });
  assert.equal(hist.get("binary_sensor.a"), 1795701000 * 1000);
  assert.equal(hist.has("binary_sensor.b"), false);
  const r = recentMotion(m, hist);
  assert.deepEqual(r.map((x) => [x.name, x.changed]), [["A", 1795701000 * 1000], ["B", null]]);
});

test("Access reader camera motion is not a motion sensor; doors are listed with motion", async () => {
  const { isDoorSensor, doorSensorLabel, recentActivity, activityText } = await import("./motionList.ts");
  assert.equal(isMotionSensor(st("binary_sensor.mud_room_door_hub_entry_motion", "off", { device_class: "motion", friendly_name: "Mud room door hub - Entry Motion" })), false);
  assert.equal(isDoorSensor(st("binary_sensor.makena_alarm_zone_11", "off", { device_class: "door", friendly_name: "Makena Alarm Mudroom Door" })), true);
  assert.equal(isDoorSensor(st("binary_sensor.maui_door_open_bar", "on", { device_class: "door", friendly_name: "Maui Door Open Bar" })), false);
  assert.equal(isDoorSensor(st("binary_sensor.floor_1_mudroom_mud_room_door_hub", "off", { device_class: "door", friendly_name: "Mud room door hub" })), false);
  assert.equal(isDoorSensor(st("binary_sensor.makena_alarm_zone_10", "on", { device_class: "window", friendly_name: "Bar Window" })), false);
  assert.equal(doorSensorLabel("Makena Alarm Makena Alarm Front Door"), "Front Door");
  assert.equal(doorSensorLabel("USL Entry - Master Makai Contact"), "Master Makai");
  assert.equal(doorSensorLabel("USL Mauka Door Contact"), "Mauka Door");
  const now = Date.parse("2026-12-17T16:30:00Z");
  const m = new Map([
    ["s", st("binary_sensor.stair", "off", { device_class: "motion", friendly_name: "UP sense - stairs Motion" }, "2026-12-17T04:14:00Z")],
    ["d", st("binary_sensor.makena_alarm_zone_11", "off", { device_class: "door", friendly_name: "Makena Alarm Mudroom Door" }, "2026-12-17T04:14:00Z")],
    ["k", st("binary_sensor.makena_alarm_zone_17", "on", { device_class: "door", friendly_name: "Makena Alarm Kitchen Sliding Door" }, "2026-12-17T15:00:00Z")],
  ]);
  const lastOn = new Map([["binary_sensor.stair", now - 3 * 60_000], ["binary_sensor.makena_alarm_zone_11", now - 2 * 60_000]]);
  const r = recentActivity(m, lastOn);
  assert.deepEqual(r.map((x) => x.name), ["Mudroom Door", "Stairs", "Kitchen Sliding Door"]);
  assert.equal(activityText(r[0], now), "Opened 2 min ago");
  assert.equal(activityText(r[1], now), "3 min ago");
  assert.equal(activityText(r[2], now), "Open (opened 1 h ago)");
});
