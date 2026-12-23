import test from "node:test";
import assert from "node:assert/strict";
import { tempRange, solarSpans, elementSpans } from "./hotWater.ts";

test("tempRange pads and rounds", () => {
  assert.deepEqual(tempRange([[{ t: 0, v: 118 }, { t: 1, v: 139 }], [{ t: 0, v: 123 }]]), { lo: 110, hi: 150 });
  assert.deepEqual(tempRange([]), { lo: 60, hi: 140 });
});

test("solarSpans marks where solar is hotter than tank", () => {
  const tank = [{ t: 0, v: 123 }];
  const solar = [{ t: 0, v: 118 }, { t: 10, v: 131 }, { t: 20, v: 139 }, { t: 30, v: 124 }, { t: 40, v: 135 }];
  assert.deepEqual(solarSpans(tank, solar), [{ a: 10, b: 30 }, { a: 40, b: 40 }]);
});

test("elementSpans finds 4.4 kW runs in the energy meter", () => {
  const m = 60_000;
  // 0-10 min idle, 10-20 min at 4.4 kW (73 Wh/min), then idle
  const meter = [];
  let wh = 1000;
  for (let i = 0; i <= 30; i++) { meter.push({ t: i * m, v: wh }); if (i >= 10 && i < 20) wh += 73; }
  const s = elementSpans(meter);
  assert.equal(s.length, 1);
  assert.equal(s[0].a, 10 * m);
  assert.equal(s[0].b, 20 * m);
});
