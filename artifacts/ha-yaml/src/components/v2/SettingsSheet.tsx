import { useMemo } from "react";
import { haCallService } from "@/lib/ha";
import { NIGHT_PATH_END, NIGHT_PATH_START, NIGHT_PATH_SWITCH, timeInputValue } from "@/lib/nightPath";
import type { HAState } from "@/lib/ha";
import { SettingsPanelBody } from "@/components/SuperViewSettings";
import { StormPrepTile } from "@/components/StormPrepTile";
import { setWallUi } from "./WallV2";

// Owner settings on the new wall: storm-prep approval and settings, the
// cooling-target table, and diagnostics — the same tested classic panels,
// opened in a sheet so nothing needs the classic view.
export function SettingsSheet({ states, onClose }: { states: Map<string, HAState>; onClose: () => void }) {
  const list = useMemo(() => [...states.values()], [states]);
  return (
    <div className="v2-modal" role="dialog" aria-modal="true" aria-label="Settings" onClick={onClose}>
      <div className="wall-root v2-light-panels v2-settings-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="v2-settings-head">
          <span>Settings</span>
          <div className="v2-settings-actions">
            <button type="button" className="v2-btn" onClick={() => setWallUi("classic")}>Classic view</button>
            <button type="button" className="v2-btn v2-primary" onClick={onClose}>Done</button>
          </div>
        </div>
        <div className="v2-settings-body">
          <NightPathSettings states={states} />
          <StormPrepTile states={list} />
          <SettingsPanelBody states={list} includeTilePickers={false} />
        </div>
      </div>
    </div>
  );
}

const call = (domain: string, service: string, data: Record<string, unknown>) => haCallService(domain, service, data);
const SUITE_NAMES: Record<string, string> = { beach: "Beach", molokini: "Molokini", mauka: "Mauka", master: "Master" };

// Night path lights: shared hours plus each suite's switch (guests see only
// their own suite's switch, on its room panel).
function NightPathSettings({ states }: { states: Map<string, HAState> }) {
  const setTime = (entity_id: string, v: string) => { if (/^\d{2}:\d{2}$/.test(v)) void call("input_datetime", "set_datetime", { entity_id, time: `${v}:00` }); };
  return (
    <section className="v2-card v2-nightpath-settings" aria-label="Night path lights">
      <div className="v2-h">Night path lights</div>
      <p className="v2-muted v2-small">Low hall and bath lights come on with motion between these times, in the suites switched on.</p>
      <div className="v2-inline-wrap">
        <label className="v2-field">Starts
          <input type="time" defaultValue={timeInputValue(states.get(NIGHT_PATH_START)?.state)} onBlur={(e) => setTime(NIGHT_PATH_START, e.target.value)} />
        </label>
        <label className="v2-field">Ends
          <input type="time" defaultValue={timeInputValue(states.get(NIGHT_PATH_END)?.state)} onBlur={(e) => setTime(NIGHT_PATH_END, e.target.value)} />
        </label>
      </div>
      <div className="v2-inline-wrap">
        {Object.entries(NIGHT_PATH_SWITCH).map(([room, id]) => {
          const on = states.get(id)?.state === "on";
          return (
            <div key={id} className="v2-lrow">
              <button type="button" className="v2-switch" role="switch" aria-checked={on} aria-label={`${SUITE_NAMES[room]} night path`} onClick={() => call("input_boolean", on ? "turn_off" : "turn_on", { entity_id: id })}><i /></button>
              <span className="v2-lrow-name">{SUITE_NAMES[room]}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
