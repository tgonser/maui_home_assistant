import test from "node:test";
import assert from "node:assert/strict";
import { tempRange, solarSpans } from "./hotWater.ts";

test("tempRange pads and rounds", () => {
  assert.deepEqual(tempRange([[{ t: 0, v: 118 }, { t: 1, v: 139 }], [{ t: 0, v: 123 }]]), { lo: 110, hi: 150 });
  assert.deepEqual(tempRange([]), { lo: 60, hi: 140 });
});

test("solarSpans marks where solar is hotter than tank", () => {
  const tank = [{ t: 0, v: 123 }];
  const solar = [{ t: 0, v: 118 }, { t: 10, v: 131 }, { t: 20, v: 139 }, { t: 30, v: 124 }, { t: 40, v: 135 }];
  assert.deepEqual(solarSpans(tank, solar), [{ a: 10, b: 30 }, { a: 40, b: 40 }]);
});
