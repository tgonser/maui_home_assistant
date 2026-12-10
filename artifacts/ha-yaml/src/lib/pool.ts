// Pool & spa (Hayward OmniLogic, via the OmniLogic Local integration).
// Pure helpers so the Wall's Pool screen can be tested without Home Assistant.
// Entities are named back_yard_omnilogic_<body>_<thing>; we look them up by that
// suffix so a renamed prefix still works.

export type PoolState = { state: string; attributes: Record<string, unknown> };
export type PoolStates = Map<string, PoolState>;

const PFX = "back_yard_omnilogic_";

/** Entity id for `<domain>.back_yard_omnilogic_<suffix>`, or any `<domain>.*_<suffix>` if renamed. */
export function poolId(states: PoolStates, domain: string, suffix: string): string | null {
  const exact = `${domain}.${PFX}${suffix}`;
  if (states.has(exact)) return exact;
  for (const id of states.keys()) if (id.startsWith(domain + ".") && id.endsWith("_" + suffix)) return id;
  return null;
}

export type PumpDef = { key: string; name: string; sw: string; speed?: string; power?: string };
export const PUMPS: PumpDef[] = [
  { key: "filter", name: "Filter pump", sw: "pool_pool_filter", speed: "pool_pool_filter_speed", power: "pool_pool_filter_power" },
  { key: "edge", name: "Edge pump", sw: "pool_edge_pump", speed: "pool_edge_pump_speed" },
  { key: "spa", name: "Spa pump", sw: "spa_spa_pump", speed: "spa_spa_pump_speed", power: "spa_spa_pump_power" },
  { key: "jets", name: "Spa jets", sw: "spa_jets", speed: "spa_jets_speed" },
  { key: "blower", name: "Spa blower", sw: "spa_blower" },
];

export type FeatureDef = { name: string; domain: "light" | "switch" | "valve"; suffix: string };
export const FEATURES: FeatureDef[] = [
  { name: "Pool lights", domain: "light", suffix: "pool_pool_lights" },
  { name: "Step lights", domain: "light", suffix: "pool_step_lights" },
  { name: "Spa lights", domain: "light", suffix: "spa_spa_lights" },
  { name: "Fire bowl", domain: "switch", suffix: "pool_fire_bowl" },
  { name: "Waterfall", domain: "valve", suffix: "pool_waterfall" },
];

const num = (s: PoolState | undefined): number | null => {
  if (!s) return null;
  const n = Number(s.state);
  return s.state === "" || !Number.isFinite(n) ? null : n;
};

export type SpeedButton = { label: "Low" | "Medium" | "High"; id: string; pct: number | null; active: boolean };
export type PumpView = { key: string; name: string; id: string; on: boolean; available: boolean; speed: number | null; rpm: number | null; watts: number | null; label: string; speeds: SpeedButton[] };

export function pumpViews(states: PoolStates): PumpView[] {
  const out: PumpView[] = [];
  for (const p of PUMPS) {
    const id = poolId(states, "switch", p.sw);
    if (!id) continue;
    const st = states.get(id)!;
    const on = st.state === "on";
    const available = st.state === "on" || st.state === "off";
    const speedSt = p.speed ? states.get(poolId(states, "number", p.speed) ?? "") : undefined;
    const speed = on ? num(speedSt) : null;
    const rpmRaw = Number(speedSt?.attributes.omni_current_rpm);
    const rpm = on && Number.isFinite(rpmRaw) && rpmRaw > 0 ? rpmRaw : null;
    const watts = on && p.power ? num(states.get(poolId(states, "sensor", p.power) ?? "")) : null;
    const bits = [on ? "On" : available ? "Off" : "Not reporting"];
    if (rpm != null) bits.push(`${Math.round(rpm)} RPM`);
    else if (speed != null && speed > 0) bits.push(`${Math.round(speed)}%`);
    if (watts != null && watts > 0) bits.push(`${Math.round(watts)} W`);
    // Low / Medium / High presets (the same three as the Hayward app) are button entities.
    let speeds: SpeedButton[] = [];
    for (const [label, sfx] of [["Low", "low"], ["Medium", "medium"], ["High", "high"]] as const) {
      const bid = poolId(states, "button", `${p.sw}_${sfx}_speed`);
      if (!bid) continue;
      const pv = Number(states.get(bid)!.attributes.speed);
      const pct = Number.isFinite(pv) && pv > 0 ? pv : null;
      speeds.push({ label, id: bid, pct, active: on && pct != null && speed != null && Math.round(speed) === Math.round(pct) });
    }
    // A pump whose Low equals its Medium (e.g. edge pump minimum 50%) shows just Medium.
    speeds = speeds.filter((b, i) => !(b.pct != null && speeds.some((o, j) => j > i && o.pct === b.pct)));
    out.push({ key: p.key, name: p.name, id, on, available, speed, rpm, watts, label: bits.join(" · "), speeds });
  }
  return out;
}

/** Total measured pump power right now (only the pumps that report power). */
export function poolWatts(states: PoolStates): number {
  return pumpViews(states).reduce((s, p) => s + (p.watts ?? 0), 0);
}

export type Schedule = { id: string; what: string; from: string; to: string; days: string; enabled: boolean };

const DAY_NAMES: [string, string][] = [["mo", "Mon"], ["tu", "Tue"], ["we", "Wed"], ["th", "Thu"], ["fr", "Fri"], ["sa", "Sat"], ["su", "Sun"]];

function clock(h: number, m: number): string {
  if (h >= 24) return "sunset"; // OmniLogic stores sunset/sunrise-relative times as hour 26
  const ap = h < 12 ? "AM" : "PM";
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh}:${String(m).padStart(2, "0")} ${ap}`;
}

function sentence(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/**
 * Parse an OmniLogic schedule switch id, e.g.
 * switch.back_yard_omnilogic_pool_schedule_pool_filter_08_30_11_59_motuwethfrsasu
 * → { what: "Pool filter", from: "8:30 AM", to: "11:59 AM", days: "Daily" }.
 */
export function parseSchedule(id: string, enabled = true): Schedule | null {
  const m = /_schedule_(.+?)_(\d\d)_(\d\d)_(\d\d)_(\d\d)_([a-z]+)$/.exec(id);
  if (!m) return null;
  const [, raw, h1, m1, h2, m2, d] = m;
  const what = sentence(raw.replace(/_/g, " ").replace(/\bh2o\b/i, "H2O"));
  if (what.toLowerCase() === "none") return null;
  const picked = DAY_NAMES.filter(([k]) => d.includes(k)).map(([, n]) => n);
  const days = picked.length === 7 ? "Daily" : picked.join(", ");
  const to = Number(h2) === 0 && Number(m2) === 0 ? "midnight" : clock(Number(h2), Number(m2));
  return { id, what, from: clock(Number(h1), Number(m1)), to, days, enabled };
}

/** Schedules that are switched on, earliest first. */
export function activeSchedules(states: PoolStates): Schedule[] {
  const out: Schedule[] = [];
  for (const [id, st] of states) {
    if (!id.startsWith("switch.") || !id.includes("omnilogic") || !id.includes("_schedule_")) continue;
    if (st.state !== "on") continue;
    const s = parseSchedule(id, true);
    if (s) out.push(s);
  }
  const key = (s: Schedule) => /^(\d+):(\d+) (AM|PM)$/.exec(s.from);
  const mins = (s: Schedule) => { const k = key(s); return k ? ((Number(k[1]) % 12) + (k[3] === "PM" ? 12 : 0)) * 60 + Number(k[2]) : 9999; };
  return out.sort((a, b) => mins(a) - mins(b));
}

export const SALT_MIN = 2700; // Hayward cells want ~2700–3400 ppm
export const ORP_LOW = 650; // mV; well-chlorinated pools usually read 650–750+

export type CareView = {
  chlorinatorId: string | null;
  chlorinatorOn: boolean;
  generating: boolean;
  salt: number | null;
  saltLow: boolean;
  ph: number | null;
  phTarget: number | null;
  orp: number | null;
  orpLow: boolean;
  warnings: string[];
};

export function careView(states: PoolStates): CareView {
  const chlorinatorId = poolId(states, "switch", "pool_chlorinator");
  const chlorinatorOn = !!chlorinatorId && states.get(chlorinatorId)?.state === "on";
  const generating = states.get(poolId(states, "binary_sensor", "pool_chlorinator_generating") ?? "")?.state === "on";
  const salt = num(states.get(poolId(states, "sensor", "pool_chlorinator_average_salt_level") ?? ""));
  const phSt = states.get(poolId(states, "sensor", "pool_ph_ph") ?? "");
  const phRaw = num(phSt);
  const ph = phRaw != null && phRaw > 0 ? phRaw : null; // -1.x means "no reading"
  const t = Number(phSt?.attributes.omni_target_value);
  const phTarget = Number.isFinite(t) && t > 0 ? t : null;
  const orpRaw = num(states.get(poolId(states, "sensor", "pool_ph_orp") ?? ""));
  const orp = orpRaw != null && orpRaw > 0 ? orpRaw : null;
  const saltLow = salt != null && salt > 0 && salt < SALT_MIN;
  const orpLow = orp != null && orp < ORP_LOW;
  const warnings: string[] = [];
  if (chlorinatorId && !chlorinatorOn) warnings.push("Salt chlorinator is off — the pool isn't making chlorine.");
  if (saltLow) warnings.push(`Salt is low (${Math.round(salt!)} ppm; the cell wants ${SALT_MIN}+). Add salt.`);
  if (orpLow) warnings.push(`Chlorine reading (ORP ${Math.round(orp!)} mV) is low.`);
  if (ph != null && (ph < 7.0 || ph > 7.8)) warnings.push(`pH reads ${ph.toFixed(1)} — check with a test kit before adjusting.`);
  return { chlorinatorId, chlorinatorOn, generating, salt, saltLow, ph, phTarget, orp, orpLow, warnings };
}

export type HeaterView = { id: string; name: string; on: boolean; current: number | null; target: number | null; min: number; max: number };

export function heaterViews(states: PoolStates): HeaterView[] {
  const out: HeaterView[] = [];
  for (const [suffix, name] of [["pool_heater", "Pool heat"], ["spa_heater", "Spa heat"]] as const) {
    const id = poolId(states, "water_heater", suffix);
    if (!id) continue;
    const a = states.get(id)!.attributes;
    const n = (v: unknown) => (v == null || !Number.isFinite(Number(v)) ? null : Number(v));
    out.push({ id, name, on: states.get(id)!.state !== "off", current: n(a.current_temperature), target: n(a.temperature), min: n(a.min_temp) ?? 65, max: n(a.max_temp) ?? 104 });
  }
  return out;
}

export function waterTemp(states: PoolStates, body: "pool" | "spa"): number | null {
  return num(states.get(poolId(states, "sensor", `${body}_watersensor`) ?? ""));
}
