// Water heater probes (ESPHome board "Water heater sensor", Dec 22 2026).
export const TANK = "sensor.water_heater_tank_temperature";
export const SOLAR = "sensor.solar_water_temperature";

type Pt = { t: number; v: number };

// Y range for the chart: data min/max padded and rounded to 10 °F.
export function tempRange(series: Pt[][]): { lo: number; hi: number } {
  const vs = series.flat().map((p) => p.v).filter(Number.isFinite);
  if (!vs.length) return { lo: 60, hi: 140 };
  const lo = Math.floor((Math.min(...vs) - 2) / 10) * 10;
  const hi = Math.ceil((Math.max(...vs) + 2) / 10) * 10;
  return { lo, hi: Math.max(hi, lo + 20) };
}

// Value of a step series at time t (last reading at or before t).
function at(series: Pt[], t: number): number | null {
  let v: number | null = null;
  for (const p of series) { if (p.t <= t) v = p.v; else break; }
  return v;
}

// Spans where the solar return is clearly hotter than the tank (solar adding heat).
export function solarSpans(tank: Pt[], solar: Pt[], margin = 3): Array<{ a: number; b: number }> {
  const out: Array<{ a: number; b: number }> = [];
  let open: number | null = null;
  for (let i = 0; i < solar.length; i++) {
    const p = solar[i];
    const tv = at(tank, p.t);
    const hot = tv != null && p.v > tv + margin;
    if (hot && open == null) open = p.t;
    if (!hot && open != null) { out.push({ a: open, b: p.t }); open = null; }
  }
  if (open != null) out.push({ a: open, b: solar[solar.length - 1].t });
  return out;
}

// Electric element (SPAN circuit "Main House Solar Water Heater"). Its power
// sensor isn't recorded, but the cumulative energy meter (Wh) is: a run shows
// as the meter climbing at ~4.4 kW.
export const ELEMENT_ENERGY = "sensor.span_panel_2_main_house_solar_water_heater_consumed_energy";
export const ELEMENT_POWER = "sensor.span_panel_2_main_house_solar_water_heater_power";

// Spans where the meter rises faster than minW watts. Gaps longer than 5 min
// between readings are not bridged.
export function elementSpans(meter: Pt[], minW = 1000): Array<{ a: number; b: number }> {
  const out: Array<{ a: number; b: number }> = [];
  for (let i = 1; i < meter.length; i++) {
    const p = meter[i - 1], q = meter[i];
    const dt = (q.t - p.t) / 3600_000;
    if (dt <= 0 || dt > 5 / 60) continue;
    if ((q.v - p.v) / dt < minW) continue;
    const last = out[out.length - 1];
    if (last && p.t - last.b <= 90_000) last.b = q.t; else out.push({ a: p.t, b: q.t });
  }
  return out;
}

// kWh the element used since `since` (ms), from the meter readings.
export function elementKwhSince(meter: Pt[], since: number): number {
  const pts = meter.filter((p) => p.t >= since);
  if (pts.length < 2) return 0;
  return Math.max(0, (pts[pts.length - 1].v - pts[0].v) / 1000);
}
