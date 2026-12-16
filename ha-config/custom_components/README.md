# Custom integrations (Mākena HA)

Copy each folder here to `/config/custom_components/<name>/` on the Mākena Home Assistant, then restart HA.

| Folder | Source | Pinned commit |
|---|---|---|
| `remootio/` | https://github.com/rowds15/remootio (v2.7.6) | `7b7fb38f5914cccbf01e84bf762a94748bc8a8f4` |

## remootio
- Gate/garage controller at **192.168.1.129** (local WebSocket API, port 8080). Status sensor fitted, so open/closed state is real.
- Setup: Settings → Devices & services → Add integration → Remootio. Enter host, API secret key and API auth key
  (from the Remootio app's Websocket API settings). Keys live only in HA's config entry, never in this repo.
- Needs a UniFi DHCP reservation for 192.168.1.129.
- Python deps (`cryptography`, `websockets`) ship with HA core; nothing extra to install.
- To update: re-copy from upstream, update the pinned commit above, redeploy, restart HA.
