# Maui HA maintenance — November 2026

Working notes from the Nov 5, 2026 review. Nothing here has been applied to the live
Home Assistant yet; each section ends with a checklist to pick up later.

Data source: HA recorder long-term statistics (hourly, Oct 2 – Nov 5) and raw history
(1-min, last ~14 days) pulled read-only over the HA websocket. Scripts are in
`tools/energy-analysis/`.

---

## 1. Tesla battery imbalance (System 1 vs System 2)

### Symptom
System 2 (`sensor.4680_system_2_*`) repeatedly drains to its 10% reserve and then
imports from the grid, while System 1 (`sensor.gonser_4680_system_1_*`) holds 50–65%
overnight and exports surplus solar every afternoon. Each gateway only sees its own
circuits, so Tesla cannot move energy between the two systems.

### Findings
| | System 1 | System 2 |
|---|---|---|
| Battery | 3 × Powerwall 3 (~40.5 kWh) | 3 × Powerwall 3 (~40.5 kWh) |
| Battery discharge, 5 PM – 9 AM (avg) | ~12 kWh | ~10 kWh (+ ~5 kWh grid) |
| Solar 9 AM – 5 PM (avg) | ~45 kWh | ~35 kWh |
| Load 9 AM – 5 PM (avg) | ~17 kWh | ~20 kWh |
| Typical day | 100% by midday, then exports | starts 10–18%, peaks 30–45% (since mid-Oct) |

**Root cause: System 2 does not recharge during the day.** Overnight draw is similar;
System 2 simply enters each evening half empty.

### AC → system mapping
Determined by matching each Honeywell `hvac_action` cooling start/stop to load steps
on each gateway. Step sizes are approximate (Honeywell cloud polling lags).

| System 1 | System 2 |
|---|---|
| Sitting (~0.85 kW) | **Atrium (~3.6 kW)** |
| Kitchen (~0.85 kW) | Boardroom (~1.2 kW) |
| Master Bed (~0.8 kW) | Bar (~1.1 kW) |
| Molokini / `maui_bar` (~0.4 kW) | Beach Room (weak signal, likely) |

Upper Mauka: too little activity to classify.

Atrium cooled ~8 h/day over 10 days (~3.9 h overnight) ≈ **29 kWh/day on System 2**,
more than the whole gap between the two systems.

### Proposed fix (electrician — sent to Walter)
Move the Atrium condenser circuit to a SPAN panel fed by System 1.
Estimated shift: ~11 kWh daytime + ~18 kWh evening/overnight to System 1. System 1
would still fill most days; its overnight low drops from ~60% to ~30%.
Alternatives: moving Boardroom alone (~4 kWh/day) is not enough; moving a solar
string from System 1 to System 2 (solar installer job).

### Possible HA-side options (not built — decide later)
- **Hard floor:** keep `number.*_backup_reserve` ≥ 20% on both systems.
- **Hold the low battery:** when the SOC gap is over ~20 points, raise the low system's
  reserve to its current SOC (off-peak only) so its loads run from the grid; restore
  the reserve when the gap is under ~10. Needs a minimum hold time and must always restore the original reserve.
- **System-aware climate:** use per-system solar surplus (not `total_solar`) when
  deciding pre-cooling for rooms on each system; back off System 2 rooms when it is low.
- Note: battery export via `select.*_allow_export` could offset the low side at the
  meter, but only if both gateways are on one meter and the utility tariff allows it — unverified.

### Update — Nov 12
- Walter agreed to move **two AC units: Atrium + Boardroom** to System 1. Not done yet
  as of Nov 12 (System 2 at 12% on grid ~4:50 AM HST, System 1 at 55%).
- **Overshoot risk:** together they shift roughly 30 kWh/day, while the current gap is
  more like 10–15 kWh/day (System 1 exports ~10 kWh/day; System 2 imports ~5 kWh/night).
  System 1 could become the short side. Plan B: move Boardroom back. Mention to Walter
  so the wiring keeps that easy.
- What to watch for 1–2 weeks after the move: System 2 should end nights well above 12%;
  System 1 should still reach ~100% most afternoons. If System 1 starts ending nights
  low while System 2 sits full, the imbalance has flipped.

### Occupancy matters (added Nov 12)
- House is occupied **Nov–May** (vacant in summer). Balance for those months only; summer
  has surplus solar and light load. Do any rewiring in summer while the house is empty.
- When occupied: **Boardroom (System 2) cools the most** (hottest room, mostly daytime —
  directly competes with System 2 recharging). Master + Sitting (System 1) moderate, sliders
  open in the evening. **Atrium little** (big sliders open). Others held ~80°F.
- So **Boardroom is the priority move**; Atrium is optional. The Oct–Nov baseline was mostly
  vacant, which is why the Atrium looked so large. Fix that in HA instead: in Vacation mode give
  the Atrium a warmer target (keep the dew-point floor).
- Real test: 2 weeks of data **while occupied** after the move.

### SPAN panels (3 panels, 2 Tesla systems) — confirmed Nov 13 via HA
All three are MAIN 32 on spanos3/r202639/04, connected to HA with the official local
API (SpanPanel/span v2.2.0, passphrase auth; needs HA ≥ 2026.8, so Core was updated to
2026.11.1 the same day).

| HA name | SPAN app name | Tesla system (Powerwall 3 serial) | Circuits |
|---|---|---|---|
| Span Panel | System 1 Mudroom | System 1 (tg12518700062e) | 37 |
| Span Panel 2 | Garage panel (Pool Subpanel, Subpanel Garage, Main House solar water heater) | System 1 (tg12518700062e) | 10 |
| Span Panel 3 | System 2 Mudroom | System 2 (tg1251870006gx) | 34 |

- **SPAN app Flow screen = whole Tesla system total.** Confirmed: both System 1 panels
  report the same battery and nearly the same site power. Only per-circuit numbers are
  panel-specific. The garage panel's feed-through power is 0, so it doesn't feed another panel.
- Circuit names show AC condensers on both systems (e.g. System 1: "AC Subpanel 2nd Floor
  bedrooms & AC condenser 2"; System 2: "Laundry / Dryer & AC condenser Living Room",
  "Dryer 2 / Master Bedroom & AC condenser Downstairs"). The thermostat-based AC → system
  table above is an inference; re-check it against SPAN circuit data before Walter's move.
- **Batteries are identical:** both systems have **3 × Powerwall 3** (~40.5 kWh each),
  confirmed in the Tesla app Nov 15. (An earlier estimate of 43 vs 58 kWh from a single
  low-charge reading was wrong.) So the imbalance is entirely load + solar.
- **Tesla app issues found (Nov 15):**
  - System 2 (TG1251870006GX) site address was **4860** Makena Alanui — corrected to
    **4680** by T2 in the Tesla app (Nov 15).
  - Firmware: System 2 **26.34.3** is the mainstream build (~90% of Powerwall 3s per
    Netzero tracker, Nov 15); System 1 **26.42.0** is an early staged rollout (~1%, first seen
    Nov 3). Normal — nothing to do; System 2 should get 26.42 in coming weeks. No public
    26.42 release notes found.

### Checklist
- [x] Walter confirmed the plan: move Atrium + Boardroom (Nov 12)
- [x] Garage panel is on System 1, feeds nothing; Flow = system total (confirmed via SPAN in HA, Nov 13)
- [x] Circuits moved: **Walter moved BOTH Atrium and Boardroom ACs to System 1** (reported Nov 16).
      SPAN shows the switch ~2–3 PM HST Nov 16: System 2 "Laundry / Dryer & AC condenser Living Room"
      last drew >200 W at 2 PM; a new 240 V circuit appeared on System 1 Mudroom (tabs 9:11,
      "AC condenser / Living & AC condenser Master Bedroom…", first active 3 PM). Walter also
      updated the SPAN breaker map, so circuit names may have changed — verify which
      condensers moved against thermostat data. Boardroom can go back if System 1 runs short.
      Baseline = before Nov 16 2 PM HST; post-move = after.
- [x] Walter confirmed: garage panel + System 1 Mudroom are both on Tesla System 1, and SPAN's
      Flow total is read from Tesla (system total), not summed from that panel's circuits.
- [ ] 1–2 weeks after: re-run `parse.py` / `cap.py` and compare to the Oct 2 – Nov 5 baseline
- [ ] If the imbalance flips, ask Walter to move Boardroom back
- [ ] Update the AC → system table above after the move
- [ ] Decide whether to add the hard-floor reserve automation regardless

---

## 2. New water heater cycling around the clock (System 2) — CORRECTED Nov 17: it was the AC condensers, not the water heater (see section 6)

Since ~3 PM HST **Nov 3**, a ~4.5 kW load on System 2 switches on roughly every 18 min
(~8 min on), day and night — about 20 starts per 6 h vs ~1 per 6 h before. That is
roughly **+40–45 kWh/day**, and is what drove System 2's 40+ kWh overnight loads on
Nov 3–4. Timing matches the new water heater + pump install (`cyc.py`, `nights.py`).

Likely causes: recirculation pump running continuously with no timer/aquastat, and/or
a heat-pump water heater running on its resistance element (4.5 kW) instead of the
heat pump. Email sent to the contractor who oversaw the install.

**Nov 12:** System 2 drew only 0.7 kW at ~4:50 AM HST (vs ~2.5 kW average overnight on
the bad nights), so the cycling may be fixed — one reading, not confirmed.

### Checklist
- [ ] Contractor checks recirc pump control, operating mode, setpoint/vacation mode, leaks
- [ ] Confirm in SPAN app which breaker shows the 18-min cycling
- [ ] Re-run `cyc.py` afterwards — expect back to ~1 start per 6 h

---

## 2b. Solar rebalancing — phase 2 (after the AC move)

Do this **second**, after seeing the effect of Walter's AC move. Change one thing at a time.

### What we know (Enphase, Nov 11 — a clear day, 106–109 kWh total)
- All microinverters reporting; no failed units.
- Panel output falls into groups that match roof orientation (no tree shading at this house):

| Group | Arrays | Per panel, Nov 11 |
|---|---|---|
| Best | 5, 7, 9, 10, 11, 12 | ~2.15–2.26 kWh |
| Middle | 1, unlabeled top group, 4, 13 | ~1.5–1.7 kWh |
| Low, even | 6, 8 | ~0.80–0.87 kWh |
| Low, uneven | 3 | 308–874 Wh (winter self-shading; uniform in July) |

- Tesla data (Oct 2 – Nov 5): System 1 solar ~45 kWh vs System 2 ~35 kWh, 9 AM–5 PM.
  Hypothesis: the weak winter faces (Arrays 3, 6, 8) mostly feed System 2. Unconfirmed.

### Orientation and season (Nov 11 vs Jul 18, per panel)
Compass from drone photos: pool/ocean side = **west**, entrance = **east**; the long
roof ridges run east–west, with panel blocks on the south and north sides of each ridge.

| Arrays | Nov 11 | Jul 18 | Face |
|---|---|---|---|
| 3, 6, 8 | 0.3–0.87 kWh | 2.18–2.24 kWh | North: worst in winter, best in summer |
| 1, 2 (top group), 4, 13 | 0.55–1.7 | 1.89–2.27 | East/west: in between |
| 5, 7, 9, 10, 11, 12 | 2.15–2.26 | 1.95–2.12 | South: best in winter, slightly lower in summer |

Site total: 109 kWh (Nov 11) vs 146 kWh (Jul 18).

- **No faulty panels.** The single low November panels (Array 4 555 Wh, top group
  944 Wh, Array 1 1.06 kWh) and Array 3's spread were all normal in July. They were
  winter self-shading from taller roof sections with the low sun. Removed from the watch list.
- In summer all arrays are within ~15%, so each system's solar ≈ its **panel count**.
  In winter it depends on its **north/south mix**.
- **If rebalancing solar: swap, don't just move.** Trade a north array on System 2 for a
  south array of similar size on System 1 (e.g. Array 6 or 8 ↔ Array 7, ~7 panels each)
  so both systems get a similar mix — balanced in winter without unbalancing summer.
  Only valid if the north arrays are confirmed to be on System 2.

### Data needed to plan a move
1. **Solar wiring (installer):** which arrays feed which Tesla system; how panels are
   grouped into Enphase **branch circuits** (AC — a move is normally moving a branch
   breaker, not DC rewiring); where those breakers land and the distance between panels.
2. **Per-array production over a year** (Enphase → Array → Year, per array). Sun angle
   changes which faces win by season; one November day can mislead.
3. **Limits (installer):** max PV per Tesla system/gateway, Powerwall capacity,
   breaker/busbar ratings on the receiving side, and the **utility interconnection
   approval** (in Hawaii the approved PV may be tied to each system — a move may need paperwork).
4. **Post-AC-move results:** 1–2 weeks of per-system solar, load and battery % from HA
   (`tools/energy-analysis`) to size how much solar, if any, still needs to move.
5. **Tariff export rules:** whether exported solar earns anything — sets how much
   System 1's afternoon surplus is currently wasted.

With 1, 2 and 4: pick which branch circuits to move and estimate kWh/day per system.
Item 3 says whether it's allowed.

### Checklist
- [ ] Installer: array → system → branch circuit map, and per-system limits
- [ ] Interconnection: can PV move between systems without utility paperwork?
- [ ] Enphase yearly per-array screenshots
- [ ] After AC move settles: decide whether a solar move is still needed

### Inverter watch (new, not installed yet)
`ha-config/maui_inverter_watch.yaml`, a package that checks every Enphase microinverter
and both Envoys each evening (7:30 PM HST) and notifies on problems: not reporting,
produced nothing on a sunny day, or well below its own usual share of site output.
Each inverter is compared with itself, so north-facing panels in winter don't trigger it.
Added after learning that Arrays 9 and 10 lost production to inverter issues after
install without anyone noticing. Logic tested offline with simulated inverters.

- [x] Verified: 70 inverter sensors, one Envoy (202445013483) (Nov 13)
- [x] Installed in /homeassistant/packages/ and reloaded (Nov 13); first samples counting all 70
- [ ] After 5 sunny days, confirm `sensor.maui_inverter_watch` shows 0 issues and learned_days >= 5

---

## 6. SPAN check-in — Nov 17, 2026 (first circuit-level look)

Data: SPAN (all 3 panels) + Tesla, Nov 13 8 AM → Nov 17 6 AM HST. House in **Vacation** mode.
The AC move happened ~3 PM HST Nov 16, so this is mostly a **before** baseline plus one
after-move night. Nov 17 is forecast cloudy; the real before/after comparison is the Nov 24 check-in.

### Per system, per day (Tesla, kWh)
| Day | S1 solar | S1 day load | S1 night load | S1 night from grid | S2 solar | S2 day load | S2 night load | S2 night from grid |
|---|---|---|---|---|---|---|---|---|
| Nov 13 | 59 | 26 | 19 | 0 | 42 | 55 | 57 | 56 |
| Nov 14 | 47 | 22 | 16 | 9 | 29 | 45 | 27 | 27 |
| Nov 15 | 69 | 15 | 17 | 0 | 34 | 24 | 20 | 14 |
| Nov 16 (move 3 PM) | 59 | 21 | 18* | 0 | 33 | 29 | 14* | 14 |
*partial night (to 6 AM). Day = 9 AM–5 PM, night = 5 PM–9 AM.

- **System 2 never got above ~30%** in these four days; most nights it sat at its reserve and ran on
  the grid. Nov 13–14 were very heavy (AC load on System 2 from the earlier 75°F settings).
- **System 1 is not always full either:** on cloudy Nov 14 it dropped to 8% and imported 9 kWh.
- **Backup reserve is now 20% on both systems** (T2 raised it from 10% in November). System 2 holds
  at ~20% and goes to grid below that — the reserve working as intended. Trade-off: ~32 kWh usable
  per system instead of ~36 kWh, in exchange for more outage backup.
- **Solar:** System 1 47–69 kWh/day vs System 2 29–42 kWh/day (≈40% less), consistent with the
  north-facing arrays being on System 2 in winter.
- **Batteries:** identical (3 × Powerwall 3 each, ~40.5 kWh).

### Biggest circuits (before the move, kWh/day)
| kWh/day (day / night) | Circuit | System |
|---|---|---|
| 29.5 (24.3 / 5.2) | Pool Subpanel | S1 (garage panel) |
| 20.4 (8.9 / 11.5) | "Laundry / Dryer & AC condenser Living Room" | S2 → **moved to S1** |
| 11.2 (6.6 / 4.6) | "AC Subpanel 2nd Floor bedrooms & AC condenser 2" | S1 |
| 9.5 (5.5 / 4.1) | "Dryer 2 / Master Bedroom & AC condenser Downstairs" | S2 → **moved to S1** |
| 8.6 (3.2 / 5.4) | Outlets / Rack 1 (network rack) | S1 |
| 3.5 | Subpanel Garage | S1 |
| ~1–3 each | Lutron lighting circuits 10/11/14, wine coolers, elevator & gate, fridges | mixed |

### Which condenser is which (SPAN circuit vs thermostat cooling, 5-min data)
- **"AC condenser Living Room"** circuit = the **Boardroom** zone: it ran in 99% of Boardroom
  cooling periods and 96% of its run time was during Boardroom cooling. The SPAN name is misleading.
- **"Master Bedroom & AC condenser Downstairs"** (peaks ~7.8 kW): runs mainly with Boardroom/Atrium
  cooling — most likely the **Atrium** unit. Weaker match (few run hours).
- **"AC Subpanel 2nd Floor bedrooms & AC condenser 2"** (System 1): a subpanel serving several zones
  (Kitchen, Master Bed and others), not a single room.
- Both System 2 condenser circuits stopped reporting at the move, and **one new 240 V circuit appeared
  on System 1 Mudroom (tabs 9:11)**, labeled "AC condenser / Living & AC condenser Master Bedroom".
  It peaked at 7.2 kW the first evening.

### What the move should do (estimate, from the before data)
- Shifts ~30 kWh/day to System 1: ~14 kWh daytime + ~16 kWh evening/overnight (less in
  Vacation mode, more when occupied and the Boardroom is cooled).
- **System 2:** day load drops to roughly 10–15 kWh against ~33 kWh of solar → should refill to
  ~60–70% on sunny days and end nights well above reserve.
- **System 1:** night load rises from ~18 to ~30+ kWh, close to its ~32 kWh usable above the 20%
  reserve. **Risk of overshoot on cloudy days or when the Boardroom is used heavily.** First night
  after the move: System 1 went 91% → 44% by 6 AM; System 2 held at reserve (20%) and drew ~1 kW from grid.
- Biggest lever left on System 1: the **pool subpanel (~24 kWh/day in daytime)** — check its schedule
  (pump/heater hours) before considering moving the Boardroom back.

### Other checks
- **Water heater:** see Walter's answers below — on System 1 (garage), drawing almost nothing; the early-Nov
  4.5 kW cycling on System 2 was the AC condensers, not the water heater.
- **Inverter watch:** running, 0 issues, 4 days learned (output check starts after 5 sunny days).
  Nov 16 sampled site total 81 kWh.


### Walter's answers (Nov 17)
- He moved the **Atrium and Boardroom ACs** — both now on **System 1 Mudroom, spaces 9–11**.
  The dryers did NOT move: System 2's "Laundry / Dryer & AC condenser Living Room" is now just
  **Downstairs Dryer**, and "Dryer 2 / Master Bedroom & AC condenser Downstairs" is just **Upstairs Dryer**
  (each breaker previously fed a dryer + a condenser). So before the move: "Living Room" condenser =
  Boardroom (99% match), "Master Bedroom/Downstairs" condenser = Atrium.
- He'll relabel SPAN circuits on site to match the thermostat names.
- **Water heater** is on the **garage panel (System 1)**: "Main House solar water heater", spaces 26–28.
  SPAN shows its relay ON (closed) but **~0.1 kWh/day since Nov 13** (max 7 W) — explained: T2 confirmed
  the new heater was **turned off after install because nobody is home**. Turn it back on ~1 day before
  arrival. When it's on, it adds load to **System 1** (same system now carrying Atrium + Boardroom AC),
  so prefer heating during midday solar (timer, or SPAN/HA schedule) rather than evenings.
- **Correction:** the ~4.5 kW cycling on System 2 in early November was **not** the water heater (that's
  on System 1). From Nov 7 on, 36 of 39 such switch-ons happened while the Atrium/Boardroom/Bar were
  cooling, so it was almost certainly the **AC condensers** (then on System 2). Data before Nov 7 has
  aged out of HA's 5-minute history.
- Walter plans to visit the week of Nov 29.

### Nov 22 finding: System 2 load that SPAN doesn't see
- At 10:23 AM HST Nov 22 (Vacation mode, sunny): Tesla System 2 load **3.3 kW**, but the System 2
  SPAN panel's circuits sum to only **~0.33 kW**. Over the past 6 days the gap averages **~1.1 kW**
  (max ~3.5 kW) and rises when AC zones are cooling (Beach Room, Sitting, Boardroom, Bar all
  +0.7–1.5 kW on average — confounded, since zones cool together).
- So **something on System 2 is fed from its Tesla gateway outside the SPAN panel** — most likely
  one or more AC condensers (the Bar / Beach Room units were never found on any SPAN circuit).
  This is what's eating System 2's morning solar.
- Same moment: System 1 at 87% and **exporting 4.5 kW**, while System 2 charged at only 1.9 kW —
  a live case for the cross-charge (reserve) test.
- **Ask Walter:** what does System 2's Tesla gateway feed besides the System 2 SPAN panel?
  Is there a separate (non-SPAN) panel or condenser disconnects?

### Questions for Walter
1. Which SPAN circuit(s) did you move? System 2's "Laundry / Dryer & AC condenser Living Room" and
   "Dryer 2 / Master Bedroom & AC condenser Downstairs" both disappeared and one new circuit (tabs
   9–11) appeared on System 1 Mudroom. **Did any dryers move with the condensers?**
2. Can the SPAN circuit names match the thermostats? The "Living Room" condenser is actually the
   Boardroom unit, and "Master Bedroom & condenser Downstairs" looks like the Atrium.
3. Which circuit is the new water heater on? Neither SPAN water heater circuit shows any load.
4. The island lights: did they move to the new dimmer? The old Lutron "Maui Island Lts" load turns
   on but nothing lights up.

### Questions for the solar installer
1. Which arrays feed which Tesla system? Measured winter solar is System 1 ~47–69 vs System 2
   ~29–42 kWh/day, which fits north-facing arrays 3, 6 and 8 being on System 2.
2. With Enphase branch circuits: can one north array on System 2 be **swapped** with a similar-size
   south array on System 1 (e.g. Array 6 or 8 ↔ Array 7)? Any interconnection or HECO paperwork needed?
3. Per-system PV limits for each Powerwall 3 system, and does a swap stay within them?

---

## 3. Old alarm integration (Total Connect) — remove

- `totalconnect` config entry is still installed, state `setup_error`; **72 entities**,
  all unavailable (incl. `alarm_control_panel.ltem_xv`).
- No dashboard references. Kiosk `alarm_panel_entity_id` already points to the new
  EyezOn/Envisalink panel `alarm_control_panel.makena_alarm_partition_1`.
- **Still referenced by "Maui Auto Presence"** (`automation.maui_auto_presence_2`):
  `binary_sensor.motion_kitchen` and `binary_sensor.motion_upstairs` (both dead).
  Last triggered Jun 26, 2026.

Updated paste-ready automation: `ha-config/maui_auto_presence.yaml` (dead Total Connect
sensors removed; slots for the EyezOn motion zones marked TODO).

### EyezOn zones (from T2, Nov 13 2026)
| Zone | Sensor | Type |
|---|---|---|
| 2 | Kitchen motion | motion |
| 5 | Sitting room motion | motion |
| 6 | Bar sliding door | door |
| 7 | Front door | door |
| 8 | Bar bath door | door |
| 11 | Mudroom door | door |
| 17 | Kitchen sliding door | door |
| 18 | Great room sliding door | door |

Zones 1, 3, 4, 9, 10, 12–16 and 19–24 are unused (per T2) — candidates to disable in HA.

### Checklist
- [x] Get the EyezOn zone list (zone number → sensor) from the installer/EyezOn portal
- [x] Renamed zones 2, 5, 6, 7, 8, 11, 17, 18; zones 2 and 5 set to `motion` (Nov 13)
- [x] Live Maui Auto Presence updated (Nov 13): phone tracker `device_tracker.temp`, notify
      `notify.mobile_app_temp`, zones 2 + 5 in, Total Connect sensors out
- [x] `configuration.yaml` "Maui Someone Home": Total Connect sensors replaced by zones 2 + 5 (Nov 13)
- [ ] Delete the Total Connect integration (Settings → Devices & services)
- [ ] After deletion, check whether old names (e.g. `binary_sensor.front_door`) are
      now free and worth reusing for the EyezOn zones

---

## 4. Updates pending (as of Nov 5, 2026)

| Component | Installed | Latest |
|---|---|---|
| Home Assistant Core | 2026.7.2 | 2026.11.0 |
| Home Assistant OS (Green, aarch64) | 18.1 | 18.4 |
| Studio Code Server | 6.0.1 | 7.2.0 |
| ESPHome Device Builder | 2026.6.5 | 2026.10.2 |
| Terminal & SSH | 10.0.2 | 10.6.0 |
| Matter Server | 9.1.0 | 9.3.0 |
| File editor | 6.0.0 | 6.3.0 |
| EyezOn (HACS) | v1.2.1 | v1.2.2 |
| UI Lovelace Minimalist (HACS) | v1.5.6 | v1.5.9 |
| SPAN Panel (HACS) | v2.0.8 | v2.1.2 — installed but not configured; consider removing |

Current: Supervisor 2026.10.5, Wall Kiosk 1.0.75, HACS 2.0.5, WireGuard, all UniFi firmware.

### Checklist
- [ ] Full backup first
- [ ] Review breaking changes 2026.8 → 2026.11 for: Honeywell TCC, Tesla (Fleet/Teslemetry),
      UniFi Network/Protect, Tempest/WeatherFlow (history of crashes after updates), Envisalink
- [ ] Update OS + add-ons, then Core
- [ ] Verify: kiosk loads, climate matrix automation runs, storm-prep and alarm panel work,
      Tempest sensors available

---

## 5. Doc fix in this branch
`docs/maui-climate-automation.md` "Battery Protection" said the automation uses the
lower of the two batteries. Battery no longer affects targets (purely solar-driven by
design); section updated to say so.

## 7. Nov 22 — battery balancing live; AC circuit test; Garage SPAN panel is on System 2 (CONFIRMED from data)

**Battery balance (ha-config/maui_battery_balance.yaml, installed + enabled):** first day ran two boosts of System 2's reserve
(~51% ≈10:50 HST, cut short when the house briefly imported; 60% ≈12:40–1:40 HST). System 2 finished the solar day at ~59%
(vs ~20% on recent days); System 1 was full from ~1 PM HST and exported ~3 h, so later/longer/higher boosts are worth trying
once a few normal days are logged. Dashboard tab "Battery Balance".

**AC circuit test (ha-config/maui_ac_circuit_test.yaml):** ran 11:22 AM–~2:20 PM HST, each of the 9 zones alone at 68°F.
Restore confirmed (test flag off, Solar-Aware Climate back on). System 1 Tesla load tracked SPAN Panel 1 step for step
(condenser steps 2–4 kW, peak ~9 kW); System 2 Tesla load stayed flat ~3.3 kW with no AC steps. Per-zone results below.

**Key finding — Garage SPAN panel (Pool Subpanel, Subpanel Garage, water heater) appears to be fed by SYSTEM 2, not System 1:**

| | before ~4 PM HST step | after |
|---|---|---|
| Tesla System 2 load | ~3.3 kW | 1.65 kW |
| SPAN Garage panel | ~3.0 kW | 1.34 kW |
| SPAN Panel 3 | ~0.5 kW | 0.50 kW |
| Garage + Panel 3 | ~3.5 kW | 1.84 kW |

Same-minute step, matching magnitude, and Garage + Panel 3 ≈ System 2 load before and after. This would explain the
"unmetered System 2 load" (it was metered — on the panel we had assigned to System 1) and much of the imbalance:
the pool subpanel (~29.5 kWh/day) and the water heater are on the battery bank that runs low.

To confirm: SPAN app Flow screen for the Garage panel (which Tesla system's numbers it shows); HA comparison of
sensor.span_panel_2_battery_battery_power against each Tesla system's battery power.

Question for Walter: *Is the Garage SPAN panel (pool subpanel + water heater) fed from System 2's Tesla gateway?
We had it as System 1.* If yes, options: move pool/water heater to System 1, or run them midday on solar.

Earlier sections that place Pool Subpanel / water heater on System 1 (sec. 1 SPAN table, sec. 6 top circuits and
move estimate) need correcting once confirmed.

### Nov 22 evening — confirmation and per-zone results

**Garage panel → System 2, confirmed over 10 h of HA history (2-min samples):**
- System 2 Tesla load vs SPAN Panel 3 + Garage: mean error **0.09 kW**, correlation **0.991**.
- System 2 Tesla load vs SPAN Panel 3 alone (old assumption): mean error 1.9 kW, correlation 0.14.
- System 1 Tesla load vs SPAN Panel 1 alone: correlation 0.95.
- Twist: the Garage SPAN panel's *battery* readings track System 1's Powerwalls (correlation 0.98), which is
  probably how it got labelled System 1. Its power, however, flows through System 2's gateway.
- The Garage step is a ~3 kW block from ~9:45 AM to ~3:45 PM HST (pool equipment on a timer, to confirm).

**AC circuit test, per zone** (each alone at 68°F for 12 min; changes < 0.6 kW are noise):

| Zone | System 1 Δ | System 2 Δ | Circuit that rose | Result |
|---|---|---|---|---|
| Atrium | +6.4 kW | −0.1 | P1 "AC condenser / Living & AC condenser Master Bedroom" +6.4 | System 1 |
| Bar | +1.0 | 0.0 | same P1 circuit +1.3 | System 1 |
| Beach Rm | +0.3 | 0.0 | same P1 circuit +1.3 | System 1 |
| Boardroom | +2.2 | +0.1 | same P1 circuit +2.4 | System 1 |
| Kitchen | −1.3 | −0.2 | — | no clear load (Honeywell command errors logged; retest) |
| MasterBed | +1.4 | −0.1 | P1 "AC Subpanel 2nd Floor bedrooms & AC condenser 2" +2.6 | System 1 |
| Molokini | +2.2 | 0.0 | same 2nd-floor circuit +2.0 | System 1 |
| Sitting | −0.2 | +0.1 | 2nd-floor circuit +1.0 | System 1 (weak) |
| UpMauka | +0.6 | −0.1 | P1 "AC condenser / Living..." +0.8 | System 1 |

**Conclusion:** no AC zone draws from System 2. Every condenser that ran showed up on SPAN Panel 1 (System 1),
on two circuits: zones sharing the "Living / Master Bedroom" condenser circuit (Atrium, Bar, Beach Rm, Boardroom,
UpMauka) and the "2nd Floor bedrooms" circuit (MasterBed, Molokini, Sitting). Walter's moves took the AC off System 2.
System 2's load is Panel 3's base load (~0.3–0.5 kW) plus the whole Garage panel (pool subpanel, garage subpanel,
water heater).

**Revised question for Walter:** *The Garage SPAN panel (pool subpanel, garage subpanel, solar water heater) is fed
from System 2's gateway, not System 1, even though its SPAN battery data shows System 1. Can the pool subpanel
and/or water heater move to System 1? If not, can the pool run hours be set to 10 AM–3 PM?* (Runs ~9:45–3:45 now.)
Note: with all AC now on System 1, moving the pool too would overload System 1 instead. Simplest lever may be
balancing (now automated) plus keeping the pool and water heater on midday solar.

**Nov 22 — pool schedule change (T2):** pool equipment (circulation, edge, spa pumps) moved to start 9–10 AM and end by
3 PM HST (was ~9:45 AM–4/4:30 PM, all on System 2 via the Garage panel). Measure with the Battery Balance scorecard
("System 2 at 5 PM") over the following days. OmniLogic HA integration: not a login issue — the built-in integration
crashes on pool + spa (two bodies of water); local HACS integration (cryptk/haomnilogic-local) is the option if HA
control is wanted later.

## 8. Nov 22 evening — disk full, Wall Kiosk 1.0.76/1.0.77

**Why add-on updates "never show up":** the HA Green (28 GB) had 0.6 GB free; Supervisor blocks every
add-on store refresh (`GitRepo.pull blocked … not enough free space`). Usage: system 10.4 GB, history
database 7.8 GB, 3 automatic backups 7.9 GB (each contains the DB; +~300 MB/day), add-on data 3.1 GB.

**Cause:** official SPAN integration (~Nov 19) — 388 entities updating every ~5 s = 89% of all state
writes (~1.2 M rows/day). Next: weather-station wind speed/direction.

**Done (T2 approved):**
- Deleted the Nov 19 and Nov 20 local backups (Nov 21 kept locally and in Nabu Casa cloud). Free → 5.2 GB.
- Backup retention 3 → 2 copies.
- New package `ha-config/maui_recorder.yaml`: 7-day history; SPAN recorded only for the three panel
  totals; wind speed/direction live only. Restarted HA (~6:57 PM HST); verified exclusions work.
- `recorder.purge_entities` (412 SPAN/wind entities) + `recorder.purge` keep 7 days with repack queued.
  DB file shrinks only when the repack runs — check size in the next review (expect ~1–2 GB).

**Wall Kiosk 1.0.76 → 1.0.77 installed** (store refresh worked once space was freed):
Solar Today/7-Day unit field fix; Envoy night-time "stale" fix; "Partial data" from overnight export
gaps fixed; Net Grid Power chart continuous + 5-min refresh. Verified on the wall: Solar Today
101.8 kWh (= 62.0 + 39.2), 7-Day 706.6 kWh, no Partial data warning.

**FIXED in Wall Kiosk 1.0.78 (installed Nov 22) — Running Net Balance priced the cross-charge as a purchase:** it costs each system's
imports and exports separately (System 2's 4.0 kWh boost import at the buy rate, System 1's export at
$0.04), but both systems share one meter, so energy moved between them is never bought. Today shows
−$0.03 when the meter actually net-exported 12.9 kWh. Fix: net the two systems per hour before pricing.

Wall Kiosk 1.0.78 verified: today's Running Net Balance +$0.51 (= 12.93 kWh net export × $0.04), was −$0.03.

## 9. Wall redesign + guest mode (agreed Nov 23, design canvas: "Mākena Wall — redesign directions")

Direction: "Mākena Day" sand palette, menu across the top. Two views:
- **Owners** — full wall (Home, Rooms, Lights, Climate, Shades, Music, Energy, Alarm, Cameras). Settings and
  edit controls hidden until the clock is held 3 s + owner PIN; edit re-locks after 10 min.
- **Guests (house mode Visitors)** — Rooms first: pick a room, control what's there (lights, shades, fans,
  room audio, climate 72–80°F, outside temp + "open the sliders" tip when ≥3° cooler outside), plus
  Cameras and Movement. No alarm, energy, house mode, settings or edit. Owner PIN to leave guest view.
- **Music (owners)** — pick rooms or presets (Whole house / Downstairs / Master suite / Outside), one
  source for the group, "All rooms" volume plus per-room volume. 13 Bluesound players.
- **Fans** — 6 Modern Forms WiFi ceiling fans: 4 guest suites, master bedroom, master sitting room.
  3 of 6 online in the Modern Forms app; T2 adding the rest. Then add via HA Modern Forms integration
  (local; auto-discovery on the Green's network, else by IP; reserve IPs in UniFi). Guests: Off/Low/Med/High
  (speeds 2/4/6 of 6) + 1-hour sleep timer; owners: all speeds, direction, timer. Bath exhaust fans
  (Lutron switches): on/off with 30-min auto-off.

**Decided (Nov 23):** guests cannot pick the master suite (bedroom, bath, sitting room, lanais, closets); it is owners-view only, including its two fans.

**Planned automation — pause AC while a slider is open** (T2: yes, Nov 23):
EyezOn zones 6 Bar Sliding Door → climate.bar; 17 Kitchen Sliding Door → climate.kitchen;
18 Great Room Sliding Door → climate.atrium. Door open 5 min → that zone's AC off (remember setpoint);
closed 2 min → restore. Show "AC paused — slider open" on the wall. Skip during storm prep.
Needs the live EyezOn zone entity IDs to confirm before building.

**Tablets (Nov 23):** 3 × Samsung Galaxy Tab A11+ (11", 1920×1200 → ~1280×800 CSS, same as the F-row designs).
Fully Kiosk Browser as launcher; Samsung "Protect battery" on; kiosk handles dim/wake.
- **Master / mobile** — owner view, opens to Home; in Visitors mode asks for the owner PIN after 10 idle minutes.
- **Molokini Suite** — guest-only, opens to Molokini Suite (`?room=molokini`), returns there when idle.
- **Beach Suite** — guest-only, opens to Beach Suite (`?room=beach`), returns there when idle.
Lights redesign agreed: Rooms tab (whole house on one screen, On/Off/Mixed tiles, tap to toggle) + Scenes tab.
**Wake-up (guest tablets, Nov 23):** time, tomorrow / every day of stay — choosing "every day" asks "When do you leave?" and repeats through that date (14-day backstop; any change out of Visitors also clears it). No per-suite stay tracking (T2: overkill).
music fade-up on suite speaker, lights fade over 10 min, shades open, tablet chime; snooze 9 min = music paused,
lights low, shades stay; live camera (Pool/Front entry/BBQ) on the wake screen. Runs in HA, not on the tablet.

## 10. Motion lighting + door-open AC pause (agreed Nov 23)

**Hardware to buy (all UniFi SuperLink, existing gateway):**
- 4 × USL-Motion, one per guest bath (Bed 2, 3, 4, 5). Checked Nov 23: no guest bath has a motion sensor today.
  - Existing sensors: USL Sitting, USL Bar/Pub, USL BBQ, UP-Sense stairs, UP-Sense equipment closet.
- 4 × USL-Entry, one per door:
  - Molokini (upstairs, ocean side) → `climate.maui_bar`
  - Mauka (upstairs, mountain side) → `climate.upper_mauka`
  - Beach (lower level, ocean side) → `climate.beach_room`
  - Boardroom (lower level, mountain side) → `climate.boardroom`
- Mounting: motion sensor high in a corner, aimed at the bathroom doorway. Entry-sensor magnet on the moving slider panel, sensor on the frame at the latch side.

**Motion lighting:**
- Existing night paths use blueprint `night_motion_lights.yaml`:
  - Sitting: `binary_sensor.usl_motion_sitting` → `light.sitting_lights`, 00:00–07:00, 20%, 5 min.
  - Stairs: UP-Sense → `light.stair_helper_lights`, 20%, dims to 5% after 2 min.
  - Pub: 00:00–06:00.
  - BBQ: 35%, 10 min.
- Keep these unchanged. The owner view gets an on/off switch and a "path on" indicator.
- Guest baths, once sensors arrive: use the same blueprint, targeting each bath's toe-kick light (Bed 4 and 5 have `..._toe_kick(s)`).
  - Day: normal on.
  - Night: dim warm path light only.
  - Manual override wins.
  - PIR off-delay about 10 minutes at night, longer by day, so someone sitting still is not left in the dark.

**Door-open AC pause (per zone):**
- Door open ≥ 3 min → store the zone's mode and setpoint, then turn the zone off.
- Door closed ≥ 2 min → restore the zone.
- `automation.maui_solar_aware_climate` must skip zones whose door is open.
- The Wall shows "Door open — AC paused" for the room. An owner switch disables the feature.
- The same logic covers the downstairs EyezOn sliders (zones 6, 17, 18) once their entity ids are confirmed.

### Suite map (T2, Nov 23 — authoritative)
| HA name | Room | Location | Thermostat | Night light for bath path (by friendly name; entity ids are scrambled — test in daytime) |
|---|---|---|---|---|
| Bed 2 | Beach | Ground floor, ocean side | `climate.beach_room` | "Bed 2 Bath Toe Kick" = `light.floor_1_exterior_bed_2_ext_sconces` |
| Bed 3 | Boardroom | Ground floor, mountain side; warmest in the AM (south-facing garage-door glass) | `climate.boardroom` | "Bed 3 Bath Toe Kick" = `light.floor_1_bedroom_2_suite_bed_2_bath_linear_lighting` |
| Bed 4 | Molokini | Upstairs, ocean side | `climate.maui_bar` | `light.floor_2_bedroom_4_suite_bed_4_bath_toe_kicks` |
| Bed 5 | Mauka | Upstairs, mountain side | `climate.upper_mauka` | `light.floor_2_bedroom_5_suite_bed_5_bath_toe_kick` |

### Ground-floor door → thermostat map (from T2's plan, Nov 23)
- Kitchen and Great Room are one open space (T2, Nov 23). If EITHER the Great Room west sliders (102A, zone 18) OR the Kitchen north sliders (102B, zone 17) are open, pause BOTH `climate.atrium` and `climate.kitchen`.
  - The Great Room supply is in the wall above the slider; the kitchen supply is over the pantry.
- Bar sliders (103A, to outdoor kitchen), alarm zone 6 → `climate.bar`.
- Beach (Bed 2) slider 107A → `climate.beach_room` (new USL-Entry).
- Boardroom (Bed 3) glass garage-style door → `climate.boardroom` (new USL-Entry).
- Bath 2 and Bath 3 outdoor-shower doors (108D, 111B): not covered, by choice.
- Motion sensors: Bath 2 and Bath 3, high in the corner by the door from the bedroom, aimed into the bath.

### Upstairs door → thermostat map (from T2's plan, Nov 23)
- Molokini (Bed 4): west slider 206A to the Bed 4 lanai → `climate.maui_bar` (new USL-Entry).
- Mauka (Bed 5): east slider 211A to the Bed 5 lanai → `climate.upper_mauka` (new USL-Entry).
- Bath 4 outdoor door 207D: not covered, by choice (same as downstairs).
- Master suite (201 sliders 201A/201D, sitting 202A): owner-managed, no sensors planned.
- Motion sensors: Bath 4 and Bath 5, high in the corner by the door from the bedroom/WIC, aimed into the bath.
- Note: the Great Room is double-height ("open to below" upstairs), which fits the Atrium thermostat serving it.

### Final shopping list
- 4 × USL-Entry (Beach 107A, Boardroom glass door, Molokini 206A, Mauka 211A)
- 4 × USL-Motion (Baths 2–5)

### Suite "in use today" (decided Nov 23)
- A guest suite counts as in use if, in the last 24 h, any of these had activity: bath motion, slider, lights or music.
- No manual toggle and no checkout date. Shown on the Home map as "G" and in the "Right now" panel.

### Scenes (decided Nov 23)
- Scenes live in Home Assistant, not the Wall app, so the tablet, phone and automations share them.
- Starter set: Good morning, Sunset, Good night, Leave, Dinner, Entertain Evening (exists, 23 lights), Master reading, Master night.
- Light levels are set by "capture": T2 sets a room, then taps "+ Save as scene" on the tablet.
- BUILT Nov 23: `script.maui_leave` ("Maui — Leave"). It turns off all lights and closes all 12 Lutron shades. It never touches the garage door. Not run yet.
- TVs get their own tab later. The existing TV scripts (Netflix, Max, Apple TV, Watch TV) are unreliable; revisit on site.

### Overnight spikes on System 1 (found Nov 23)
- About 735 W for roughly 30 s, every 12–20 min, all night.
- Caught live at 07:10 HST on circuit `sensor.span_panel_outlets_kitchen_dishwasher_power` (0 → 735 W → 0 over 33 s).
- CONFIRMED (T2, Nov 23): the kitchen has an Insta-Hot tap, which is the source. About 0.6–0.7 kWh/day.
- On site: check under the kitchen sink. Turn the tank down or off, or put it on a daytime smart plug. If there is no tank, have the dishwasher serviced for idle heating.

## 11. Wall build — phase 1 shipped (Nov 23, add-on 1.0.80)
- New design preview: classic Settings › "New wall design" › Try it. "Classic view" in the header switches back. The choice is stored per tablet (localStorage `wall:ui`).
- Live updates: `POST /api/ha/stream` holds one HA websocket per tablet and pushes changes; the tablet falls back to 6-second polling after 3 failures. The header shows Live / Polling / Offline.
- Home screen is live: floor-plan map (lights, temperatures, doors, motion, music, suites in use), power strip, Right now panel, and All lights off / Open shades / Close shades / Leave (each needs a second tap to confirm).
- Verified on HA at 1280×800: Live, real values. Room taps and quick buttons have not been exercised, to avoid switching lights in the house remotely.
- Next screens, in order: Lights (rooms + scenes + capture), Music, Climate, Shades, Energy, Alarm, Cameras, then the guest view and the night look.

## 12. Guest tablets and wake-up (Nov 23)
- Wall 1.0.89–1.0.91: Rooms screen; per-tablet guest mode ("This tablet" → a suite; "Owner" + storm-prep PIN to leave). Guests see only their own suite plus the shared rooms, Wake-up and the outdoor cameras.
- `packages/maui_wake.yaml` (installed Nov 23, config valid). Per suite (beach, boardroom, molokini, mauka):
  - Helpers `wake_<suite>_*`: enabled, time, repeat, until, lights, shades, voice, ringing; `timer.wake_<suite>_snooze` (9 min).
  - Automation `maui_wake_<suite>`: fades up that suite's bedroom lights (not bath or closet), opens its bedroom shades, and says good morning on its speaker via Nabu Casa TTS (Beach and Molokini only) up to 3 times. Ringing ends after 20 minutes.
  - Scripts `wake_<suite>_snooze` / `wake_<suite>_stop`.

## 13. Battery balance bug found and fixed (Nov 23, ~4:30 PM HST)
- System 2's reserve was raised to 73% at 1:55 PM. Tesla then reported a stale 20% (1:56–2:57 PM), so the 14:45 safety reset saw "already 20%" and did nothing. The real reserve stayed at 73% into late afternoon: System 2 bought 0.46 kW from the grid while System 1 exported 1.9 kW.
- Fixed by hand at 4:29 PM: S2 reserve set to 20% (logged). S2 then supplied its own load and grid import went to 0.
- Package fix (installed, config valid): the safety reset now also runs at 15:30 and 16:40, and on scheduled runs always sends 20% regardless of the reported value.

## 14. False manual holds fixed (Nov 23)
- Cause: at 3:34 PM, switching Suspend → Vacation made the solar automation set 84°. About 15 s later, Honeywell TCC briefly reported the old 78° with no automation context, so the hold automation started 2-hour holds on Beach and Boardroom.
- Fix (live in HA, automation id 1784393891358, mirrored in `ha-config/maui_manual_hold.yaml`): ignore changes within 4 minutes after the solar automation runs or the house mode changes.

## 15. Molokini thermostat (Nov 23)
- T2 confirmed `climate.maui_bar` is the Molokini suite (its Honeywell name is already "Maui-Molokini"; no rename needed).
- Solar-aware climate (automation id 1781981986844): moved from the open-air group (forced off 5–9 PM in Owners/Visitors) to the rest/bedroom group.
- Manual hold automation now triggers on it, and `timer.maui_hold_maui_bar` was added in `maui_solar_tier_package.yaml`.
- Wall: guest occupancy now comes from wake-ups, not from 24 h of activity.

## 16. Nov 24 — utility bill, pool schedule, one-week AC-move check

**Oct bill (Sep 23–Oct 22, Smart Export, R TOU).** Received 932 kWh: 831 kWh in the 9 AM–4 PM window earned
nothing; 101 kWh (4 PM–9 AM) earned $14.55 = 14.41¢/kWh. Delivered 209 kWh (overnight 153, evening peak 24,
daytime 32). Note the *purchase* periods on the bill are 9–5 / 5–9 PM / 9 PM–9 AM, while paid export starts at
4 PM. Effective buy rates (Oct): ~25¢ day, ~73¢ 5–9 PM, ~49¢ overnight. This bill predates the Nov 22 balancer
and pool changes. Biggest bills are occupied winter months (Feb 1,565 kWh / $636, Mar 1,259 kWh / $491), so
Dec–Mar bills are the real test.

**Pool schedule (T2, set Nov 24 in OmniLogic, daily):**

| Pump | Schedule |
|---|---|
| Main filter | 8:30–11:59 AM 2016 rpm · 11:59 AM–2 PM 3008 rpm · 2–4 PM 1504 rpm |
| Edge (infinity booster) | 11 AM–2 PM 2173 rpm |
| Spa | 12–1 PM 1600 rpm |
| All | off 4 PM–8:30 AM |

Pool 51,950 gal incl. surge trough; HydraPure UV max 120 GPM (design flow 144 — bypass unverified), so the
3008 rpm step must stay under ~120 GPM through the UV branch. Watch for a week: water clarity/chlorine (if it
slips, raise 2–4 PM to 2000 or start at 8 AM), edge sheet at 2173 (raise ~200 rpm only if it breaks), System 2
near full by ~4 PM on sunny days (trim edge first, then the 3008 peak). House empty → edge ~1 h at noon.

**Morning snapshot Nov 24, ~5:45 AM HST (Tesla app):** S1 68 % / 0.8 kW, S2 45 % / 0.7 kW, grid 0 on both —
no overnight purchase.

**One-week AC-move check (run 7:30 AM HST Nov 24 from HA hourly statistics, Nov 9–24):**

| | Before move (Nov 10–15 nights) | After (Nov 19–23 nights) |
|---|---|---|
| Bought 5–9 PM | ~13–29 kWh/night (S2 AC) | 0 every night |
| Bought 9 PM–9 AM | ~16–37 kWh/night | 2.9 · 7.4 · 0 · 0 · 0 kWh |
| S2 at dawn | stuck ~6–12 %, running on grid | 19 % (hit reserve) · 19 % · 23 % · 31 % · 42 % |
| S1 at dawn | 7–70 % | 64 % · 17.5 % · 62 % · 65 % · 66 % |
| S1 daily peak | 100 % most days | 100 % every day |

- Before-move nights had S2 AC running 2–5 kW all night; after the move S1's night load is ~0.75 kW
  and S2's ~0.6–0.8 kW (Vacation). Improvements after Nov 22 also include the balancer and pool change,
  so not all of it is the move.
- The two import nights: Nov 19→20 (S2 hit 20 % ~3 AM) and Nov 20→21 (S1 ran ~6.7 kW of AC 5–9 PM,
  then both sides hit reserve ~3 AM). None since Nov 21.
- **No S1 overshoot:** S1 reaches 100 % every day and ends nights at ~62–66 %. No need to move the
  Boardroom back or lower S1's reserve.
- **The "missing" S2 load is the Garage SPAN panel** (pool, garage subpanel, water heater): S2 load =
  span_panel_3 + span_panel_2 within ~0.05 kW day and night. No hidden condenser on S2.
- **New: S1 has ~0.9–1.4 kW of daytime-only load not on its SPAN panel** (S1 load minus
  span_panel; ~0 at night). Cycles like AC — likely a condenser fed from S1's gateway outside SPAN.
  Ask Walter.
- **Pre-cooling and S2:** span_panel_3 stays ~0.4–0.9 kW all day, so solar-tier pre-cooling is not
  loading S2.
- **Nov 23 2–4 PM:** house bought ~8.5 kWh while S2's reserve stayed raised and S1's AC ate its
  surplus — the stale-reserve bug found and fixed that afternoon (section 13). Re-check today's
  2–4 PM window.

**Storm prep retuned (Nov 24, T2):** this morning it asked to set both reserves to 100% because 2 of the
next 3 days had low sun (Wed 72% rain, 0.29"). T2: not a storm. Request declined (balancer was paused by the
pending request; back to "Watching"). Package now asks only for an official alert, 3-day rain ≥ 2.0 in
(`input_number.maui_storm_prep_rain_threshold` set to 2.0), or forecast wind/gusts ≥ 40 mph. Low-sun days no
longer count (`maui_storm_prep_low_sun_days` is unused). Requests now go to T2's iPhone:
`input_text.maui_storm_prep_notify_service` = `notify.mobile_app_temp` (device "Tom_iPhone17"). No official
alert source is configured (no NWS alerts integration). House mode is Suspend on purpose (workers on site).

## 17. Where things stand (handoff, Nov 25 2026)

Start here in a new conversation. Wall Kiosk add-on **1.0.112** installed (CHANGELOG has every release).

- **Wall v2:** owner tabs Home · Rooms · Lights · Climate · Shades · Music · Energy · Alarm · Cameras;
  guest tablets (role per tablet, "This tablet") get Rooms · Wake-up · Cameras for their own suite only.
  Home has house-mode buttons and a Motion row; Energy defaults to the Selling/buying chart.
- **Spotify naming:** "Maui-" playlists → Music screen; "MA-" playlists → wake-up alarm only (prefix hidden).
  The wall server keeps a shared copy of the list (`/api/spotify-playlists`); it refreshes whenever
  Spotify is playing. Guest Bluesounds (Molokini/Beach Guest Bed) are NOT yet visible to Spotify —
  T2 must play to each once from the house Wi-Fi; until then wake-up uses the voice.
- **Wake-up:** `maui_wake.yaml` (Beach, Boardroom, Molokini, Mauka); music ramps 4% → ~32% over ~5 min
  after one good-morning; falls back to voice if Spotify can't reach the speaker or is busy.
- **Energy:** battery balancer on; storm prep only for heavy rain (≥ 2 in / 3 days), 40 mph+ wind or an
  official alert, notifies `notify.mobile_app_temp`. Pool schedule in section 16.
- **Mode:** Suspend while workers are on site — switch back to Vacation after.

**Open:** ~~INSTALL 1.0.113 + `maui_wake.yaml`~~ (done Nov 25); guest-speaker Spotify link (on site); wake-up music test; S1 has ~1–1.4 kW daytime load not on
its SPAN panel (ask Walter); door/motion sensors to install (4 entry, 4 motion — section 10); night look;
Modern Forms fans; next bill (Nov 23–Dec 22) is the first full test of balancer + pool schedule.

## 18. Nov 26 — alarm buttons fixed (1.0.117/118); Beach thermostat offline

- Master wake-up rang at 7:00 AM HST and **Snooze / I'm up did nothing**: the wall server's storm-prep guard
  refused every `script.*` call without the homeowner PIN. Same lock was silently blocking **Leave** and
  **Lights → Scenes**. Fixed with an allowlist (`stormPrepSecurity.ts`): `script.wake_<suite>_snooze|stop`,
  `script.maui_leave`, `scene.wall_*` turn_on, `scene.reload`, and wall scene configs holding only lights/shades.
  Everything else stays PIN-locked (tested). Alarm stopped by hand at 7:19 AM HST.
- **Beach thermostat (climate.beach_room) offline since 11:05 AM HST Nov 25** — no Honeywell updates while
  the other eight report. Last known: set 71°, cooling (set by hand at 9:35 AM Nov 25 during Suspend). The
  automation's 84° can't reach it. Needs someone on site: set it to 84 by hand, check its Wi-Fi in the
  Honeywell app, power-cycle if needed.

## 19. Nov 27 — Marketplace (HACS), pool controller, Forecast.Solar, ocean temperature (1.0.122)

- **HACS is gone in HA 2026.11** — it is built in as **Settings → Marketplace**. The "Get HACS" add-on
  refuses to install on 2026.11 (tried it, then uninstalled it and removed its repository).
- **Pool:** installed **Hayward OmniLogic Local 2.0.2** (cryptk/haomnilogic-local) from Marketplace via
  "Add from link". Setup **can't reach the controller** (`cannot_connect`, port 10444, 10 s timeout) at
  either address UniFi knows:
  - `HaywardOmniLogicMSP0023620343D` (MAC 00:23:62:03:43:d0), wired to USW Pro Max 48 port 2 at 100 Mbps,
    last IP 192.168.1.10 — flapping online/offline for days, **offline since 3:33 AM HST Nov 27**.
  - `HaywardOmniLogicWLTF8F0056F132A`, Wi-Fi on Garage UAP-AC-M-Pro, 192.168.1.145, first seen ~Nov 21, online.
  Needs on-site check of the controller's network (cable/port 2, or which link the Hayward app uses). Once it
  answers, finish setup (Settings → Devices → Add integration → OmniLogic Local, IP + port 10444), then
  delete the broken cloud `omnilogic` entry. Pool/spa temps then show on the Weather tab automatically.
- **Forecast.Solar** (built-in) set up as "Solar forecast": home location, one plane, 15° tilt, azimuth 180
  (south), 21 kWp. Not the real roof — the 70 microinverters are a big south/flat group (~29), smaller east
  and west groups, several shaded — so it is calibrated to the house's real ~21 kW peak and ~110 kWh best
  day. Sensors renamed `sensor.solar_forecast_*` (today, tomorrow, remaining, peak times, power now…).
  Check it against the Envoy for a couple of weeks; adjust kWp if it runs high or low.
- **Ocean temperature:** `packages/maui_ocean.yaml` → `sensor.ocean_temperature` from the Open-Meteo Marine
  API (hourly). The PacIOOS Kalama Beach (Kihei) sensor isn't real-time — last data July 7 2026.
- **Wall 1.0.122:** Weather tab shows Forecast.Solar kWh for today/tomorrow (rough cloud estimate after
  that) and ocean/pool/spa water temperatures in the Now card.
- **Motion list after restart (1.0.123):** the 6:01 AM restart made every motion sensor show "16 min ago" —
  the list used each sensor's live `last_changed`, which a restart resets. It now uses the last off→on in the
  last 3 days of history (refreshed every 2 min), or "now" for a sensor that is on.
- **Balancer made more aggressive (Nov 27, T2's request — don't export unpaid midday solar):**
  `maui_battery_balance.yaml` window 9:00 AM–3:30 PM (was 9:30–2:30), boost +25 points (was +15), max 95%
  (was 80%). Safety resets at 3:30 (end of window), 3:45, 4:15 and 4:40 PM — all well before the 5 PM peak.
- **Base battery reserve 20% → 10% (Nov 27, T2):** frees ~4 kWh per system overnight (the house was buying
  5–6 kWh on bad nights). OK for outages: SPAN sheds non-essential loads, and storm prep fills to 100% before
  real storms. `maui_battery_balance.yaml` base_reserve 10 and boost checks `> 10`.
- **Balancer tracking (1.0.124):** the daily totals were being recorded all along (`total_increasing`
  sensors; ask statistics for `change`/`state`, not `max`). Energy tab → "Battery balance … By day" shows 14
  days: moved, bought while boosting, both systems' charge at 5 PM. So far: Nov 22 moved 2.6 / bought 0.6;
  Nov 23 8.2 / 6.0 (stuck-reserve glitch); Nov 24–26 nothing to move (cloudy, S1 never full); Nov 27 4.0 / 0.3.
- **Balancer chains boosts (Nov 27):** when a boost reaches its target and the full side is still exporting,
  it raises the reserve straight to the next +25 step (logged "System N reached X% … raised to Y%") instead
  of dropping to 10% and waiting ~15 min (10-min cooldown + 5-min tick) for a new boost.
- **Decided Nov 27 — wait a week before a grid top-up:** rates (Oct bill) ~25¢ day, ~49¢ overnight, ~73¢ 5–9 PM.
  Idea: 3–4 PM, charge any system below ~55% from the grid. Est. $10–25/month on top of today's changes (10%
  reserve, aggressive balancer). Check Dec 4: balancer "By day" table + overnight purchases; add it only if the
  house still buys at night.
- **Light renames (Nov 28, T2), device names in HA:** Front Dr Efilm → "Floor 1 Entry Front Door eFilm";
  Lower Efilm → "Floor 1 Entry Lower eFilm"; Entry Chandelier → "Floor 1 Entry Flowers"; Upstairs Hall Upper
  Efilm → "Floor 1 Entry Upper eFilm" and moved to area Floor 1 Entry (entity id unchanged, so the Wall still
  groups it under Entry & stairs). Noticed, not changed: kitchen countertop names look swapped vs entity ids
  (`..._lower_countertop` is named "Upper Coutertop", `..._upper_countertop` is "Backsplash").
- **Nov 30 — repair "unknown action notify.mobile_app_tom"** on Maui Dew Point Setpoint Conflict: the repo's
  `maui_dewpoint_package.yaml` already uses `notify.mobile_app_temp` (fixed Nov 13) but HA still runs an older
  copy. `maui_thermostat_control_health.yaml` also still said `mobile_app_tom` — fixed in the repo.
  INSTALL both packages into HA (no HA browser access from this session on Nov 30).
- **Nov 30 — quieter music (T2: "11 is plenty loud"):** Wall 1.0.129 starts music at ≤6% (rooms above 10% are
  turned down at start). `maui_wake.yaml`: voice greeting 0.2 → 0.08, music ramp 2% → max 10% over 5 min (was
  4% → 32%), voice-only fallback 0.25 → 0.10 — all three suites with speakers. INSTALL maui_wake.yaml (with the
  two notify fixes above) when HA access is back.
- **Installed Nov 30 11:45 AM HST (via Chrome):** maui_wake.yaml, maui_dewpoint_package.yaml,
  maui_thermostat_control_health.yaml at main c3137b6 (config valid, reloaded); Wall 1.0.129 running. The two
  "notify.mobile_app_tom…" repairs are stale — both automations now use `notify.mobile_app_temp`; they clear
  on the next HA restart.
- **Nov 30 — radio for guest rooms (1.0.130 + maui_wake.yaml):** Spotify is one account, so guest rooms/alarms
  using T2's playlists clash with each other and with T2. Guests now get commercial-free internet radio,
  played straight on each room's Bluesound: Mana'o Radio (https://kmno.streamguys1.com/live), Radio Paradise
  (http://stream.radioparadise.com/mp3-192), RP Mellow (…/mellow-192), SomaFM Groove Salad
  (https://ice2.somafm.com/groovesalad-128-mp3) — all tested on the Beach speaker. Wake-up: a stream address
  in input_text.wake_<suite>_playlist plays on the bedroom speaker; spotify: URIs work as before (Master).
  Bluetooth help removed (Powernodes in the data room are out of range). Spotify Family (≈$21.99/mo vs
  $12.99) remains the option if guests want T2's playlists.
- **Nov 30 (1.0.131):** lights turned on from the Wall come on at 40% (dimmables; on/off lights just on) —
  `lib/lightOn.ts` + `turnLightsOn.ts`, used by room switches, All on, Lights rooms/groups and the house map.
  Lutron keypads/app still use their own levels (set in Lutron). Wake-up music picker wraps; station short names.
- **Nov 30 — door-open AC pause BUILT (`maui_door_ac.yaml`):** door open 3 min → that room's AC off (mode
  remembered in input_text.maui_door_paused_modes); closed 2 min → restored. Doors (alarm zones, T2 confirmed
  by opening them): Bar slider 6 → climate.bar; Boardroom slider 12 + lift-up wall 19 → climate.boardroom;
  Beach (Bed 2) slider 9 → climate.beach_room; Great Room 18 / Kitchen 17 → climate.atrium + climate.kitchen.
  Molokini slider: sensor to be added. `maui_solar_aware_climate.yaml` (UI automation id 1781981986844) now
  skips thermostats in `sensor.maui_door_paused_climates`; JSON pushed from ha-config/generated/.
  Owner switch input_boolean.maui_door_pause_enabled (turned on at install). Wall 1.0.132 map/climate.
- **Nov 30 — Spotify 500s fixed (1.0.133 + maui_wake.yaml):** HA log `SpotifyNotFoundError: v1/me/player/play`
  = play sent before the Bluesound woke as Spotify's active device (fixed 2.5–3 s wait). Wall now polls the
  Spotify entity's `source` (≤10 s) then plays, retries once; wake-up uses wait_template (12 s).
  Spotify Connect devices seen at 4:58 PM: Back Yard, Beach Guest Bed, Master Bed, Master Sitting Room.
- **Dec 2 (1.0.134):** eFilm lights (name contains "eFilm") turn on at 100% from the Wall — part-on leaves the
  glass cloudy. Everything else still comes on at 40%.
- **Dec 4 — Bamboo light (Entry):** Enbrighten 1-Outlet Micro Plug (Matter, Wi-Fi, "enbrighten-2265"), added by T2
  as switch.floor_1_entry_bamboo; shown as light.floor_1_entry_bamboo via Switch-as-X so it is in the Wall's
  Entry & stairs lights. `maui_bamboo.yaml`: on at sunset; off after 9 PM once kitchen/sitting x2/bar/stairs
  motion has been quiet 30 min; failsafe off 1 AM. The plug also reports power/energy.
- **Dec 4 — night lights off (`maui_night_off.yaml`):** 1–5 AM, every 5 min. Great room/kitchen (zone 2),
  bar (USL bar) and entry/stairs/halls/elevator (UP Sense stairs) go off when their own motion is quiet 15 min;
  powder/pantry/mudroom/utility/outside go off when all indoor motion is quiet 15 min. Bedroom suites (incl.
  Master) untouched until guest-room motion sensors (new UniFi, like BBQ/Bar — T2 installing Dec 4) are added.
  eFilm lights are in the entry/stairs group and go off at night — off = privacy (frosted), T2 confirmed.
- **Dec 5 — Modern Forms fans added** (built-in `modern_forms`, local Wi-Fi): fan.beach_fan (192.168.1.146),
  fan.master_bed_fan (.125), fan.boardroom_fan (.45), fan.master_sitting_fan (.150). Devices renamed Beach /
  Master Bed / Boardroom / Master Sitting. Molokini and Mauka fans not seen on the network. Not yet on the Wall.
- **Dec 5 (1.0.135):** fan controls on room screens (RoomDef.fan). Two new USL Motion sensors (Beach, Molokini —
  T2) adopted Dec 4 but HA shows no motion entity yet (Protect setup not finished: no motion/tamper/sensitivity
  entities). Once they report: add to Recent motion (automatic), night-off for those suites, and Molokini door AC.
- **Dec 5 — dew-point warning clears itself:** Beach was set to 65° at 3:21 PM (dew point 67.5°) then switched
  off at 3:23, but the warning stayed. Phone push now carries a tag; new automation
  `maui_dewpoint_setpoint_conflict_cleared` dismisses the HA notification and clears the phone notice when the
  unit goes off or back to ≥ dew point. (Mauka at 67° was still a live conflict at 3:26.)
- **Dec 8 — System 2 daytime top-up + water heater schedule.** Since Dec 4 System 2 uses 84–124 kWh/day
  (System 1 50–83) on 31–42 kWh of solar, never charges above ~16%, and buys 5–29 kWh/day at the 5–9 PM
  rate; the balancer never starts because System 1 is never full/exporting. Added to the balancer:
  `input_boolean.maui_s2_topup_enabled` + `input_number.maui_s2_topup_target` (80%) hold System 2's
  reserve at the target 9 AM–3:30 PM so it charges at the daytime rate; existing 3:30/3:45/4:15/4:40
  resets return it to 10%. New `maui_water_heater.yaml`: electric backup element (SPAN "Main House Solar
  Water Heater", System 1 side) only 1–4 PM; helper off = always on. Recorder now keeps that circuit's
  energy (needs a restart).
- **Dec 9 — pool controller online + Pool screen.** Controller back on the network (192.168.1.10) at 3:31 AM;
  OmniLogic Local set up (port 10444), 107 entities `*.back_yard_omnilogic_*`. Wall 1.0.139 adds an owner
  "Pool" tab (`components/v2/PoolScreen.tsx`, logic in `lib/pool.ts`). Old cloud `omnilogic` entry still in
  setup_error — delete once T2 OKs. Water heater: Intermatic timer now element ON 2 PM / OFF 5 PM (was ON 7:30 PM,
  no OFF tripper = on all the time); Grundfos ALPHA recirc 5:30–10:30 AM + 5–10 PM, 108→117°F. HA water-heater
  schedule helper turned off (SPAN refuses unauthenticated control).
- **Dec 9 — pre-cooling + battery first.** Owners matrix pre-cool deepened (master/sitting good 75, strong/excellent
  74; rest good 77, strong 76, excellent 75; dew floor still applies). Solar-aware climate now uses the Fair row instead
  of Good/Strong/Excellent while the System 2 top-up runs and System 2 < 50% (`battery_first`). Auto Presence no longer
  goes to Vacation while T2's phone is home.
- **Dec 9 — night path lights 10 PM–6 AM.** UI automation "Night Motion - Sitting" (id 1773363010744,
  blueprint night_motion_lights.yaml, binary_sensor.usl_motion_sitting → light.sitting_lights at 20% for 5 min)
  window changed from midnight–7 AM to 10 PM–6 AM. Slider nudges count bedroom sliders only (zones 9, 12, 19).
- **Dec 9 — guest-room motion sensors live.** `binary_sensor.usl_beach_motion`, `usl_molokini_motion`,
  `usl_motion_mauka_motion` (tested by T2 3:47–3:51 PM). Night-off now turns off the Beach (bedroom_2),
  Molokini (bedroom_4) and Mauka (bedroom_5) suites after 30 quiet minutes; Auto Presence counts them; Wall
  labels them Beach / Molokini / Mauka. Kitchen night light (island pendants 20%, zone 2, 10 PM–6 AM) and BBQ path
  (after dark, camera keeps on, manual lights left alone; old `automation.bbq_path` disabled) added.
- **Dec 9 — missing outside lights.** Lutron color niches were switches: Switch-as-X made
  `light.floor_1_exterior_floor_1_exterior_color_niche_right/_left` (left was `switch.floor_1_exterior_zone_12`).
  Wall 1.0.151 groups them as "Color niches"; the Maui island light (`light.floor_1_equipment_utility_…_maui_island_lts`)
  as "Maui island"; gable lights = "Entry lanai". Mixed-up Lutron ids handled in `LIGHT_FIXUPS` (houseMap.ts).
- **Dec 10 — Bar/Molokini thermostats swapped back.** Wall displays (T2, 5:03 AM): Molokini 77° = `climate.bar`
  (Honeywell name "Molokini"), Bar 74° = `climate.maui_bar` ("Maui-Bar"). Swapped every reference in door-AC pause,
  solar-aware climate (YAML + generated JSON + live automation), and the Wall (climateZones, houseMap, roomsCatalog).

## 2026-12-10 — Fan reset to Auto
- New `ha-config/maui_fan_reset.yaml`: at 5 PM and 10 PM any thermostat whose fan is not Auto is set back to Auto (fan "On" runs even with the system Off, and no automation touched the fan switch).
- Fan reset installed (Mākena 9 thermostats only — the Honeywell account also has other houses, e.g. climate.master_bed with fan On). Wall 1.0.155 installed (Energy on guest tablets).
- Dec 10 check: water heater circuit ~3 Wh/h overnight (bursts gone; ~0.5 kWh since the timer fix vs 10–12 kWh/day). System 2 top-up Dec 9: 9% → 70% by 3 PM; 5–9 PM import 0.2 kWh; midnight–6 AM import ~0.02 kWh (was ~8.6). Pool subpanel: ~155 W with all OmniLogic equipment off; an extra ~180 W 1–6 AM not from OmniLogic. Individual SPAN circuits (AC condensers) aren't recorded, so the kitchen-AC 150 W question can't be checked from history.
- Guest AC floor (`maui_guest_ac_floor.yaml`, Wall 1.0.156): guest suites (Beach, Boardroom, Molokini = climate.bar, Mauka) can't be set below max(72°F, dew-point floor) from any device; HA raises it ~20 s after a change (rechecks first), plus a 5-minute sweep. Guest tablet minimum follows the same floor.
- Night path settings (`maui_night_path_settings.yaml`, Wall 1.0.157): input_boolean.maui_night_path_{beach,molokini,mauka,master} + input_datetime.maui_night_path_start/end (shared). Beach/Molokini/Mauka package automations and the live UI automation "Night Motion - Sitting" (1773363010744, master) check them. Switch on each suite's Wall panel; times in owner Settings.
- Dec 11: UniFi door sensor on the Mauka door (device renamed "USL Mauka Door", binary_sensor.usl_mauka_door_contact). Wired into door-open AC pause (→ climate.upper_mauka), the slider nudge count and the house map (Wall 1.0.158).
- **Dec 12 — cloudy-day top-up.** Dec 11's cloudy afternoon left System 2 at 51% (top-up) and System 1 at 40% max; both nearly empty by 9 PM → ~3.4 kWh bought 7–9 PM and ~20 kWh overnight. Added to `maui_battery_balance.yaml`: at 12:30 PM, System 1 < `input_number.maui_cloudy_day_soc` (50%) sets `input_boolean.maui_cloudy_day`; then until 3:30 PM System 1's reserve is held at `input_number.maui_s1_topup_target` (80%) and System 2's top-up target becomes 95%. Switch: `input_boolean.maui_cloudy_topup_enabled`. Existing resets unchanged. Plain-language write-up: `docs/battery-topups.md`. Solar forecast not used (reads ~1/3 of real production).
- Dec 16: "Chefs arrive" scene (scene.chefs_arrive, id wall_chefs_arrive) had been saved with the Wall's whole-house capture: 14 lights on, 92 off, 12 shades. Re-saved as the 17 lights on at 06:15 (on only). Wall 1.0.161: scene saving now defaults to "only the lights that are on now"; full snapshot is an option. Next: UniFi Access integration (needs T2's API token) so Jackie unlocking the mudroom door can run Chefs arrive.
- Dec 16: UniFi Access integration added by T2 (token: Locations Edit, Device/System Log View, rest None). Mudroom door hub entities: event.floor_1_mudroom_mud_room_door_hub_access (access_granted/denied, actor), _doorbell, binary_sensor/button unlock; switch.unifi_access_lockdown/evacuation (keep off the Wall). New `maui_chefs_arrive.yaml` (installed): Jackie granted at mudroom door → scene.chefs_arrive, at most once per 30 min, only sunset–sunrise (sun.sun below_horizon). Not yet confirmed with a real unlock (her 5:42–6:17 unlocks were before the integration).
- Dec 16: Luxor (FX Luminaire) controller lxtwo-6577 @ 192.168.1.161 answers its local JSON API (POST, no auth). `maui_luxor.yaml` (installed, read-only): sensor.luxor_groups / _themes / _colors / _controller with lists as attributes, hourly. 21 groups (S Front, L Yard Edge Odd/Even, House Wall wash, Palm1–5, Steps, Mid/Far/Hot tub, N Side Yard, N side wall/path, Uplight bhd wall, Front steps/gate/drive/beds), 5 themes (Normal, Seahawks, New vacation, Christmas26, Christmas262), 15 colour slots (hue/sat).
- Dec 16 (later): `maui_luxor.yaml` now controls the Luxor: light.luxor_<group> ×21 (on/off + brightness → IlluminateGroup.json {GroupNumber, Intensity 0–100}), switch.luxor_theme_<name> ×5 (IlluminateTheme.json {ThemeIndex, OnOff}), via script.luxor_set_group / luxor_set_theme (rest_command; needed one HA restart). Groups/themes re-read every 60 s. Colours not changed from HA. Tested Palm1 30% → on/off OK. The controller sometimes refuses a connection at startup (several requests at once); it recovers on the next poll. Wall 1.0.162: Lights → Yard tab; scene capture includes Luxor lights/themes. Luxor groups can be used in path automations and scenes like any HA light.
- Dec 16: `maui_drive_lights.yaml` (installed): after dark, Garage G5 PTZ person detected → Luxor Front drive (group 20) to white (colour slot 3) at 100%; 5 min after the camera stops seeing a person it restores the saved colour/intensity (input_text.maui_drive_saved; also restored after an HA restart). New rest_command.luxor_group_color (GroupListEdit.json {Name, GroupNumber, Color}) — tested 6→3→6 with the lights off. The controller occasionally ignores a request if another arrives at the same moment.
- Dec 16 (update): drive lights now trigger on G6 Pro Entry person, Garage G5 PTZ person or vehicle (after dark); Front steps (18), Front gate (19), Front drive (20) → white 90%, restore each saved colour/intensity 5 min after the last sighting. Save/restore templates checked against live data. Cars to the neighbour drive may trigger it (OK per T2); fix with a Protect vehicle zone on the G5 PTZ.
- Dec 16: added CLAUDE.md at the repo root: how parallel Claude sessions stay in step (pull first, commit everything installed, log here, version-bump rule, one-at-a-time restarts) and T2's standing limits.
- Dec 16: Remootio gate controller found at 192.168.1.129 (local WebSocket API on 8080 answers; status sensor fitted; UniFi had it only as a disabled tracker, device_tracker.remootio). Custom integration rowds15/remootio v2.7.6 committed to `ha-config/custom_components/remootio/` (pinned commit in that folder's README; T2 approved) and copied to `/homeassistant/custom_components/remootio/` via File editor; byte-for-byte match, config check valid. HA restarted ~10:36 AM HST to load it (before CLAUDE.md's restart rule existed); came back RUNNING, only the usual stale entries (TVs, printers, DoorBird, old router) not loaded. Not yet configured: T2 to add it under Devices & services with host 192.168.1.129 and the API keys from the Remootio app (keys stay in HA only). Gives a cover entity (open/closed), toggle button, last opened/closed and open-count sensors. To do: UniFi DHCP reservation for .129; entity ids to log once set up.
- Dec 16 (later): Remootio moved to UniFi fixed IP 192.168.1.211 (T2) and configured in HA by T2 with its API keys; entry "Remootio Garage Door" loaded. Entities: cover.car_gate_remootio_garage_door_channel_1 (garage, reads closed), button.car_gate_remootio_garage_door_toggle_channel_1 / _channel_2, sensor.car_gate_remootio_garage_door_operation_count_channel_1, _last_opened_channel_1, _last_closed_channel_1. Status confirmed live. Tested 3:19 PM: T2 pressed toggle channel 1 → gate opened, HA showed open at 3:19:15 with last_opened + count 1 updated. Gate auto-closes on its own timer: HA showed closed at 3:20:34 (~80 s open). Open + Close from HA tested by T2: open 3:21:38, closed 3:22:09 (31 s, before the auto-close). Fully working. Not on the Wall.
- Dec 16: `maui_gate_alert.yaml` (installed, automations reloaded, config valid; not yet triggered for real): car gate (cover.car_gate_remootio_garage_door_channel_1) auto-closes after ~80 s, so open longer = problem. Day: one time-sensitive push at 5 min open. Night (sun below horizon): critical push at 3 min, repeated every 10 min while open. Push cleared when it closes (tag maui_gate_left_open). automation.maui_gate_alert_car_gate_left_open, automation.maui_gate_alert_clear_when_closed. Notify: notify.mobile_app_temp.
- Dec 16: `maui_gate_auto_open.yaml` (installed; input_boolean + automations reloaded, config valid; switched on; not yet tested on a real arrival): T2's phone (device_tracker.temp) enters home zone after 10+ min away with last away fix 500 m+ out → HA requests a location update every 10 s for up to ~3 min; opens cover.car_gate_remootio_garage_door_channel_1 (if closed) on two fixes in a row within 75 m of the gate point (accuracy ≤ 40 m) or phone on Gonzomatic Wi-Fi; drive-by → no open + passive note with closest distance. Gate point = home-zone centre for now (replace with the real gate position). Off switch input_boolean.maui_gate_auto_open; automation.maui_gate_auto_open_t2_arriving. History: zone entry fires at ~190 m, phone otherwise reports only every 2–3 min.
- Dec 16 (later): gate auto-open now uses the real gate point (T2: ~150 ft from house centre toward E/SE → 20.664674, -156.440731) and a 50 m radius (was home-zone centre, 75 m). Installed, config valid, automations reloaded.
- Dec 16 (later): gate auto-open gate point set to T2's exact coordinates 20.664642, -156.440666 (~76 m / 250 ft from house centre 20.664706, -156.441395; previous estimate was 8 m off). Installed, config valid, automations reloaded.
- Dec 16 (first real arrival, 4:58 PM): auto-open did not run — condition failed because device_tracker.temp from_state.last_changed read 4:55:55 PM though the phone had been away since 4:02 (recorder history). Gate was already "open" in HA anyway (opened 4:40:46 PM while T2 was 2.7 km away; left-open alert sent 4:45:46; still open at 5:00). Fix (installed, reloaded): new input_datetime.maui_t2_left_home set by automation.maui_gate_auto_open_record_when_t2_leaves; the 10-minute away check now uses it.
- Dec 16 (6:13 PM): Maui-modified Remootio integration + `maui_gate_access.yaml` + updated `maui_gate_alert.yaml` installed (live files checked against the previous commits first; config valid; HA restarted with T2's OK). New: sensor.car_gate_remootio_garage_door_last_opened_by (raw source), sensor.car_gate_opened_by (names via KEY_NAMES; only key 0 = T2 so far, assumed — T2 to send the app's key list), action remootio.keep_open, script.car_gate_keep_open (default 30 min), cover attribute held_open; bus event remootio_event. Left-open alert skips while held_open and names who opened it. Loaded OK after restart; not yet tested with a real opening. T2 to confirm the Remootio API is enabled "with logging".
- Dec 16 (6:20 PM) Luxor check (T2: "scene did nothing" from the HA app): HA → controller works (rest_command.luxor_group returns Status 0; sensors polling OK). No Luxor call reached HA in the last 3 h (no script.luxor_set_theme runs ever; logbook shows only Lutron + pool lights from T2's app at 6:05–6:07). HA scenes (sunset, entertain_evening, chefs_arrive) contain no Luxor entities. All Luxor groups/themes off at 6:20 PM.
- Dec 16 (6:25 PM): Luxor themes "did nothing" from the Wall (Lights → Yard): the Wall proxy (stormPrepSecurity.ts) treated switch.luxor_theme_* as protected non-lighting switches, so taps never reached HA (no script.luxor_set_theme runs). Allowed /^switch\.luxor_theme_[a-z0-9_]+$/ like the pool switches (+ test). Wall 1.0.163. Luxor group lights (light.*) were never blocked. Needs install of 1.0.163 (two HA reboots).
- Dec 16 (6:22 PM): Wall 1.0.163 installed without any HA restart: Supervisor store reload (/store/reload) made the update visible, then /store/addons/cdb40e8c_wall_kiosk/update; add-on running 1.0.163. Verified through the Wall proxy (LAN :8099 /api/ha/call → switch.luxor_theme_christmas262 turn_on → 200, script.luxor_set_theme ran). Christmas262 theme on since 6:20 PM (turned on by Claude via HA at T2's request). Note for future Wall installs: try a store reload before rebooting HA.
- Dec 17 (6:10 AM): drive lights only turned Front steps white (T2 test 6:02 AM): the white loop ran inside the automation (mode restart) and a second camera sighting 1 s later restarted it after group 18; the rerun skipped the loop because colours were already saved, so Front gate/drive stayed off. Fix in `maui_drive_lights.yaml`: new script.maui_drive_white (mode single) started with script.turn_on on every sighting, so it always finishes all three groups; script.maui_drive_restore waits for it to finish first.
- Dec 17 (6:09 AM): drive-lights fix installed (scripts + automations reloaded, config valid). Tested: script.maui_drive_white called twice 1 s apart → all three groups white 3/90 (second call ignored, not cut); script.maui_drive_restore → back to 18:5/0, 19:4/0, 20:6/0. The reload cancelled the 6:02 run, so restore was run by hand first.
- Dec 17 (6:18 AM): night path lights now run until the later of their end time and sunrise (T2: 6 AM end while still dark; sunrise 6:56 today). Time condition → or[time after start, time before end, sun before sunrise]. Packages (installed, config valid, reloaded): `maui_beach_mauka_night_paths.yaml` (Beach, Mauka), `maui_molokini_night_path.yaml`, `maui_kitchen_night.yaml` (22:00/06:00 fixed). UI automations edited in HA (not in repo; ids): automation.stairs_on_at_night_from_motion (1773286027555, was time 22:00–06:00), automation.pub_night_path (1773372162170, was 22:00–06:00), automation.sitting_room_late_night (1773363010744, was input_datetime start–end). Tested with test_condition at 6:18 AM: all seven true. BBQ path and drive lights already used sun.
- Dec 17 (6:40 AM): Wall 1.0.164 — Motion row/list: history re-read on screen wake (visibilitychange/focus) and ~1.5 s after any sensor turns on/off (stairs showed "24 min ago" for 6:20 motion: the 2-min timer pauses while the tablet sleeps); door sensors (device_class door/garage_door, minus maui_door_open_* templates and the Access hub) listed with motion ("Opened N min ago", "Open"); the UA G3 Pro reader camera motion (binary_sensor.mud_room_door_hub_entry_motion, no reports in 3 days) excluded. Real mudroom door = binary_sensor.makena_alarm_zone_11 (47 openings in 3 days). Tests: ha-yaml 151 pass, api-server 19 pass, typecheck OK.
- Dec 17 (6:33 AM): Wall 1.0.164 installed (store reload + update, no HA restart); add-on running 1.0.164 and serving the new bundle (checked for the new door/Access-hub code). Tablets pick it up on their next reload.
- Dec 17 (3:35 PM): UI automation cleanup (T2: "only keep 5"). Deleted 6 broken UI automations (old phone notify.mobile_app_toms_iphone_17_pro_max / missing zone.makena_house / garage cover no longer in HA): Notice Mākena, Phone leaves home, Tom home notifications, Arrived MI, Garage open notice, Garage Closed Notice — configs backed up in `docs/backups/deleted-ui-automations-2026-12-17.json`. Kept + fixed automation.udm_pro_temperature_warning (UI, id 1779032012438): trigger entity → sensor.makena_beach_dream_machine_pro_makena_beach_dream_machine_pro_cpu_temperature (old id no longer existed; reads ~125°F vs 127.4°F threshold), notify → notify.mobile_app_temp. Cleared two stale repair notices (dew point conflict → notify.mobile_app_tom, auto presence 2 → notify.mobile_app_tom_iphone17_temp; both automations already use mobile_app_temp). Remaining repairs: UniFi RTSP disabled, one Supervisor notice.
- Dec 17 (3:36 PM): automation.udm_pro_temperature_warning threshold raised 127.4°F → 158°F (70°C) at T2's OK (CPU normally ~125°F; old limit would false-alarm). Message now includes the current reading and "check fan and ventilation". UI automation, saved in HA.
- Dec 17 (3:40 PM): `maui_rack_temp.yaml` (installed, config valid, automations reloaded; not yet triggered): automation.maui_rack_temp_equipment_closet_too_warm — rack air (UP Sense "Equipment closet", entity sensor.pool_double_sliders_temperature, ~82°F now) above 95°F for 15 min → time-sensitive push to notify.mobile_app_temp with rack + router CPU temps, repeats hourly while above 95°F (max 24), clears below 95°F (re-arm at 93°F).
- Dec 17 (3:50 PM): `ha-config/snapshot/` added — byte-for-byte copies (FNV-checked) of the box's configuration.yaml, automations.yaml (16 UI automations), scripts.yaml, scenes.yaml and 3 ESPHome configs (secrets redacted in the browser before export), via Downloads on minimaui. HA remains source of truth. Verified the latest cloud backup decrypts with the box's current backup key (backup/can_decrypt_on_download). Found: "Maui Manual Setpoint Hold" appears 3× in automations.yaml (2 with duplicate id) — not changed.
- Dec 17 (3:56 PM): deleted the two old "Maui Manual Setpoint Hold" copies (UI id maui_manual_setpoint_hold, entity automation.maui_manual_setpoint_hold_2, off since July 18) at T2's OK; current automation.maui_manual_setpoint_hold (id 1784393891358) untouched. Snapshot updated to match (14 UI automations; FNV-checked against the box).
- Dec 17 (8:30 PM): gate auto-open did not open on T2's arrival. Run started 8:30:26 (zone entry at ~195 m from gate, away since 5:56) and sent request_location_update every 10 s (15+ times), but the phone sent no new location after 8:30:26 and never joined Wi-Fi in HA, so it never confirmed "at the gate". Likely iOS ignoring background location requests (phone battery was low earlier; Low Power Mode?). T2 opened it with his Remootio key at 8:31:59 — sensor.car_gate_opened_by showed "T2" (key-number mapping working). Earlier 3:16 PM arrival worked. Fix options discussed: BLE beacon at the gate; fallback actionable "Open gate?" push.
- Dec 18 (4:05 PM): Molokini door sensor (UniFi USL, added by T2 3:49 PM) — renamed in HA: binary_sensor.usl_entry_contact → binary_sensor.usl_molokini_door_contact (+ _battery, _tamper). Wired into `maui_door_ac.yaml` (new binary_sensor.maui_door_open_molokini → climate.bar = Molokini; 3 min open → AC off, 2 min closed → back), `maui_slider_nudge.yaml` (bedroom sliders count), Wall 1.0.165 house map (Molokini door shows state). Tests 151 pass, typecheck OK.
- Dec 18 (4:10 PM): Molokini door changes installed — packages door_ac + slider_nudge (live checked against previous commit, config valid, template + automation reload); binary_sensor.maui_door_open_molokini = off (unknown for ~2 min after reload, then off — the delay_off on a new template). Wall 1.0.165 installed via store reload (no HA restart). Not yet tested with a real door opening.
- Dec 18 (4:35 PM): Overview dashboard reworked (T2): Home redone (energy now tiles, car gate open/close + opened by + auto-open, router CPU + rack air, night-path switches/times, weather, palm lights, 65" OLED; removed iPhone battery/location, duplicate Tesla cards, old Dream Machine graph, stair triggers graph). New tabs Energy (whole house + System 1/2 detail, power + charge graphs, energy automations, big loads, logbook), Night (paths, all night automations w/ last run, Luxor themes, 12 h graph + logbook, mornings), Gate (control, opened by, keep open, automations, 48 h graph + log), Network (CPU/case/rack tiles, 48 h + 7 day graphs, alerts). Battery Balance and AC Circuit Test tabs unchanged. No header toggles; Powerwall reserve/storm watch shown read-only. Config: ha-config/dashboards/overview.json (previous: overview-backup-2026-12-18.json). Other dashboards (Garage Controls, Map, Night Automations, TV) untouched.
- Dec 18 (4:30 PM): `maui_span_summary.yaml` (installed, config valid, template reload): sensor.maui_span_energy_snapshots saves every SPAN circuit net-energy meter (63 circuits; 0.1 kWh units) hourly + on start/reload, keeps 25 h (~14 KB attributes). Energy tab: "Big loads — now" replaced by two markdown cards — "Biggest loads — now (SPAN)" (top 12 circuits by live W + total) and "Biggest loads — last 24 h (SPAN)" (top 12 by kWh since the oldest snapshot; fills to 24 h by Dec 19). Templates rendered and checked in HA before saving the dashboard.
- Dec 18 (4:33 PM): deleted the old "Night Automations" dashboard (stairs + sitting tiles/graphs only; config backed up in ha-config/dashboards/night-automations-dashboard-deleted-2026-12-18.json) at T2's request. Night tab gained brightness sliders for stair, sitting, pub and BBQ path lights. Remaining dashboards: Overview, Map, Garage Controls, TV.
- Dec 18 (10:48 AM arrival, checked 4:35 PM): auto-open run started 10:48:04 (zone entry, 110–136 m); phone then sent nothing for 2 min (10:48:05 → 10:50:08) despite location requests every 10 s; T2 opened the gate himself with his key at 10:49:03; HA first saw Wi-Fi (Gonzomatic) + 39 m at 10:50:08 and confirmed at 10:50:18, but the gate was already open, so no command (it auto-closed 10:50:23). Same root cause as Dec 17 8:30 PM: the iPhone app does not answer background location requests promptly. HA app SSID only updates when the app reports. Options: UniFi Wi-Fi presence for T2 phone (UniFi trackers for iPhones exist but disabled/unidentified), BLE beacon + ESP32 at gate.
- Dec 18 (4:45 PM): gate auto-open now accepts either house Wi-Fi as "home" (Gonzomatic or MainHouseIOT) — T2's iPhone was on MainHouseIOT (sensor.temp_ssid), which the Wi-Fi check missed. Installed, config valid, automations reloaded. UniFi: T2 phone at 192.168.1.121 not visible in his UniFi client list yet (no HA unifi tracker has that IP; 81 of 223 unifi trackers enabled).
- Dec 18 (4:50 PM): T2 iPhone UniFi tracker enabled + renamed: device_tracker.iphone_27 (unifi, MAC 12:52:80:74:11:5a, private address "Fixed" on Gonzomatic) → device_tracker.t2_iphone_wifi "T2 iPhone (UniFi Wi-Fi)"; device renamed "T2 iPhone". Reads home / 192.168.1.121 / Gonzomatic. Gate auto-open: new trigger (id wifi) when it goes not_home → home (runs if the app has not already started a check; skipped if the app has said home for 5+ min), and UniFi "home" now counts as on house Wi-Fi in the confirmation loop. Installed, config valid, automations reloaded; not yet tested on a real arrival. Note: UniFi marks the phone away ~5 min after it leaves Wi-Fi.
- Dec 19: `maui_room_ac_energy.yaml` (installed, no restart needed): per guest suite (beach→climate.beach_room, molokini→climate.bar, mauka→climate.upper_mauka, boardroom→climate.boardroom) binary_sensor.<room>_ac_cooling (hvac_action cooling); an automation adds a minute to input_number.maui_ac_hours_today_/month_<room> each minute it's cooling, midnight rolls today→yesterday (month resets on the 1st); sensor.<room>_ac_energy_/cost_today|yesterday|this_month = hours × input_number.maui_ac_kw_<room> × input_number.maui_ac_cost_per_kwh ($0.42, Maui Electric 2025 residential average). kW from the Nov 22 circuit test: Beach 1.3, Molokini (climate.bar) 1.3, Mauka 0.8, Boardroom 2.4 (full-load, so estimates lean high). SPAN can't meter these separately (shared AC circuits); recorded copies of the 4 AC circuits added (sensor.upstairs_ac_subpanel_power etc.) to refine kW later. Note: the Nov 22 test labelled climate.maui_bar 'Molokini' but current files use climate.bar = Molokini (thermostat swap) — confirm. Wall 1.0.166: Energy → Guest room AC card (owners only).
- Dec 19: Molokini/Beach ceiling fans were swapped in HA (T2 in Molokini: fan.molokini_fan did nothing, fan.beach_fan ran his fan). Swapped in the entity/device registry: Modern Forms device dc82d618… (was "Beach") is now "Molokini" with fan.molokini_fan etc.; device f7a9af53… (was "Molokini") is now "Beach" with fan.beach_fan etc. Wall config unchanged (it uses fan.molokini_fan / fan.beach_fan). Beach not yet confirmed in the room. Mauka fan (fan.mauka_fan) does not run the Molokini fan.
- Dec 21: presence. person.tom now follows device_tracker.temp (GPS) + device_tracker.t2_iphone_wifi (UniFi); other phones show only as generic "iPhone"/"Samsung" in UniFi, so T2 to rename them in UniFi (by person) before adding people. New `maui_presence.yaml` (installed, template reload): sensor.people_home (count, names, recently_seen_by_camera <3 h) and trigger sensor sensor.last_recognised_face fed by a local-only webhook /api/webhook/maui_protect_face_0cd4fc7e014611b1 for UniFi Protect Alarm Manager face-recognition alarms named "HA face: <Name>" (HA Protect integration gives no face names). Name parsing tested with a sample payload; real Protect payload not yet seen (raw attribute keeps it).
- Dec 21: Wall 1.0.167: Energy screen sub-tabs for owners (Power | Guest room AC); the AC table was overlapping the power view.
- Dec 21: Wall 1.0.168: Energy layout no longer overlaps on short screens (scrolls; chart min height; Powerwall card keeps both systems).
- Dec 21: Wall 1.0.169: Energy "Totals" sub-tab holds the five tiles; Power tab is just the flow, chart and Powerwalls.
- Dec 21: maui_presence.yaml: face name now taken from the face Protect matched (alarm.triggers[0].group.name), not the alarm name. First real events showed the Chef Jackie and Cathy alarms firing for Emily (blank extra face condition). Installed, config valid, parse tested.
- Dec 21: Wall 1.0.170: Home screen "Who's here" (Now 10 min / Today 24 h) from sensor.last_recognised_face last_seen + person.* home. whosHere.test added to pnpm test.
- Dec 21: maui_plates.yaml (new): phone alert to notify.mobile_app_temp for any licence plate Protect reads (event.*_vehicle license_plate), same plate max once per 15 min; names list (LNY913 = Cathy & Greg's rental Jeep); sensor.last_vehicle_plate. Also re-installed maui_presence.yaml (earlier save silently failed: File editor save needs urlencoded form, not multipart). Both installed, config valid, automation on.
- Dec 21: maui_plates.yaml: LLM795 = Tom's car. Installed.
- Dec 21: maui_plates.yaml: LLA706 (and misreads LA706, LEA706) = Ellen's BMW. Installed.
- Dec 21: maui_plates.yaml: 353G = Tom's Jeep (partial read). Installed.
- Dec 21: maui_plates.yaml: LLM795 and 353G both = Tom's Jeep; 15-min repeat limit now per named car (so two misreads of one car = one alert). Installed, config valid.
- Dec 21: maui_plates.yaml: LGZ456 / LGZ546 (cameras read the latter) = Mark's truck. Installed.
- Dec 21: maui_gate_auto_open.yaml: 'left home' time (input_datetime.maui_t2_left_home) now counts from when the phone left the house Wi-Fi (sensor.temp_ssid) if that was earlier than the first away GPS fix (never before the last arrival). Today's 4:48 PM arrival was skipped: left Wi-Fi 3:59, but first away fix only at 4:45, so the trip looked like 3 min (< 10 min rule). Installed, config valid, template checked against today's case (→ 3:59 PM).
- Dec 22: solar-hw-temps ESPHome board: second DS18B20 on the same GPIO4 wire. Config now two dallas_temp sensors by index (0 = 'Solar return pipe' → sensor.water_heater_tank_temperature, 1 = 'Probe 2' → sensor.garage_water_heater_sensor_probe_2); flashed OTA via HA (update.water_heater_sensor_firmware, was disabled and misnamed update.garage_door_firmware; enabled + renamed), ESPHome 2026.11.2 → 2026.12.2. Both read ~82.5°F at 1:18 PM (room air). Which probe is which: pending warm-hand test.
- Dec 22: probes identified (sun/shade): index 0 = tank → sensor.water_heater_tank_temperature 'Water heater tank temp'; index 1 = solar → renamed sensor.garage_water_heater_sensor_probe_2 to sensor.solar_water_temperature 'Solar water temp' (HA registry only, no reflash).
- Dec 22 2:07 PM: solar probe moved from the pipe under the solar pump (pump inlet = tank-bottom water going up to the panels, read ~118°F, below tank) to the solar return pipe from the roof. Within 2 min it read 136°F and rising vs tank 123°F, Tempest ~680 W/m²: Helios pump running, solar loop delivering heat.
- Dec 22: Wall 1.0.171: Energy → Hot water sub-tab (owners): 24 h chart of sensor.water_heater_tank_temperature and sensor.solar_water_temperature, shaded where solar return > tank + 3°F. lib/hotWater.ts + test.
- Dec 23: Wall 1.0.172: Who's here is camera-only (T2: drop 'Tom · phone home'). person.tom trackers unchanged (gate auto-open still uses the phone).
- Dec 23: Wall 1.0.173: Hot water chart marks electric element runs (from sensor.span_panel_2_main_house_solar_water_heater_consumed_energy rising >1 kW; the _power sensor isn't recorded) and shows element kWh today.
- Dec 23: Wall 1.0.174: Hot water chart element runs drawn as translucent full-height red bands.
- Dec 23: Wall 1.0.175: eFilm (light.*efilm, 3 entities: entry lower, entry front door, upstairs hall upper) left out of room taps / All on-off / All lights off / light counts (lib/lightOn.isEfilm; roomStatus skips it). Note: script.maui_leave still does light.turn_off all (includes eFilm) — asked T2.
- Dec 24: Wall 1.0.176: compact open-doors line and shorter Who's here Today on Home (T2: Right now panel too busy).
- Dec 24: Wall 1.0.177: Rooms → Gate (owners): cover.car_gate_remootio_garage_door_channel_1 status, sensor.car_gate_opened_by, open/close (cover.open_cover/close_cover) and script.car_gate_keep_open 30 min, tap-twice confirm.
- Dec 24 (2:35 PM): auto-open WORKED on T2's arrival — app zone entry 2:35:06 (169 m), fixes at 30 m (2:35:17/27) → cover.open_cover 2:35:37, gate open 2:35:41 (~31 s after zone entry). UniFi Wi-Fi tracker played no part (device_tracker.t2_iphone_wifi not_home since 8:24 AM — phone not seen on UniFi all day; check). sensor.car_gate_opened_by showed "Gate remote / keypad / by hand" for HA's own open — no api-key RelayTrigger arrived before the state change; label needs a fix.
- Dec 24 (2:42 PM): gate auto-open — confirmation loop now checks every 5 s (was 10 s; up to 36 checks ≈ 3 min, only during an arrival) and only counts a NEW location fix (device_tracker.temp last_updated changed); a repeated old fix neither adds to nor resets the "stopped" count. Correction to the 2:35 analysis: there was no stale reading that day — the 169 m fix was the real zone-entry position, then two 30 m fixes 10 s apart opened it. Installed (live checked vs 7ad91ac), config valid, automations reloaded.
- Dec 24: Garage G5 PTZ re-detects the parked Jeep every few minutes (306 vehicle events in 6 h, plates garbled 198T01/88T0/BBTO…): removed binary_sensor.garage_g5_ptz_vehicle_detected from maui_drive_lights (trigger + wait) and event.garage_g5_ptz_vehicle from maui_plates. Garage PTZ person trigger kept; cars caught by G6 Pro Entry. Drive lights had been held on by it — restored via script.maui_drive_restore. Installed, config valid.
- Dec 25: Wall 1.0.178: Music optimistic UI (pending play/source 10 s; volume override until HA matches); Great Room TV button = join picked rooms to media_player.great_room + select_source 'Optical Input'. HA bluesound service calls measured ~160 ms; the lag was state reporting.
- Dec 25: Wall 1.0.179: Music − / + volume buttons (step 3).
- Dec 25: Wall 1.0.180: Great Room TV button plays in picked rooms only — great_room leads the group (optical input) and is muted when not picked.
- Dec 25: Wall 1.0.181: TV sound fixed — the TV is the BluOS Hub's optical input (players show source 'Hub', artist 'Great Room TV'); HA's bluesound source_list can't select Hub inputs, so the button joins picked rooms to the speaker already playing it. Tested by hand: great_room + bbq_lanai joined to great_room_lanai → TV audible (T2).
- Dec 25: Wall 1.0.182: TV sound = media_player.play_media media_content_id 'Hub://192.168.1.103:11000/input2' on each picked room (URL read from a player's /RadioBrowse?service=Capture; tested on bbq_lanai → playing 'Great Room TV / Optical Input'). The Hub (GreatRoomTV, 192.168.1.103) isn't in HA; give it a fixed IP in UniFi or the URL breaks.
- Dec 25: Wall 1.0.183: Great Room TV moved into the Music source buttons (T2).
- Dec 25: Wall 1.0.184: Spotify no longer borrows an unpicked leader (plan.extraRoom → message only). Bar (great_room_tv_bsr) isn't in Spotify's device list; T2 picked Bar, Wall started Back Yard + Bar (then paused); unjoined and paused by hand.
- Dec 25: Wall 1.0.185: Music hides wired-input sources (T2).
- Dec 25: Wall 1.0.186: Spotify source joins the room already playing Spotify (one stream per account).
- Dec 25 QUEUED (T2: don't start yet), Wall Music screen layout:
  1. Sources = 4 buttons: Great Room TV, Spotify, Radio, Bluetooth. Spotify opens the playlists and Radio opens the stations, each as a big tap-friendly list (not a tiny native dropdown); playlists no longer listed on the screen.
  2. Room tiles take too much space: make them more compact (T2 raised; details to agree).
- Dec 25: Wall 1.0.187: Spotify join label 'with <room>' once joined; active source taps ignored (T2 tapping 'join' turned it off).
- Dec 25: Wall 1.0.188: Spotify button label plain 'Spotify' (T2).
- Dec 25: Wall 1.0.189: Music room order per T2 (lib/music.ts MUSIC_SECTIONS).
- Dec 25: Wall 1.0.190: house map label Master deck → Master bath lanai (T2).
- Dec 25: Wall 1.0.191: queued Music cleanup done (T2 go-ahead): 4 sources with Spotify/Radio big lists; tiles 70→56 px; map labels Master lanai, BBQ lanai.
- Dec 25: Wall 1.0.192: Music fixes from T2's screenshot: tile text clipping (60 px), sources one row, no Play together when rooms already match.
- Dec 25: Wall 1.0.193: Spotify/Radio lists were squashed to 0 height in the flex column; flex: none.
- Dec 25: Wall 1.0.194: planSpotify matches Spotify group device names (\"A+B\" → leader A); Spotify list message on top; tiles height auto; sources grid min-width 0.
- Dec 26: maui_gate_alert.yaml: alert text now 'Open since 9:16 PM … Alert sent 11:59 PM' instead of a minute count (a re-shown old copy looked new). automation.maui_gate_alert_car_gate_left_open. Installed, config checked, template tested.
- Dec 26: ha-config/snapshot/esphome/bbq-tv-lift.yaml written (BBQ lanai Maior Flip 900R, 4 SSR relays, hold-to-move with 700 ms dead-man, interlocks, max run). NOT flashed — waiting for hardware and RJ45 pin map. Wall panel not built yet.
- Dec 26: Gate auto-open Wi-Fi trigger fix: T2's iPhone now uses MAC 78:3f:4d:ee:39:b1 (Private address Fixed). Entity registry: old device_tracker.t2_iphone_wifi (12:52:80:74:11:5a) renamed _old_mac and disabled; UniFi tracker for the new MAC (was tomsiph17promax, disabled) enabled and renamed device_tracker.t2_iphone_wifi. Verified home on Gonzomatic. No YAML change.
- Dec 26: Wall 1.0.195: LiveDot is a button; tap shows the status/error and a Reload button.
- **Dec 27 — battery tuning (T2 go-ahead).** Review of Dec 8–26: System 2 at its 10% floor at dawn 16 of 19 mornings; load 73 vs 45 kWh/day last week. Installed, config valid: (1) `maui_battery_balance.yaml` top-up/balancer window 9 AM–4:30 PM (was 3:30), resets 4:35/4:45/4:52. `battery_first` in the solar-aware climate still ends 3:30. (2) `maui_water_heater.yaml` circuit on 9 AM–5 PM only, `input_boolean.maui_water_heater_schedule` ON. SPAN control now works: breaker off tested, relay_state OPEN, 4.4 W → 0. T2 still has to leave the Intermatic ON and pull both trippers (its clock probably loses power with this circuit). (3) New `maui_spa_off.yaml`: spa pump + jets off at 11 PM (not yet seen running). First 9 AM on / 5 PM off / 4:30 PM stop / 11 PM runs still to be confirmed.
- **Dec 27 (12:29 PM) — water heater follows solar + tank (T2).** The plain 9–5 window let the tank's thermostat fire 6 times by 12:20 PM (4.1 kWh) while solar was heating. `maui_water_heater.yaml` installed, config valid: element off whenever `sensor.solar_water_temperature` ≥110°F; otherwise 9 AM–3 PM only if tank <110 (stop 120), 3–5 PM if <125 (stop 130); 4–5 PM last call if tank <120 even with solar on, so hot water lasts to ~9 PM; off 5 PM–9 AM. Tank probe silent → plain 9–5. Logic checked on 18 cases, live run turned the element off at 144°F. Heliodyne confirmed on another circuit (light on while the breaker was open). The 4 PM last call and overnight result still to be seen.
- Dec 27 12:30 PM: T2 removed both Intermatic trippers; SPAN / `maui_water_heater.yaml` is now the only schedule for the element. Lever must stay ON.
- **Dec 28 (7:32 AM) — water heater evening fix (T2).** First night: tank 125°F at 5 PM → 110 at 9 PM → 99 at 7 AM, element unused after 12:27 PM. `maui_water_heater.yaml` installed, config valid, 15 cases checked: 4–5 PM last call now heats to 140°F (starts under 136) even with solar on. New `input_boolean.maui_water_heater_heat_now` + automation `maui_water_heater_heat_now_done`: heats to 110°F at any hour, then switches itself off (2 h limit). Turned on 7:32 AM, element drawing 4.4 kW; auto-stop still to be seen. Battery: Dec 27 night bought ~2.8 kWh 9 PM–7:30 AM (avg 18), peak ~0; System 2 78% at 5 PM, at floor ~5 AM.
- Dec 28: maui_yard_schedule.yaml (installed, tested): input_boolean.maui_yard_schedule (on) / maui_yard_pool_lights (on), input_number.maui_yard_on_offset (15) / maui_yard_brightness (70), input_datetime.maui_yard_off_time (22:30), input_select.maui_yard_color (Warm white) / maui_yard_pool_show (Cloud White); script.maui_yard_on/off (one group at a time, read back, up to 3 passes); automations maui_yard_schedule_on/off/catch_up. Test 5:10 PM: all 21 groups 70% colour 1 in 49 s, pool/step/spa Cloud White; off OK. Wall 1.0.196: YardSchedulePanel on Lights → Yard; proxy allows script.maui_yard_on/off. T2 to switch off Luxor app timers + Hayward step/spa light schedules.
- Dec 28: Yard looks (installed, tested): input_text.maui_yard_look_1..6 ('Name|grp:colour:intensity,…') + maui_yard_look_active; script.maui_yard_on uses the active look (or field look) else one colour; new script.maui_yard_group_color(group, color). Bug found in test: look_slot rendered as int — fixed with |string. Test look applied all 21 groups exactly; group 21 colour → 4 OK; test look deleted, lights back to schedule (Warm white 90%, T2's setting). Wall 1.0.197: colour swatch + palette per group; Saved looks on the schedule card; proxy allows script.maui_yard_group_color.
- Dec 28 6:07 PM: T2 updated HA to 2026.12.4 (restart). Android tablets showed Nabu Casa 'SSL handshake' error during the restart; HA + Nabu Casa remote back by 6:12. The restart cancelled the yard schedule's 15-min wait after sunset and the catch-up refused (on time 6:09 not reached at 6:07). Fixed catch-up: runs after today's sunset and waits for the on time. Yard lights were already on (warm white 90%).
- **Dec 29 — scenes keep yard + pool lights with colour (T2).** `maui_luxor.yaml` installed: each light.luxor_* reports its Luxor colour slot as `effect` and can be set to one; script.luxor_set_group takes an optional colour and queues up to 60 (default 10 dropped groups when a scene set all 21). Tested: scene.apply on 15 groups (dim + one blue) all took in 17 s, then restored. Wall 1.0.198: Save as scene includes light.back_yard_omnilogic_{pool,spa}_* and saves `effect` for yard/pool lights. Scenes saved before this (scene.whole_house_night, Sunset) need a Re-capture.
- **Dec 29 — yard lights wait for people + "Whole house off" (T2).** `maui_yard_schedule.yaml` installed, config valid: at the off time, if there's been motion (kitchen, bar, stairs, sitting), a person on the BBQ/pool/master lanai camera in the last 20 min, or the spa pump is on, the lights stay on (`input_boolean.maui_yard_off_waiting`), re-checked every 5 min, off by 1 AM. Guest bedrooms don't count. Tested the "people up" path; first real off tonight. New HA scene `scene.wall_whole_house_off` (id wall_whole_house_off, in the box's scenes.yaml): 92 lights off = house + master + yard + pool; NOT the 4 guest suites, eFilm, shades, or light.floor_1_exterior_bed_3_ext_sconces ("SPARE NICHE LED CONSTANT HOT").
- **Dec 29 — open bug: the Wall can't run scenes it saves.** The proxy only runs `scene.wall_*` without the PIN (SAFE_WALL_SCENE), but HA names a saved scene from its title (scene.whole_house_night), so the tap is refused and LightsScreen shows no error. Worked around by renaming the entity ids to scene.wall_whole_house_night / _off. scene.sunset, scene.chefs_arrive and any new saved scene still have it; proper fix = proxy checks the scene's own entity list, and the Wall shows the error.
- **Dec 29 — Wall 1.0.199: scenes saved on the Wall run (T2).** The proxy now asks HA what a scene holds (sceneTurnOnIds / sceneStateIsLightsOnly): lights, shades, Luxor themes and lighting switches = no PIN; gates, garage doors, batteries, anything else still need it. A refused scene shows why. Fixes the open bug above for Sunset, Chefs arrive, Entertain Evening and new scenes.
- **Dec 29 — yard "still up" sensors (T2):** added G6 Instant (great room), G6 Turret (patio; South Pool G6 PTZ sees the other patio) person detection and the BBQ motion sensor (binary_sensor.usl_motion_motion_3) to `maui_yard_schedule.yaml`. Installed.
- **Dec 29 — yard "still up":** sitting room motion (usl_motion_sitting, alarm zone 5) no longer counts (T2). `maui_yard_schedule.yaml` installed.
- **Dec 29 (9:30 PM) — hot water for 6 AM showers.** Guests had cold showers: the tank reached 140°F at 5 PM both days but evening use took it to ~90°F by 9 PM, 80°F at 6 AM. `maui_water_heater.yaml`: new morning heating, starts early enough to reach 125°F by 6 AM (2 AM earliest), reheats under 115°F until 9 AM. Installed; first run Dec 30. Open: the tank is also down to ~100°F by 7 PM on full evenings (element is off 5 PM–2 AM).
- **Dec 29 (9:30 PM) — evening hot water (T2):** `maui_water_heater.yaml`: 5–10 PM heats if the tank is under 115°F, to 125°F; 4 PM last call raised to 146°F. Installed.
- **Dec 29 — drive lights for visitors (T2):** `maui_drive_lights.yaml` also turns on light.floor_1_entry_gable_lights at 25% if they're off (input_boolean.maui_drive_gable_lit), off again 5 min after the last sighting. Fixed: the front steps/gate/drive could be put back to "on" after the yard lights had gone off, or to "off" just after the evening schedule turned them on (`maui_yard_schedule.yaml` maui_yard_on/off, restore checks the live level). `maui_night_off.yaml` leaves the gable lights alone while a visitor is lit.
- **Dec 29 (10:20 PM) — house lights follow the yard schedule (T2):** when the yard goes off because nobody is up, new script.maui_house_quiet_off (`maui_house_quiet_off.yaml`) turns off the house lights except all bedroom suites + sitting room and eFilm. With people up at the 1 AM limit, maui_night_off.yaml handles it room by room.
- **Dec 29 (10:20 PM) — Christmas colours off the front (T2):** Front steps / gate / drive are now Cool white 90/100/100% in the "Normal night" yard look (`input_text.maui_yard_look_1`, was 18:1:90,19:4:90,20:1:90) and in `scene.wall_whole_house_night` (was green/red/blue at 100%). Settings live in HA only, no package file.
- **Dec 30 (7 AM) — night lights off fix (T2):** `automation.maui_night_lights_off` no longer treats the Beach bath toe kick (`light.floor_1_exterior_bed_2_ext_sconces`) as an outside light (it went off on a guest at 2:00 and 2:30 AM); only the Beach 30-min rule covers it. The "anything to do?" check moved into the conditions, so the log shows only runs that switch something off. Installed; first overnight run still to be seen.
- Dec 30: Wall 1.0.200: Scenes tab highlights the most recently run scene/script (12 h window; instant on tap).
- Dec 31: Wall 1.0.201: roomsCatalog adds ext_island 'Maui island' to Rooms → Outside.
- Dec 31: Luxor controller moved from 192.168.1.161 to 192.168.1.202 (DHCP, UniFi saw it Dec 30 3:46 AM); all Luxor sensors unavailable since Dec 31 3:29 AM, so tonight's yard schedule and T2's Whole house night did nothing to the yard lights. maui_luxor.yaml: all 8 URLs → .202, installed, rest reloaded; 21 groups read; script.maui_yard_on ran → all 21 on. T2 to set a fixed IP for the controller in UniFi.
