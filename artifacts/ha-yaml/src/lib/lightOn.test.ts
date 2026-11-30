import { test } from "node:test";
import assert from "node:assert/strict";
import { splitDimmable } from "./lightOn.ts";

test("dimmable lights are split from on/off-only ones", () => {
  const st = (id: string, modes: string[] | undefined) => [id, { entity_id: id, state: "off", attributes: { supported_color_modes: modes }, last_changed: "" }] as const;
  const states = new Map([st("light.a", ["brightness"]), st("light.b", ["onoff"]), st("light.c", undefined)]) as never;
  assert.deepEqual(splitDimmable(states, ["light.a", "light.b", "light.c"]), [["light.a"], ["light.b", "light.c"]]);
});
