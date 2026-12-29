import { useState } from "react";
import { haCallService, type HAState } from "@/lib/ha";
import { clockLabel, encodeLook, LOOK_ACTIVE, LOOK_SLOTS, lookEntity, lookSlotFor, onTimeLabel, parseLook, slotSwatch, stepTime, YARD, YARD_COLOR_SWATCH, type LuxorGroup } from "@/lib/yardSchedule";

// Lights → Yard → Schedule (T2, Dec 28): every Luxor group on after sunset in
// one colour and brightness, off at a set time; pool, step and spa lights can
// come along. HA side: ha-config/maui_yard_schedule.yaml.

const opts = (s?: HAState) => ((s?.attributes.options as string[] | undefined) ?? []);
const short = (c: string) => (c === "Keep each light's colour" ? "Keep colours" : c);

export function YardSchedulePanel({ states }: { states: Map<string, HAState> }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [naming, setNaming] = useState<string | null>(null);
  const [editLooks, setEditLooks] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const en = states.get(YARD.enabled);
  if (!en) return null;
  const pool = states.get(YARD.pool);
  const offset = Number(states.get(YARD.offset)?.state ?? 15);
  const level = Number(states.get(YARD.brightness)?.state ?? 70);
  const off = String(states.get(YARD.offTime)?.state ?? "22:30:00");
  const color = String(states.get(YARD.color)?.state ?? "");
  const show = String(states.get(YARD.poolShow)?.state ?? "");
  const sunset = states.get("sun.sun")?.attributes.next_setting as string | undefined;
  const on = en.state === "on";
  const raws: Record<number, string | undefined> = Object.fromEntries(LOOK_SLOTS.map((n) => [n, states.get(lookEntity(n))?.state]));
  const looks = LOOK_SLOTS.map((n) => ({ slot: n, look: parseLook(raws[n]) })).filter((x) => x.look);
  const activeLook = String(states.get(LOOK_ACTIVE)?.state ?? "");
  const usingLook = looks.some((x) => String(x.slot) === activeLook);
  const setActive = (v: string) => haCallService("input_text", "set_value", { entity_id: LOOK_ACTIVE, value: v });
  const saveLook = async (name: string) => {
    const groups = (states.get("sensor.luxor_groups")?.attributes.GroupList as LuxorGroup[] | undefined) ?? [];
    if (!groups.length) { setMsg("Can't read the yard lights right now — try again in a minute."); return; }
    const slot = lookSlotFor(name, raws);
    if (slot == null) { setMsg("All 6 look slots are used — delete one first (Edit)."); return; }
    await run("save", () => haCallService("input_text", "set_value", { entity_id: lookEntity(slot), value: encodeLook(name, groups) }));
    setNaming(null);
    setMsg(`Saved "${name.trim()}" from the yard lights as they are now.`);
  };

  const run = async (key: string, fn: () => Promise<unknown>) => { setBusy(key); try { await fn(); } finally { setBusy(null); } };
  const setNum = (id: string, value: number) => run(id, () => haCallService("input_number", "set_value", { entity_id: id, value }));
  const pick = (id: string, option: string) => run(id + option, () => haCallService("input_select", "select_option", { entity_id: id, option }));
  const flip = (s: HAState | undefined) => s && run(s.entity_id, () => haCallService("input_boolean", s.state === "on" ? "turn_off" : "turn_on", { entity_id: s.entity_id }));
  const lvl = drag ?? level;

  return (
    <section className="v2-card v2-light-sec v2-yard" aria-label="Yard lights schedule">
      <div className="v2-sec-head">
        <span className="v2-h">Nightly schedule</span>
        <button type="button" className={`v2-mini${on ? " on" : ""}`} aria-pressed={on} disabled={busy === en.entity_id} onClick={() => flip(en)}>{on ? "On" : "Off"}</button>
      </div>

      <div className="v2-yard-rows">
        <div className="v2-yard-row">
          <span className="v2-yard-k">On</span>
          <button type="button" className="v2-mini" disabled={offset <= 0} onClick={() => setNum(YARD.offset, Math.max(0, offset - 5))} aria-label="Earlier">−</button>
          <span className="v2-yard-v">{offset ? `Sunset + ${offset} min` : "At sunset"}<small>{onTimeLabel(sunset, offset) && ` · ${onTimeLabel(sunset, offset)}`}</small></span>
          <button type="button" className="v2-mini" disabled={offset >= 90} onClick={() => setNum(YARD.offset, Math.min(90, offset + 5))} aria-label="Later">+</button>
        </div>
        <div className="v2-yard-row">
          <span className="v2-yard-k">Off</span>
          <button type="button" className="v2-mini" onClick={() => run(YARD.offTime, () => haCallService("input_datetime", "set_datetime", { entity_id: YARD.offTime, time: stepTime(off, -15) }))} aria-label="Earlier">−</button>
          <span className="v2-yard-v">{clockLabel(off)}</span>
          <button type="button" className="v2-mini" onClick={() => run(YARD.offTime, () => haCallService("input_datetime", "set_datetime", { entity_id: YARD.offTime, time: stepTime(off, 15) }))} aria-label="Later">+</button>
        </div>
        <div className="v2-yard-row">
          <span className="v2-yard-k">Brightness</span>
          <button type="button" className="v2-mini" disabled={level <= 10} onClick={() => setNum(YARD.brightness, Math.max(10, level - 5))} aria-label="Dimmer">−</button>
          <input type="range" min={10} max={100} step={5} value={lvl} aria-label="Brightness"
            onChange={(e) => setDrag(Number(e.target.value))}
            onPointerUp={() => { if (drag != null) { void setNum(YARD.brightness, drag); setDrag(null); } }}
            onBlur={() => { if (drag != null) { void setNum(YARD.brightness, drag); setDrag(null); } }} />
          <span className="v2-yard-pct">{lvl}%</span>
          <button type="button" className="v2-mini" disabled={level >= 100} onClick={() => setNum(YARD.brightness, Math.min(100, level + 5))} aria-label="Brighter">+</button>
        </div>
      </div>

      <div className="v2-cap">Colour — one for every yard light</div>
      <div className="v2-yard-chips" role="group" aria-label="Yard light colour">
        {opts(states.get(YARD.color)).map((c) => {
          const sel = !usingLook && c === color;
          return (
            <button key={c} type="button" className={`v2-yard-chip${sel ? " on" : ""}`} aria-pressed={sel} onClick={() => run(YARD.color + c, async () => { if (usingLook) await setActive(""); await haCallService("input_select", "select_option", { entity_id: YARD.color, option: c }); })}>
              <i style={{ background: YARD_COLOR_SWATCH[c] ?? "#ccc" }} />{short(c)}
            </button>
          );
        })}
      </div>

      <div className="v2-cap v2-yard-poolhead">
        Or a saved look — each light its own colour and brightness
        {looks.length > 0 && <button type="button" className={`v2-mini${editLooks ? " on" : ""}`} onClick={() => setEditLooks(!editLooks)}>{editLooks ? "Done" : "Edit"}</button>}
      </div>
      <div className="v2-yard-chips" role="group" aria-label="Saved looks">
        {looks.map(({ slot, look }) => {
          const sel = String(slot) === activeLook;
          return editLooks ? (
            <button key={slot} type="button" className="v2-yard-chip v2-yard-del" onClick={() => run("del" + slot, async () => { await haCallService("input_text", "set_value", { entity_id: lookEntity(slot), value: "" }); if (sel) await setActive(""); })}>✕ {look!.name}</button>
          ) : (
            <button key={slot} type="button" className={`v2-yard-chip${sel ? " on" : ""}`} aria-pressed={sel} onClick={() => run("look" + slot, () => setActive(sel ? "" : String(slot)))}>
              <span className="v2-yard-dots">{[...new Set(look!.groups.filter((g) => g.level > 0).map((g) => g.color))].slice(0, 4).map((c) => <i key={c} style={{ background: slotSwatch(c) }} />)}</span>
              {look!.name}
            </button>
          );
        })}
        {naming == null ? (
          <button type="button" className="v2-yard-chip" onClick={() => { setMsg(null); setNaming(""); }}>＋ Save lights as they are now</button>
        ) : (
          <form className="v2-yard-name" onSubmit={(e) => { e.preventDefault(); if (naming.trim()) void saveLook(naming); }}>
            <input autoFocus value={naming} maxLength={24} placeholder="Name, e.g. Christmas" onChange={(e) => setNaming(e.target.value)} aria-label="Look name" />
            <button type="submit" className="v2-mini on" disabled={!naming.trim() || busy === "save"}>Save</button>
            <button type="button" className="v2-mini" onClick={() => setNaming(null)}>Cancel</button>
          </form>
        )}
      </div>
      <div className="v2-small">Set each light's colour and brightness below (Front, Palms, …), then save them as a look. {usingLook ? "The schedule uses the look's own brightness; the slider above sets the pool lights." : ""}</div>
      {msg && <div className="v2-small"><b>{msg}</b></div>}

      {pool && (
        <>
          <div className="v2-cap v2-yard-poolhead">
            Pool, step &amp; spa lights
            <button type="button" className={`v2-mini${pool.state === "on" ? " on" : ""}`} aria-pressed={pool.state === "on"} onClick={() => flip(pool)}>{pool.state === "on" ? "Included" : "Not included"}</button>
          </div>
          {pool.state === "on" && (
            <div className="v2-yard-chips" role="group" aria-label="Pool light show">
              {opts(states.get(YARD.poolShow)).map((c) => (
                <button key={c} type="button" className={`v2-yard-chip${c === show ? " on" : ""}`} aria-pressed={c === show} onClick={() => pick(YARD.poolShow, c)}>{c === "Usa" ? "USA" : c}</button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="v2-yard-now">
        <button type="button" className="v2-btn v2-primary" disabled={busy === "on"} onClick={() => run("on", () => haCallService("script", "turn_on", { entity_id: YARD.on }))}>{busy === "on" ? "Turning on…" : "All on now"}</button>
        <button type="button" className="v2-btn" disabled={busy === "off"} onClick={() => run("off", () => haCallService("script", "turn_on", { entity_id: YARD.off }))}>{busy === "off" ? "Turning off…" : "All off now"}</button>
        <span className="v2-small">Takes about a minute — the lights go on one group at a time.</span>
      </div>
    </section>
  );
}
