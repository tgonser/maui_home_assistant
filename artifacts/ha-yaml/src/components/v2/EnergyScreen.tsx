import { useEffect, useMemo, useState } from "react";
import { haWsBatch, type HAState } from "@/lib/ha";
import { BALANCE_BOUGHT, BALANCE_MOVED, SOC5_S1, SOC5_S2, balanceDays, type BalanceDay } from "@/lib/balanceLog";
import { buildNetGridSeries } from "@/lib/netGrid";
import { useSolarPeriods } from "@/lib/useSolarPeriods";
import { useEntityHistory, useGridCostStatistics } from "@/components/Wall";
import { HotWaterPanel } from "./HotWaterPanel";
import { energyNow } from "@/lib/houseMap";
import { EnergyStrip } from "./WallV2";

// Energy: the live strip, the last 24 hours of solar vs house use, both
// Powerwall systems with the balancer, and the money (same calculations as
// the classic Energy page).

const S1 = "sensor.gonser_4680_system_1_";
const S2 = "sensor.4680_system_2_";
const MAUI_TZ = "Pacific/Honolulu";

function useSummed(a: string, b: string) {
  const pa = useEntityHistory(a);
  const pb = useEntityHistory(b);
  return useMemo(() => {
    const end = Date.now();
    // buildNetGridSeries carries each system's last value forward on a
    // 5-minute grid and returns -(a+b); flip it back to a plain sum.
    return buildNetGridSeries(pa, pb, end - 24 * 3600_000, end).map((p) => ({ t: p.t, v: -p.net }));
  }, [pa, pb]);
}

export function EnergyScreen({ states, owner = true }: { states: Map<string, HAState>; owner?: boolean }) {
  const list = useMemo(() => [...states.values()], [states]);
  const solarRows = useSolarPeriods(list);
  const grid = useGridCostStatistics();
  const solar = useSummed(`${S1}solar_power`, `${S2}solar_power`);
  const house = useSummed(`${S1}load_power`, `${S2}load_power`);
  const g1 = useEntityHistory(`${S1}grid_power`);
  const g2 = useEntityHistory(`${S2}grid_power`);
  const net = useMemo(() => { const end = Date.now(); return buildNetGridSeries(g1, g2, end - 24 * 3600_000, end); }, [g1, g2]);
  const [view, setView] = useState<"grid" | "solar">("grid");
  const [logOpen, setLogOpen] = useState(false);
  // Owners get two sub-tabs: the live power view and the guest-room AC table.
  const [page, setPage] = useState<"power" | "totals" | "water" | "rooms">("power");
  const e = energyNow(states);
  const num = (id: string) => { const n = Number(states.get(id)?.state); return Number.isFinite(n) ? n : null; };
  const exported = (num(`${S1}grid_exported`) ?? 0) + (num(`${S2}grid_exported`) ?? 0);
  const imported = (num(`${S1}grid_imported`) ?? 0) + (num(`${S2}grid_imported`) ?? 0);
  const s = grid.summary;
  // todayBalance: positive = credit. currentMonthCost: positive = owed.
  const credit = (n: number | undefined) => (n == null ? "—" : `${n >= 0 ? "+" : "−"}$${Math.abs(n).toFixed(2)}`);
  const balanceOn = states.get("input_boolean.maui_balance_enabled")?.state === "on";
  const balanceStatus = states.get("sensor.maui_balance_status")?.state;
  const moved = num("sensor.maui_balance_moved_today");

  return (
    <div className="v2-energy">
      <div className="v2-tabs-row">
        <div className="v2-seg v2-seg-sm" role="tablist" aria-label="Energy view">
          {(owner ? (["power", "totals", "water", "rooms"] as const) : (["power", "totals"] as const)).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={page === t} className={page === t ? "on" : ""} onClick={() => setPage(t)}>
              {t === "power" ? "Power" : t === "totals" ? "Totals" : t === "water" ? "Hot water" : "Guest room AC"}
            </button>
          ))}
        </div>
      </div>
      {owner && page === "water" ? (
        <div className="v2-energy-rooms"><HotWaterPanel states={states} /></div>
      ) : owner && page === "rooms" ? (
        <div className="v2-energy-rooms"><RoomAcCard states={states} /></div>
      ) : page === "totals" ? (
      <div className="v2-energy-tiles">
        <Tile label="Solar made today" big={solarRows.today.value.replace(" kWh", "")} unit={solarRows.today.value.includes("kWh") ? "kWh" : ""} sub={solarRows.today.warning ? solarRows.today.detail : "Main Envoy, hourly"} color="#B07800" />
        <Tile label="Sold to the grid" big={exported.toFixed(1)} unit="kWh" sub={`bought ${imported.toFixed(1)} kWh today`} color="#2E6B3A" />
        <Tile label="Today vs. grid" big={credit(s?.todayBalance)} unit="" sub={s && !s.isTodayComplete ? "still adding up" : s && s.todayBalance < 0 ? "cost after selling back" : "credit after buying back"} color={s && s.todayBalance < 0 ? "#7A2E14" : "#2E6B3A"} />
        <Tile label="This month" big={s ? credit(-s.currentMonthCost) : "—"} unit="" sub={grid.loading ? "loading…" : grid.error ? "unavailable" : s && s.currentMonthCost > 0 ? "owed on the bill so far" : "credit on the bill so far"} color={s && s.currentMonthCost > 0 ? "#7A2E14" : "#2E6B3A"} />
        <Tile label="Solar last 7 days" big={solarRows.sevenDay.value.replace(" kWh", "")} unit={solarRows.sevenDay.value.includes("kWh") ? "kWh" : ""} sub="today + previous 6" color="#B07800" />
      </div>
      ) : (<>
      <EnergyStrip states={states} />
      <div className="v2-energy-mid">
        <section className="v2-card v2-chart-card" aria-label="Last 24 hours">
          <div className="v2-sec-head">
            <div className="v2-seg v2-seg-sm" role="radiogroup" aria-label="Chart">
              <button type="button" role="radio" aria-checked={view === "grid"} className={view === "grid" ? "on" : ""} onClick={() => setView("grid")}>Selling / buying</button>
              <button type="button" role="radio" aria-checked={view === "solar"} className={view === "solar" ? "on" : ""} onClick={() => setView("solar")}>Solar / house</button>
            </div>
            {view === "grid"
              ? <span className="v2-legend"><span><i className="lg-sell" />Selling (above)</span><span><i className="lg-buy" />Buying (below)</span><span>kW · 24 h</span></span>
              : <span className="v2-legend"><span><i className="lg-solar" />Solar</span><span><i className="lg-house" />House</span><span>kW · 24 h</span></span>}
          </div>
          {view === "grid" ? <NetChart net={net} /> : <DayChart solar={solar} house={house} />}
        </section>
        <section className="v2-card v2-pw" aria-label="Powerwalls">
          <div className="v2-h">Powerwalls</div>
          <SysCard name="System 1" sub="Mudroom panel · AC condensers" soc={e.soc1} kw={num(`${S1}battery_power`)} solarToday={num(`${S1}solar_generated`)} />
          <SysCard name="System 2" sub="Garage · pool · water heater" soc={e.soc2} kw={num(`${S2}battery_power`)} solarToday={num(`${S2}solar_generated`)} />
          <button type="button" className="v2-small v2-link-btn" onClick={() => setLogOpen(true)}>
            Battery balance {balanceOn ? "on" : "off"}{balanceStatus ? ` · ${balanceStatus}` : ""}{moved != null && moved > 0 ? ` · moved ${moved.toFixed(1)} kWh today` : ""} · <u>By day</u>
          </button>
        </section>
      </div>
      </>)}
      {logOpen && <BalanceLog onClose={() => setLogOpen(false)} />}
    </div>
  );
}

// The balancer, day by day: solar moved from the full system to the low one,
// grid power bought while boosting (should stay near 0), and each system's
// charge when the 5 PM peak starts.
function BalanceLog({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<BalanceDay[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    void haWsBatch([{ type: "history/history_during_period", start_time: new Date(Date.now() - 15 * 86_400_000).toISOString(), entity_ids: [BALANCE_MOVED, BALANCE_BOUGHT, SOC5_S1, SOC5_S2], minimal_response: true, no_attributes: true }]).then((r) => {
      const res = r.results[0];
      if (!res?.success) { setErr(r.error ?? res?.error?.message ?? "Could not load the history"); return; }
      setRows(balanceDays(res.result as Record<string, Array<{ s: string; lu?: number; lc?: number }>>, Date.now(), 14));
    });
  }, []);
  const kwh = (v: number | null) => (v == null ? "—" : v < 0.05 ? "0" : v.toFixed(1));
  const pct = (v: number | null) => (v == null ? "—" : `${Math.round(v)}%`);
  const label = (ymd: string) => new Date(ymd + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return (
    <div className="v2-modal" role="dialog" aria-modal="true" aria-label="Battery balancer by day" onClick={onClose}>
      <div className="v2-card v2-modal-card v2-balance-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="v2-sec-head"><span className="v2-h">Battery balancer by day</span><button type="button" className="v2-btn" onClick={onClose}>Close</button></div>
        {err ? <p className="v2-muted">{err}</p> : !rows ? <p className="v2-muted">Loading…</p> : (
          <table className="v2-balance-table">
            <thead><tr><th>Day</th><th>Moved</th><th>Bought</th><th>System 1 at 5 PM</th><th>System 2 at 5 PM</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.day}><td>{label(r.day)}</td><td>{kwh(r.moved)}</td><td className={r.bought != null && r.bought >= 1 ? "v2-warn" : ""}>{kwh(r.bought)}</td><td>{pct(r.soc1)}</td><td>{pct(r.soc2)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="v2-small">Moved: kWh of one system's spare solar put into the other system's batteries. Bought: kWh taken from the grid while boosting — should stay near 0. At 5 PM: battery charge when the peak price starts.</p>
      </div>
    </div>
  );
}

function SysCard({ name, sub, soc, kw, solarToday }: { name: string; sub: string; soc: number | null; kw: number | null; solarToday: number | null }) {
  const state = kw == null ? "—" : kw < -0.05 ? `Charging ${(-kw).toFixed(1)} kW` : kw > 0.05 ? `Supplying ${kw.toFixed(1)} kW` : "Idle";
  return (
    <div className="v2-sys">
      <div className="v2-sys-top">
        <div><div className="v2-sys-name">{name}</div><div className="v2-small">{sub}</div></div>
        <div className="v2-sys-pct">{soc != null ? `${Math.round(soc)}%` : "—"}</div>
      </div>
      <div className="v2-bar" role="img" aria-label={`${name} ${soc != null ? Math.round(soc) : "unknown"} percent`}><i style={{ width: `${soc ?? 0}%` }} /></div>
      <div className="v2-small">{state}{solarToday != null ? ` · ${solarToday.toFixed(1)} kWh solar today` : ""}</div>
    </div>
  );
}

function Tile({ label, big, unit, sub, color }: { label: string; big: string; unit: string; sub: string; color: string }) {
  return (
    <div className="v2-card v2-etile">
      <div className="v2-muted">{label}</div>
      <div><span className="v2-big" style={{ color }}>{big}</span> <span className="v2-muted">{unit}</span></div>
      <div className="v2-small v2-ellipsis">{sub}</div>
    </div>
  );
}

function DayChart({ solar, house }: { solar: { t: number; v: number }[]; house: { t: number; v: number }[] }) {
  const W = 640, H = 250, L = 34, B = 24, T = 8;
  const end = Date.now(), start = end - 24 * 3600_000;
  const max = Math.max(4, ...solar.map((p) => p.v), ...house.map((p) => p.v));
  const top = Math.ceil(max / 2) * 2;
  const X = (t: number) => L + ((W - L - 6) * (t - start)) / (end - start);
  const Y = (v: number) => T + (H - T - B) * (1 - Math.max(0, v) / top);
  const line = (pts: { t: number; v: number }[]) => pts.map((p) => `${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(" ");
  const area = solar.length ? `${X(solar[0].t)},${Y(0)} ${line(solar)} ${X(solar[solar.length - 1].t)},${Y(0)}` : "";
  const ticks: number[] = [];
  for (let k = 0; k <= top; k += top > 8 ? 4 : 2) ticks.push(k);
  const hours: Array<[number, string]> = [];
  for (let t = Math.ceil(start / 3600_000) * 3600_000; t <= end; t += 3600_000) {
    const h = Number(new Date(t).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: MAUI_TZ }));
    if (h % 6 === 0) hours.push([t, h === 0 ? "12 AM" : h === 12 ? "Noon" : h < 12 ? `${h} AM` : `${h - 12} PM`]);
  }
  if (!solar.length && !house.length) return <div className="v2-muted v2-center" style={{ height: H }}>Loading history…</div>;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="v2-chart" role="img" aria-label="Solar production and house use over the last 24 hours">
      {ticks.map((k) => (
        <g key={k}><line x1={L} x2={W - 6} y1={Y(k)} y2={Y(k)} stroke="#EFE8DC" /><text x={L - 6} y={Y(k) + 4} textAnchor="end" fontSize="11" fill="#56646A">{k}</text></g>
      ))}
      {hours.map(([t, lab]) => (
        <g key={t}><line x1={X(t)} x2={X(t)} y1={T} y2={Y(0)} stroke={lab === "12 AM" ? "#D8CFBF" : "#F3EEE4"} /><text x={X(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="#56646A">{lab}</text></g>
      ))}
      {area && <polygon points={area} fill="#F6D98A" opacity="0.75" />}
      {solar.length > 0 && <polyline points={line(solar)} fill="none" stroke="#D9A400" strokeWidth="2" />}
      {house.length > 0 && <polyline points={line(house)} fill="none" stroke="#1E2A2E" strokeWidth="1.6" />}
    </svg>
  );
}

// Net at the meter, last 24 h: above the line = selling to the grid (green),
// below = buying (red). Shaded bands: 9 AM–4 PM (selling earns nothing on
// Smart Export) and 5–9 PM (most expensive to buy).
function NetChart({ net }: { net: { t: number; net: number }[] }) {
  const W = 640, H = 250, L = 34, B = 24, T = 14;
  const end = Date.now(), start = end - 24 * 3600_000;
  if (!net.length) return <div className="v2-muted v2-center" style={{ height: H }}>Loading history…</div>;
  const hi = Math.max(1, ...net.map((p) => p.net)), lo = Math.min(-1, ...net.map((p) => p.net));
  const top = Math.ceil(hi), bot = Math.floor(lo);
  const X = (t: number) => L + ((W - L - 6) * (t - start)) / (end - start);
  const Y = (v: number) => T + (H - T - B) * ((top - v) / (top - bot));
  const pts = net.map((p) => `${X(p.t).toFixed(1)},${Y(p.net).toFixed(1)}`).join(" ");
  const x0 = X(net[0].t), x1 = X(net[net.length - 1].t), y0 = Y(0);
  const poly = `${x0},${y0} ${pts} ${x1},${y0}`;
  const hourMs = 3600_000;
  const hstHour = (t: number) => Number(new Date(t).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: MAUI_TZ })) % 24;
  // Bands: walk hour by hour and merge runs.
  const bands: Array<{ a: number; b: number; kind: "free" | "peak" }> = [];
  for (let t = Math.floor(start / hourMs) * hourMs; t < end; t += hourMs) {
    const h = hstHour(t);
    const kind = h >= 9 && h < 16 ? "free" : h >= 17 && h < 21 ? "peak" : null;
    if (!kind) continue;
    const last = bands[bands.length - 1];
    if (last && last.kind === kind && last.b === t) last.b = t + hourMs; else bands.push({ a: t, b: t + hourMs, kind });
  }
  const hours: Array<[number, string]> = [];
  for (let t = Math.ceil(start / hourMs) * hourMs; t <= end; t += hourMs) {
    const h = hstHour(t);
    if (h % 6 === 0) hours.push([t, h === 0 ? "12 AM" : h === 12 ? "Noon" : h < 12 ? `${h} AM` : `${h - 12} PM`]);
  }
  const ticks: number[] = [];
  const step = top - bot > 10 ? 4 : 2;
  for (let k = Math.ceil(bot / step) * step; k <= top; k += step) ticks.push(k);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="v2-chart" role="img" aria-label="Selling to and buying from the grid over the last 24 hours">
      <defs>
        <clipPath id="ncAbove"><rect x={0} y={0} width={W} height={y0} /></clipPath>
        <clipPath id="ncBelow"><rect x={0} y={y0} width={W} height={H - y0} /></clipPath>
      </defs>
      {bands.map((b) => {
        const a = Math.max(X(b.a), L), z = Math.min(X(b.b), W - 6);
        if (z <= a) return null;
        return (
          <g key={b.a}>
            <rect x={a} y={T} width={z - a} height={H - T - B} fill={b.kind === "free" ? "#EEF3F4" : "#FBEDE6"} />
            {z - a > 60 && <text x={(a + z) / 2} y={T - 3} textAnchor="middle" fontSize="10" fill="#7A8A90">{b.kind === "free" ? "selling unpaid" : "peak price"}</text>}
          </g>
        );
      })}
      {ticks.map((k) => (
        <g key={k}><line x1={L} x2={W - 6} y1={Y(k)} y2={Y(k)} stroke={k === 0 ? "#9AA6AA" : "#EFE8DC"} strokeDasharray={k === 0 ? "4 3" : undefined} /><text x={L - 6} y={Y(k) + 4} textAnchor="end" fontSize="11" fill="#56646A">{k > 0 ? `+${k}` : k}</text></g>
      ))}
      {hours.map(([t, lab]) => <text key={t} x={X(t)} y={H - 6} textAnchor="middle" fontSize="11" fill="#56646A">{lab}</text>)}
      <polygon points={poly} fill="#3FA66A" opacity="0.35" clipPath="url(#ncAbove)" />
      <polygon points={poly} fill="#D9534F" opacity="0.35" clipPath="url(#ncBelow)" />
      <polyline points={pts} fill="none" stroke="#3FA66A" strokeWidth="1.6" clipPath="url(#ncAbove)" />
      <polyline points={pts} fill="none" stroke="#C0392B" strokeWidth="1.6" clipPath="url(#ncBelow)" />
    </svg>
  );
}

// Guest room AC (owners only): hours each suite's AC was cooling, and an
// estimated cost = hours x the unit's measured kW x the grid rate.
// HA side: ha-config/maui_room_ac_energy.yaml.
export const ROOM_AC: Array<[string, string]> = [["beach", "Beach"], ["molokini", "Molokini"], ["mauka", "Mauka"], ["boardroom", "Boardroom"]];
const AC_PERIODS: Array<[string, string, string]> = [["today", "today", "Today"], ["yesterday", "yesterday", "Yesterday"], ["month", "this_month", "This month"]];

export function roomAcRows(states: Map<string, HAState>) {
  const num = (id: string) => { const n = Number(states.get(id)?.state); return Number.isFinite(n) ? n : null; };
  return ROOM_AC.map(([k, name]) => ({
    name,
    cooling: states.get(`binary_sensor.${k}_ac_cooling`)?.state === "on",
    cells: AC_PERIODS.map(([p, slug]) => ({ hours: num(`input_number.maui_ac_hours_${p}_${k}`), cost: num(`sensor.${k}_ac_cost_${slug}`) })),
  }));
}

function RoomAcCard({ states }: { states: Map<string, HAState> }) {
  const rows = roomAcRows(states);
  if (rows.every((r) => r.cells.every((c) => c.hours == null))) return <section className="v2-card v2-muted">Guest room AC tracking isn't reporting yet.</section>;
  const rate = Number(states.get("input_number.maui_ac_cost_per_kwh")?.state);
  const cell = (c: { hours: number | null; cost: number | null }) => (c.hours == null ? "—" : `${c.hours.toFixed(1)} h · $${(c.cost ?? 0).toFixed(2)}`);
  const total = (i: number) => rows.reduce((a, r) => a + (r.cells[i].cost ?? 0), 0);
  return (
    <section className="v2-card" aria-label="Guest room AC">
      <div className="v2-sec-head"><span className="v2-h">Guest room AC</span><span className="v2-small">hours cooling · estimated cost</span></div>
      <table className="v2-balance-table">
        <thead><tr><th>Room</th>{AC_PERIODS.map(([, , l]) => <th key={l}>{l}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}><td>{r.name}{r.cooling ? " · cooling now" : ""}</td>{r.cells.map((c, i) => <td key={i}>{cell(c)}</td>)}</tr>
          ))}
          <tr><td><b>All four</b></td>{AC_PERIODS.map((_, i) => <td key={i}><b>${total(i).toFixed(2)}</b></td>)}</tr>
        </tbody>
      </table>
      <p className="v2-small">Estimate: hours the thermostat was cooling × each unit's measured draw × {Number.isFinite(rate) ? `$${rate.toFixed(2)}` : "the grid rate"} per kWh. Much of this is covered by solar and batteries, so it's what the power would cost from the grid.</p>
    </section>
  );
}
