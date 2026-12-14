import { useEffect, useRef, useState } from "react";
import { haCallService, type HAState } from "@/lib/ha";
import { activeSchedules, careView, FEATURES, heaterViews, poolId, poolWatts, pumpViews, waterTemp, type HeaterView } from "@/lib/pool";

// Pool & spa (owner tablets): water temperatures, heaters, pumps, lights and
// features, water care (salt / pH / chlorine) and the controller's schedules.

export function PoolScreen({ states }: { states: Map<string, HAState> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const act = async (key: string, domain: string, service: string, data: Record<string, unknown>) => {
    setBusy(key);
    setErr(null);
    try {
      const r = await haCallService(domain, service, data);
      if (!r.ok) setErr(r.status === 403 ? "That control needs the owner PIN." : "The pool controller didn't accept that — try again in a moment.");
    } catch {
      setErr("Couldn't reach Home Assistant.");
    } finally { setBusy(null); }
  };
  const ps = states as unknown as Map<string, { state: string; attributes: Record<string, unknown> }>;
  const pumps = pumpViews(ps);
  if (!pumps.length) {
    return (
      <div className="v2-pool">
        <section className="v2-card v2-pool-sec"><span className="v2-h">Pool</span><span className="v2-muted">The pool controller isn't reporting to Home Assistant.</span></section>
      </div>
    );
  }
  const pool = waterTemp(ps, "pool"), spa = waterTemp(ps, "spa");
  const watts = poolWatts(ps);
  const care = careView(ps);
  const scheds = activeSchedules(ps);
  const spaOnId = poolId(ps, "switch", "system_spaon");
  const spaOn = spaOnId ? states.get(spaOnId)?.state === "on" : false;
  return (
    <div className="v2-pool">
      {err && <div className="v2-alert" role="alert">{err}</div>}
      <section className="v2-card v2-pool-sec v2-pool-top" aria-label="Water">
        <div className="v2-pool-temps">
          <div className="v2-stat"><span className="v2-small">Pool</span><span className="v2-pool-temp">{pool != null ? `${Math.round(pool)}°` : "—"}</span></div>
          <div className="v2-stat"><span className="v2-small">Spa</span><span className="v2-pool-temp">{spa != null ? `${Math.round(spa)}°` : "—"}</span>{spa == null && <span className="v2-small">reads when the spa pump runs</span>}</div>
          <div className="v2-stat"><span className="v2-small">Pumps now</span><span className="v2-stat-val">{watts > 0 ? `${Math.round(watts)} W` : "Off"}</span></div>
        </div>
        <div className="v2-pool-heat">
          {heaterViews(ps).map((hv) => <HeaterRow key={hv.id} hv={hv} busy={busy === hv.id} act={act} />)}
          {spaOnId && (
            <button type="button" className={`v2-mini${spaOn ? " v2-mini-on" : ""}`} disabled={busy === spaOnId} onClick={() => act(spaOnId, "switch", spaOn ? "turn_off" : "turn_on", { entity_id: spaOnId })}>
              {spaOn ? "Spa mode on · tap for off" : "Spa mode"}
            </button>
          )}
        </div>
      </section>

      <section className="v2-card v2-pool-sec" aria-label="Pumps">
        <div className="v2-sec-head"><span className="v2-h">Pumps</span></div>
        <div className="v2-pool-grid">
          {pumps.map((p) => (
            <div key={p.id} className="v2-pool-pump">
              <button type="button" className={`v2-ltile${p.on ? " all" : ""}`} disabled={!p.available || busy === p.id} onClick={() => act(p.id, "switch", p.on ? "turn_off" : "turn_on", { entity_id: p.id })}>
                <span className="v2-ltile-name">{p.name}</span>
                <span className="v2-ltile-state">{busy === p.id ? "…" : p.label}</span>
              </button>
              {p.speeds.length > 0 && (
                <div className="v2-seg v2-seg-sm v2-pool-speeds" role="group" aria-label={`${p.name} speed`}>
                  {p.speeds.map((b) => (
                    <button key={b.id} type="button" aria-pressed={b.active} className={b.active ? "on" : ""} disabled={busy === b.id} onClick={() => act(b.id, "button", "press", { entity_id: b.id })}>{b.label === "Medium" ? "Med" : b.label}</button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="v2-card v2-pool-sec" aria-label="Lights and features">
        <div className="v2-sec-head"><span className="v2-h">Lights &amp; features</span></div>
        <div className="v2-pool-grid">
          {FEATURES.map((f) => {
            const id = poolId(ps, f.domain, f.suffix);
            if (!id) return null;
            const st = states.get(id)!.state;
            const on = f.domain === "valve" ? st === "open" : st === "on";
            const svc = f.domain === "valve" ? (on ? "close_valve" : "open_valve") : on ? "turn_off" : "turn_on";
            return (
              <button key={id} type="button" className={`v2-ltile${on ? " all" : ""}`} disabled={st === "unavailable" || busy === id} onClick={() => act(id, f.domain, svc, { entity_id: id })}>
                <span className="v2-ltile-name">{f.name}</span>
                <span className="v2-ltile-state">{busy === id ? "…" : on ? "On" : "Off"}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="v2-card v2-pool-sec" aria-label="Water care">
        <div className="v2-sec-head">
          <span className="v2-h">Water care</span>
          {care.chlorinatorId && (
            <button type="button" className={`v2-mini${care.chlorinatorOn ? " v2-mini-teal" : ""}`} disabled={busy === care.chlorinatorId} onClick={() => act(care.chlorinatorId!, "switch", care.chlorinatorOn ? "turn_off" : "turn_on", { entity_id: care.chlorinatorId })}>
              {care.chlorinatorOn ? "Chlorinator on · tap for off" : "Turn chlorinator on"}
            </button>
          )}
        </div>
        <div className="v2-pool-temps">
          <div className="v2-stat"><span className="v2-small">Salt</span><span className={`v2-stat-val${care.saltLow ? " v2-pool-warn" : ""}`}>{care.salt != null ? `${Math.round(care.salt)} ppm` : "—"}</span></div>
          <div className="v2-stat"><span className="v2-small">pH{care.phTarget != null ? ` (target ${care.phTarget.toFixed(1)})` : ""}</span><span className="v2-stat-val">{care.ph != null ? care.ph.toFixed(1) : "—"}</span></div>
          <div className="v2-stat"><span className="v2-small">Chlorine (ORP)</span><span className={`v2-stat-val${care.orpLow ? " v2-pool-warn" : ""}`}>{care.orp != null ? `${Math.round(care.orp)} mV` : "—"}</span></div>
          <div className="v2-stat"><span className="v2-small">Making chlorine</span><span className="v2-stat-val">{care.generating ? "Yes" : "No"}</span></div>
        </div>
        {care.warnings.map((w) => <div key={w} className="v2-alert">{w}</div>)}
      </section>

      <section className="v2-card v2-pool-sec" aria-label="Schedules">
        <div className="v2-sec-head"><span className="v2-h">Schedules</span><span className="v2-small">set in the Hayward app</span></div>
        {scheds.length ? (
          <ul className="v2-pool-sched">
            {scheds.map((s) => <li key={s.id}><span>{s.what}</span><span className="v2-muted">{s.from} – {s.to}{s.days !== "Daily" ? ` · ${s.days}` : ""}</span></li>)}
          </ul>
        ) : <span className="v2-muted">No schedules switched on.</span>}
      </section>
    </div>
  );
}

function HeaterRow({ hv, busy, act }: { hv: HeaterView; busy: boolean; act: (key: string, domain: string, service: string, data: Record<string, unknown>) => void }) {
  // OmniLogic Local only re-reads the controller every ~10 s, so HA's target lags the tap.
  // Show the new target straight away, gather quick taps, send once, and drop the local
  // value when HA catches up (or after 30 s, so a refused change falls back to the truth).
  const [pending, setPending] = useState<number | null>(null);
  const sendTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { if (pending != null && hv.target != null && Math.round(hv.target) === pending) setPending(null); }, [hv.target, pending]);
  useEffect(() => () => { if (sendTimer.current) clearTimeout(sendTimer.current); if (clearTimer.current) clearTimeout(clearTimer.current); }, []);
  const shown = pending ?? (hv.target != null ? Math.round(hv.target) : null);
  const step = (d: number) => {
    if (shown == null) return;
    const t = Math.max(hv.min, Math.min(hv.max, shown + d));
    setPending(t);
    if (sendTimer.current) clearTimeout(sendTimer.current);
    sendTimer.current = setTimeout(() => act(hv.id, "water_heater", "set_temperature", { entity_id: hv.id, temperature: t }), 700);
    if (clearTimer.current) clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => setPending(null), 30_000);
  };
  return (
    <div className="v2-pool-heatrow">
      <button type="button" className={`v2-mini${hv.on ? " v2-mini-on" : ""}`} disabled={busy} onClick={() => act(hv.id, "water_heater", "set_operation_mode", { entity_id: hv.id, operation_mode: hv.on ? "off" : "on" })}>
        {hv.name}: {hv.on ? "On" : "Off"}
      </button>
      <div className="v2-setpoint v2-pool-set">
        <button type="button" className="v2-round" aria-label={`${hv.name} cooler`} disabled={shown == null || shown <= hv.min} onClick={() => step(-1)}>−</button>
        <div className="v2-set-val"><span>{shown != null ? `${shown}°` : "—"}</span><small>{pending != null ? "setting…" : "target"}</small></div>
        <button type="button" className="v2-round" aria-label={`${hv.name} warmer`} disabled={shown == null || shown >= hv.max} onClick={() => step(1)}>+</button>
      </div>
    </div>
  );
}
