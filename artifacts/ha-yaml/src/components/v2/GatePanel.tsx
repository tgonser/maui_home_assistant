import { useState } from "react";
import { haCallService, type HAState } from "@/lib/ha";

// Rooms → Gate (owners only, T2 Dec 24 2026): car gate status from the
// Remootio, with Open / Close (tap twice) and Keep open.
export const GATE = "cover.car_gate_remootio_garage_door_channel_1";
const MAUI_TZ = "Pacific/Honolulu";

export function gateSummary(st: HAState | undefined): string {
  if (!st || st.state === "unavailable" || st.state === "unknown") return "Offline";
  const s = st.state === "open" ? (st.attributes.held_open ? "Held open" : "Open")
    : st.state === "closed" ? "Closed" : st.state === "opening" ? "Opening…" : st.state === "closing" ? "Closing…" : st.state;
  return s;
}

export function GatePanel({ states }: { states: Map<string, HAState> }) {
  const st = states.get(GATE);
  const by = states.get("sensor.car_gate_opened_by")?.state;
  const [confirm, setConfirm] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = st?.state === "open" || st?.state === "opening";
  const since = st ? new Date(st.last_changed).toLocaleString("en-US", { timeZone: MAUI_TZ, weekday: "short", hour: "numeric", minute: "2-digit" }) : "";
  const run = async (key: string, fn: () => Promise<unknown>) => {
    if (confirm !== key) { setConfirm(key); window.setTimeout(() => setConfirm((c) => (c === key ? null : c)), 5000); return; }
    setConfirm(null); setBusy(true); try { await fn(); } finally { setBusy(false); }
  };
  return (
    <section className="v2-card v2-room-panel" aria-label="Car gate">
      <div className="v2-room-head">
        <span className="v2-room-title">Gate</span>
        <span className="v2-muted">Car gate</span>
      </div>
      <div className="v2-block">
        <div className="v2-big" style={{ color: open ? "#B4442C" : "#2E6B3A" }}>{gateSummary(st)}</div>
        <div className="v2-small">since {since}{open && by && by !== "unknown" ? ` · opened by ${by}` : ""}</div>
      </div>
      <div className="v2-quick">
        <button type="button" className={confirm === "toggle" ? "v2-btn v2-primary v2-confirm" : "v2-btn v2-primary"} disabled={busy || !st || st.state === "unavailable"}
          onClick={() => run("toggle", () => haCallService("cover", open ? "close_cover" : "open_cover", { entity_id: GATE }))}>
          {confirm === "toggle" ? `Tap again to ${open ? "close" : "open"}` : open ? "Close gate" : "Open gate"}
        </button>
        <button type="button" className={confirm === "hold" ? "v2-btn v2-confirm" : "v2-btn"} disabled={busy || !st || st.state === "unavailable"}
          onClick={() => run("hold", () => haCallService("script", "car_gate_keep_open", { minutes: 30 }))}>
          {confirm === "hold" ? "Tap again: hold open 30 min" : "Keep open 30 min"}
        </button>
      </div>
    </section>
  );
}
