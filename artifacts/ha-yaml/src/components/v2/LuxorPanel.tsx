import { useState } from "react";
import { haCallService, type HAState } from "@/lib/ha";
import { YardSchedulePanel } from "./YardSchedulePanel";
import { GROUP_COLOR_SCRIPT, SLOT_NAMES, slotSwatch, type LuxorGroup } from "@/lib/yardSchedule";

// Yard lights (FX Luminaire Luxor): the controller's themes, then every Luxor
// group by area with on/off and brightness. Owners only (Lights screen).
// HA side: ha-config/maui_luxor.yaml (light.luxor_*, switch.luxor_theme_*).

const AREAS: Array<[string, RegExp]> = [
  ["Front", /^(s front|front )/i],
  ["Palms", /^palm/i],
  ["Pool & tub", /(tub|steps group)/i],
  ["North side", /^n side/i],
  ["Yard & walls", /./],
];

const label = (s: HAState) => String(s.attributes.friendly_name ?? s.entity_id).replace(/^Luxor (theme )?/i, "");
const pct = (s: HAState) => (s.state === "on" ? Math.round((Number(s.attributes.brightness ?? 255) * 100) / 255) : 0);

export function LuxorPanel({ states }: { states: Map<string, HAState> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState<Record<string, number>>({});
  const [palette, setPalette] = useState<string | null>(null);
  const groupList = (states.get("sensor.luxor_groups")?.attributes.GroupList as LuxorGroup[] | undefined) ?? [];
  const groupOf = (s: HAState) => groupList.find((g) => (g.Name ?? "").toLowerCase() === label(s).toLowerCase());
  const lights = [...states.values()].filter((s) => s.entity_id.startsWith("light.luxor_"));
  const themes = [...states.values()].filter((s) => s.entity_id.startsWith("switch.luxor_theme_"));
  if (!lights.length && !themes.length) return <div className="v2-card v2-muted">Yard lights (Luxor) aren't connected.</div>;

  const run = async (key: string, fn: () => Promise<unknown>) => { setBusy(key); try { await fn(); } finally { setBusy(null); } };
  const toggle = (s: HAState) => run(s.entity_id, () => haCallService("light", s.state === "on" ? "turn_off" : "turn_on", { entity_id: s.entity_id }));
  const commit = (s: HAState) => {
    const v = drag[s.entity_id];
    if (v == null) return;
    setDrag((d) => { const n = { ...d }; delete n[s.entity_id]; return n; });
    run(s.entity_id, () => (v === 0 ? haCallService("light", "turn_off", { entity_id: s.entity_id }) : haCallService("light", "turn_on", { entity_id: s.entity_id, brightness_pct: v })));
  };
  const onIds = lights.filter((s) => s.state === "on").map((s) => s.entity_id);

  const byArea = new Map<string, HAState[]>();
  for (const s of lights.sort((a, b) => label(a).localeCompare(label(b), undefined, { numeric: true }))) {
    const area = AREAS.find(([, re]) => re.test(label(s)))![0];
    byArea.set(area, [...(byArea.get(area) ?? []), s]);
  }

  return (
    <div className="v2-light-sections">
      <YardSchedulePanel states={states} />
      {themes.length > 0 && (
        <section className="v2-card v2-light-sec" aria-label="Luxor themes">
          <div className="v2-sec-head">
            <span className="v2-h">Themes</span>
            <button type="button" className="v2-mini" disabled={!onIds.length || busy === "all"} onClick={() => run("all", () => haCallService("light", "turn_off", { entity_id: onIds }))}>All yard lights off</button>
          </div>
          <div className="v2-light-grid">
            {themes.map((t) => (
              <button key={t.entity_id} type="button" className={`v2-ltile${t.state === "on" ? " all" : ""}`} aria-pressed={t.state === "on"} disabled={t.state === "unavailable" || busy === t.entity_id}
                onClick={() => run(t.entity_id, () => haCallService("switch", t.state === "on" ? "turn_off" : "turn_on", { entity_id: t.entity_id }))}>
                <span className="v2-ltile-name">{label(t)}</span>
                <span className="v2-ltile-state">{busy === t.entity_id ? "…" : t.state === "on" ? "On" : "Off"}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {AREAS.map(([area]) => byArea.get(area)).map((list, i) => list && (
        <section key={AREAS[i][0]} className="v2-card v2-light-sec" aria-label={AREAS[i][0]}>
          <div className="v2-sec-head"><span className="v2-h">{AREAS[i][0]}</span></div>
          <div className="v2-lux-list">
            {list.map((s) => {
              const v = drag[s.entity_id] ?? pct(s);
              return (
                <div key={s.entity_id} className="v2-lux-row">
                  <button type="button" className={`v2-ltile${s.state === "on" ? " all" : ""}`} aria-pressed={s.state === "on"} disabled={s.state === "unavailable" || busy === s.entity_id} onClick={() => toggle(s)}>
                    <span className="v2-ltile-name">{label(s)}</span>
                    <span className="v2-ltile-state">{busy === s.entity_id ? "…" : s.state === "on" ? `${pct(s)}%` : "Off"}</span>
                  </button>
                  <input type="range" min={0} max={100} step={5} value={v} disabled={s.state === "unavailable"} aria-label={`${label(s)} brightness`}
                    onChange={(e) => setDrag((d) => ({ ...d, [s.entity_id]: Number(e.target.value) }))}
                    onPointerUp={() => commit(s)} onKeyUp={() => commit(s)} onBlur={() => commit(s)} />
                  {groupOf(s) && (
                    <button type="button" className="v2-lux-swatch" aria-label={`${label(s)} colour: ${SLOT_NAMES[groupOf(s)!.Colr] ?? ""}`} aria-expanded={palette === s.entity_id}
                      style={{ background: slotSwatch(groupOf(s)!.Colr) }} onClick={() => setPalette(palette === s.entity_id ? null : s.entity_id)} />
                  )}
                  {palette === s.entity_id && groupOf(s) && (
                    <div className="v2-lux-palette" role="group" aria-label={`${label(s)} colour`}>
                      {SLOT_NAMES.map((n, slot) => slot > 0 && (
                        <button key={slot} type="button" title={n} aria-label={n} aria-pressed={groupOf(s)!.Colr === slot} className={groupOf(s)!.Colr === slot ? "on" : ""}
                          style={{ background: slotSwatch(slot) }} disabled={busy === s.entity_id + "c"}
                          onClick={() => run(s.entity_id + "c", () => haCallService("script", "turn_on", { entity_id: GROUP_COLOR_SCRIPT, variables: { group: groupOf(s)!.Grp, color: slot } }))} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
