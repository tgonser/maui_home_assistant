import { useMemo } from "react";
import type { HAState } from "@/lib/ha";
import { useEntityHistory } from "@/components/Wall";
import { ELEMENT_ENERGY, ELEMENT_POWER, SOLAR, TANK, elementKwhSince, elementSpans, solarSpans, tempRange } from "@/lib/hotWater";

const MAUI_TZ = "Pacific/Honolulu";

// Energy → Hot water: tank and solar-return probes, last 24 h.
export function HotWaterPanel({ states }: { states: Map<string, HAState> }) {
  const tank = useEntityHistory(TANK);
  const solar = useEntityHistory(SOLAR);
  const meter = useEntityHistory(ELEMENT_ENERGY);
  const num = (id: string) => { const n = Number(states.get(id)?.state); return Number.isFinite(n) ? n : null; };
  const tNow = num(TANK), sNow = num(SOLAR);
  const heating = tNow != null && sNow != null && sNow > tNow + 3;
  const elemW = num(ELEMENT_POWER);
  const elemOn = elemW != null && elemW > 1000;
  const midnight = new Date(new Date().toLocaleDateString("en-CA", { timeZone: MAUI_TZ }) + "T00:00:00-10:00").getTime();
  const elemToday = useMemo(() => elementKwhSince(meter, midnight), [meter, midnight]);
  return (
    <section className="v2-card v2-chart-card" aria-label="Hot water">
      <div className="v2-sec-head">
        <span className="v2-h">Hot water</span>
        <span className="v2-legend">
          <span><i style={{ background: "#B4442C" }} />Tank {tNow != null ? `${Math.round(tNow)}°` : "—"}</span>
          <span><i style={{ background: "#D9A400" }} />Solar return {sNow != null ? `${Math.round(sNow)}°` : "—"}</span>
          <span><i style={{ background: "#F6D98A" }} />Solar adding heat</span>
          <span><i style={{ background: "#B4442C", opacity: 0.35 }} />Electric element on</span>
          <span>°F · 24 h</span>
        </span>
      </div>
      <div className="v2-small">
        {sNow == null || tNow == null ? "Probe offline" : heating ? "Solar is heating the tank now" : "Solar pump idle (return not hotter than tank)"}
        {" · "}{elemOn ? "Electric element heating now" : "Electric element off"}
        {" · "}element used {elemToday.toFixed(1)} kWh today
      </div>
      <TempChart tank={tank} solar={solar} meter={meter} />
    </section>
  );
}

function TempChart({ tank, solar, meter }: { tank: { t: number; v: number }[]; solar: { t: number; v: number }[]; meter: { t: number; v: number }[] }) {
  const W = 640, H = 250, L = 34, B = 24, T = 8;
  const end = Date.now(), start = end - 24 * 3600_000;
  const { lo, hi } = useMemo(() => tempRange([tank, solar]), [tank, solar]);
  const spans = useMemo(() => solarSpans(tank, solar), [tank, solar]);
  const elem = useMemo(() => elementSpans(meter), [meter]);
  if (!tank.length && !solar.length) return <div className="v2-muted v2-center" style={{ height: H }}>Loading history…</div>;
  const X = (t: number) => L + ((W - L - 6) * (Math.max(start, t) - start)) / (end - start);
  const Y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  // Step lines, carried to "now".
  const line = (pts: { t: number; v: number }[]) => {
    const out: string[] = [];
    pts.forEach((p, i) => { if (i) out.push(`${X(p.t).toFixed(1)},${Y(pts[i - 1].v).toFixed(1)}`); out.push(`${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`); });
    if (pts.length) out.push(`${X(end).toFixed(1)},${Y(pts[pts.length - 1].v).toFixed(1)}`);
    return out.join(" ");
  };
  const step = hi - lo > 60 ? 20 : 10;
  const ticks: number[] = [];
  for (let k = lo; k <= hi; k += step) ticks.push(k);
  const hours: Array<[number, string]> = [];
  for (let t = Math.ceil(start / 3600_000) * 3600_000; t <= end; t += 3600_000) {
    const h = Number(new Date(t).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: MAUI_TZ })) % 24;
    if (h % 6 === 0) hours.push([t, h === 0 ? "12 AM" : h === 12 ? "Noon" : h < 12 ? `${h} AM` : `${h - 12} PM`]);
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="v2-chart" role="img" aria-label="Water heater tank and solar return temperatures over the last 24 hours">
      {elem.map((s) => <rect key={"e" + s.a} x={X(s.a)} y={T} width={Math.max(2, X(s.b) - X(s.a))} height={H - T - B} fill="#B4442C" opacity="0.18" />)}
      {spans.map((s) => <rect key={s.a} x={X(s.a)} y={T} width={Math.max(1.5, X(s.b) - X(s.a))} height={H - T - B} fill="#F6D98A" opacity="0.55" />)}
      {ticks.map((k) => (
        <g key={k}><line x1={L} x2={W - 6} y1={Y(k)} y2={Y(k)} stroke="#EFE8DC" /><text x={L - 6} y={Y(k) + 4} textAnchor="end" fontSize="11" fill="#56646A">{k}</text></g>
      ))}
      {hours.map(([t, lab]) => (
        <g key={t}><line x1={X(t)} x2={X(t)} y1={T} y2={H - B} stroke={lab === "12 AM" ? "#D8CFBF" : "#F3EEE4"} /><text x={X(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="#56646A">{lab}</text></g>
      ))}
      
      {solar.length > 0 && <polyline points={line(solar)} fill="none" stroke="#D9A400" strokeWidth="2" />}
      {tank.length > 0 && <polyline points={line(tank)} fill="none" stroke="#B4442C" strokeWidth="2.2" />}
    </svg>
  );
}
