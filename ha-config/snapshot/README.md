# Snapshot of HA-side config (Mākena)

Copies of files that live on the Mākena Home Assistant box and are edited there
(HA editor / ESPHome builder), so the repo holds a full readable record of the
house. **HA is the source of truth for these files** — edit them in HA, then
refresh this snapshot. They are NOT installed from here.

Taken Dec 17 2026 (3:48 PM HST), byte-for-byte from `/homeassistant/` except:
- ESPHome `api` keys, OTA/web passwords and Wi-Fi SSID/passwords are replaced by
  `"REDACTED"` (the real values stay on the box).
- Not copied: `secrets.yaml`, the Lutron `*.pem` certificates, `.storage/`
  (integrations, devices, helpers, users), the database, `blueprints/`.

| File | What it is |
|---|---|
| configuration.yaml | Top-level config: packages dir, "Maui Someone Home" occupancy sensor, "Solar 15min Avg" statistics sensor |
| automations.yaml | 16 automations made in the HA editor (night paths stairs/sitting/pub, BBQ path blueprint, garage BLE/GPS (old house, unused here), UDM temp alert, solar-aware climate, auto presence, manual setpoint hold ×3 — see note) |
| scripts.yaml | Fire TV scripts, "Maui — Leave" |
| scenes.yaml | Entertain Evening, Sunset (wall_sunset), Chefs arrive (wall_chefs_arrive) |
| esphome/*.yaml | ESPHome devices: garage-door (ESP32 BLE + relay, from the old house), gladiator (car iBeacon), solar-hw-temps |

Other custom integrations on the box (not copied; reinstall from upstream):
envisalink_new 1.2.2 (ufodone/envisalink_new), omnilogic_local 2.0.2
(cryptk/haomnilogic-local), span_panel 2.3.4 (SpanPanel/span),
ui_lovelace_minimalist v1.5.6, `Omnilogic` (no manifest — old, likely unused).

Disaster recovery = HA's own daily encrypted backup (local + Home Assistant
Cloud) plus its encryption key. This snapshot is the readable second layer.

Note (Dec 17): automations.yaml has "Maui Manual Setpoint Hold" three times —
two with the same id `maui_manual_setpoint_hold` (older 8 h version) and the
current one (id 1784393891358). The repo packages maui_auto_presence,
maui_manual_hold, maui_solar_aware_climate and maui_thermostat_control_health
were pasted into the HA editor rather than installed as package files.
