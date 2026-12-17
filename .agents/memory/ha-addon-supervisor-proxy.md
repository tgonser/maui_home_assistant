---
name: HA add-on supervisor proxy gotchas
description: Non-obvious requirements for an HA add-on to call the Home Assistant core API via the supervisor proxy (URL construction + config permissions + ingress)
---

# HA add-on → supervisor proxy → HA core API

An HA add-on reaches the Home Assistant core API at `http://supervisor/core` using the
injected `SUPERVISOR_TOKEN`. Three separate things must all be right or it silently breaks:

## 1. Config permissions (the "Unauthorized"/401 cause)
The add-on's `config.yaml` MUST declare:
- `homeassistant_api: true` — authorizes `SUPERVISOR_TOKEN` for `http://supervisor/core/api/*` (REST + WebSocket). Without it HA core returns **401 Unauthorized** even though the request reaches HA.
- `hassio_api: true` — supervisor API access (add-on/system info).

**Why:** the supervisor token is unprivileged by default; permission is opt-in per add-on.

## 2. URL construction — `new URL(...).origin` drops the path
`new URL("http://supervisor/core").origin` === `"http://supervisor"` (the `/core` segment is gone).
Building targets from `.origin` sends calls to `http://supervisor/api/states` (supervisor's own API → wrong)
instead of `http://supervisor/core/api/states` (HA core).
**Fix:** build with `origin + pathname`:
`const basePath = base.pathname === "/" ? "" : base.pathname.replace(/\/$/, ""); target = origin + basePath + path;`
Same bug bites the WebSocket URL → must be `ws://supervisor/core/api/websocket`.

## 3. Ingress version + update detection
HA detects add-on updates by the **`version:` field in config.yaml**, not the image digest.
Bump `version` on EVERY change or HA won't offer/pull the new GHCR image.

On this Maui Home Assistant installation, **Check for updates is not sufficient** after a new
Wall Kiosk version is published. The reliable release sequence requires two full Home
Assistant reboots: one before installing so the new version appears, and another after
installation so Home Assistant actually loads it.

**Why:** The user repeatedly reports that new versions become visible only after restarting
HA, including confirmation on 2026-10-18. The underlying cause has not been verified;
do not present metadata caching as a diagnosed cause.

**How to apply:** Wait for the GitHub build to succeed, reboot Home Assistant fully, reopen the
Add-on Store and install the newly versioned Wall Kiosk release, then reboot Home Assistant
fully a second time before testing the new add-on.

**Update Dec 16 2026:** a Supervisor store reload worked with no reboot at all: from an HA
tab, `supervisor/api` POST `/store/reload` → the new version showed as available → POST
`/store/addons/cdb40e8c_wall_kiosk/update` (the WS call may return an empty unknown_error
while it runs; check `/addons/cdb40e8c_wall_kiosk/info` after ~30 s). The add-on came up on
the new version and served it straight away (1.0.163). Try this before the two-reboot routine.

## Other ingress notes
- `ingress_entry: /` (a leading-slash value like `/wall` produced `//wall` double-slash).
- Server injects `window.__HA_INGRESS_BASE__` (from `X-Ingress-Path` header) and
  `window.__HA_ADDON__=true` (when `SUPERVISOR_TOKEN` present) into the HTML so the SPA
  auto-connects synchronously without a discovery round-trip.
- Client sends sentinel `url="__supervisor__"`, `token="addon"`; server swaps in the real
  token + `http://supervisor/core`. Real token never reaches the browser.
- Under ingress the app skips Wouter routing entirely and renders the kiosk view directly
  (base-path routing math fought the ingress prefix and 404'd).
