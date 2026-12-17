# Custom integrations (Mākena HA)

Copy each folder here to `/config/custom_components/<name>/` on the Mākena Home Assistant, then restart HA.

| Folder | Source | Pinned commit |
|---|---|---|
| `remootio/` | https://github.com/rowds15/remootio (v2.7.6) **+ Maui changes (below)** | `7b7fb38f5914cccbf01e84bf762a94748bc8a8f4` |

## remootio
- Gate/garage controller at **192.168.1.211** (UniFi fixed IP, set by T2 Dec 16; was .129) (local WebSocket API, port 8080). Status sensor fitted, so open/closed state is real.
- Setup: Settings → Devices & services → Add integration → Remootio. Enter host, API secret key and API auth key
  (from the Remootio app's Websocket API settings). Keys live only in HA's config entry, never in this repo.
- Entities: cover.car_gate_remootio_garage_door_channel_1 (device_class garage), button.car_gate_remootio_garage_door_toggle_channel_1/_2, sensor.car_gate_remootio_garage_door_operation_count_channel_1, _last_opened_channel_1, _last_closed_channel_1.
- Python deps (`cryptography`, `websockets`) ship with HA core; nothing extra to install.
- To update: re-copy from upstream, update the pinned commit above, redeploy, restart HA.

### Maui changes to remootio (Dec 16, T2 asked) — marked `[Maui]` in the code
Upstream drops every device event except StateChange. Changed files: api.py, coordinator.py,
sensor.py, cover.py, __init__.py, const.py, strings.json, translations/en.json, new services.yaml.
- Every device event (RelayTrigger, OutputHeldActive, ManualButtonPushed, LeftOpen, ...) is fired on
  the HA bus as `remootio_event` (host, type, state, key_nr, key_type, via, replayed).
- New sensor `..._last_opened_by`: on each opening, the key event in the 20 s before it
  ("Key 5 (unique key, bluetooth)", "Home Assistant", "Remootio automation", "Manual button"),
  or "Not via Remootio" (gate remote, keypad, by hand). Raw key number/type/via in attributes.
  Remootio never sends names; `maui_gate_access.yaml` maps key numbers to names.
- New action `remootio.keep_open` (minutes 1–1440): OPEN with the API v3 `duration` field,
  the same as the app's keep open (needs Remootio firmware 2.24+). Ignored if already open.
- Cover attribute `held_open`: true between Output1Activated and Output1Deactivated.
- Needs the Remootio API enabled **with logging** (otherwise no key events are sent).
- Upstream's tests pass except 3 that assert the old call shapes; Maui tests in
  `tools/remootio_tests/test_maui.py` (run with upstream's tests/conftest.py).
- Updating from upstream: re-apply the `[Maui]` blocks.
