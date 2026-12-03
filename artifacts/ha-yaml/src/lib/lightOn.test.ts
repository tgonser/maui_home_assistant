import { test } from "node:test";
import assert from "node:assert/strict";
import { splitDimmable } from "./lightOn.ts";

test("dimmable lights are split from on/off-only ones", () => {
  const st = (id: string, modes: string[] | undefined) => [id, { entity_id: id, state: "off", attributes: { supported_color_modes: modes }, last_changed: "" }] as const;
  const states = new Map([st("light.a", ["brightness"]), st("light.b", ["onoff"]), st("light.c", undefined)]) as never;
  assert.deepEqual(splitDimmable(states, ["light.a", "light.b", "light.c"]), [["light.a"], ["light.b", "light.c"]]);
});

test("eFilm lights are never dimmed on", () => {
  const states = new Map([["light.floor_1_entry_floor_1_entry_front_dr_efilm", { entity_id: "light.floor_1_entry_floor_1_entry_front_dr_efilm", state: "off", attributes: { supported_color_modes: ["brightness"], friendly_name: "Floor 1 Entry Front Door eFilm" }, last_changed: "" }], ["light.a", { entity_id: "light.a", state: "off", attributes: { supported_color_modes: ["brightness"] }, last_changed: "" }]]) as never;
  assert.deepEqual(splitDimmable(states, ["light.floor_1_entry_floor_1_entry_front_dr_efilm", "light.a"]), [["light.a"], ["light.floor_1_entry_floor_1_entry_front_dr_efilm"]]);
});
