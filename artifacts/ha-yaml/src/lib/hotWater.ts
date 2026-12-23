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
