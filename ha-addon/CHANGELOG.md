# Changelog

## 1.0.201
- Rooms → Outside: added Maui island (its lights).

## 1.0.200
- Lights → Scenes: the scene you picked last (within 12 hours) is highlighted with a "✓ Last picked" tag.

## 1.0.199
- Lights → Scenes: scenes saved on the Wall now run when tapped. The safety filter only knew scenes whose id starts with "wall_", but Home Assistant names them from their title, so taps were silently refused. The Wall now asks Home Assistant what the scene holds: only lights and shades = runs; anything else (batteries, gates, garage doors) still needs the PIN. A scene that doesn't run says why.

## 1.0.198
- Save as scene: the pool, step and spa lights are now included with the yard lights, and scenes remember yard and pool light colours as well as brightness. Re-capture older scenes to add them.

## 1.0.197
- Lights → Yard: each yard light group has a colour button (15 Luxor colours).
- Yard schedule: save the yard lights as they are now as a named look (up to 6), pick a look for the nightly schedule instead of one colour, Edit to delete looks.

## 1.0.196
- Lights → Yard: new Nightly schedule card — on at sunset + N minutes, off at a set time, one brightness and colour for every Luxor group, pool/step/spa lights included with their own colour show, plus All on now / All off now.

## 1.0.195
- Header: tap the Live / Offline dot to see why it's offline, with a Reload button (tooltips don't show on a tablet).

## 1.0.194
- Music: Spotify playlists now start on grouped rooms — Spotify names a Bluesound group "Back Yard+Bar", which the Wall didn't recognise, so it silently refused. Any message now shows at the top of the list, not below 17 playlists.
- Music: tiles size to their text (no more clipped second line); source buttons stay inside the panel.

## 1.0.193
- Music: the Spotify and Radio lists now actually open (they were squashed to nothing above the volume controls).

## 1.0.192
- Music: room tiles no longer cut off their second line; the four source buttons sit on one row; "Play together" is hidden when the picked rooms already play the same thing (e.g. all on TV sound), and its text is shorter.

## 1.0.191
- Music: four source buttons — 📺 Great Room TV, Spotify ▾, Radio ▾, Bluetooth. Spotify opens a big list ("Play what's on Spotify now" + your playlists); Radio opens the stations (Mana'o, Radio Paradise, Mellow, Groove Salad), each playing in every picked room. The long playlist section is gone.
- Music: room tiles shorter so the list fits without scrolling.
- House map: upstairs Lanai by the master is now "Master lanai"; ground-floor "BBQ" is "BBQ lanai".

## 1.0.190
- House map: upstairs "Master deck" renamed "Master bath lanai".

## 1.0.189
- Music: rooms reordered. Main house: Great Room, Bar, Great Room lanai, BBQ lanai. Master suite: Master bed, Sitting room, Master bath, Master lanai, Master bath lanai. Guest suites: Molokini, Beach. Outside: Front yard, Back yard.

## 1.0.188
- Music: the Spotify button just says "Spotify". It lights up when the picked rooms are on Spotify; tapping it joins them to Spotify wherever it is already playing.

## 1.0.187
- Music: once the picked rooms have joined Spotify, the button reads "Spotify · with <room>" (lit) and tapping it again does nothing. Tapping any source that's already playing no longer re-sends it.

## 1.0.186
- Music: when Spotify is already playing in another room, the Spotify button reads "Spotify (join <room>)" and the picked rooms join that music instead of taking it away.

## 1.0.185
- Music: speakers' wired inputs (Analog, Optical, HDMI ARC, USB-C, Coax, Phono) are hidden from the source buttons. Great Room TV, Spotify and Bluetooth remain.

## 1.0.184
- Music: Spotify playlists never start in a room you didn't pick. If Spotify can't reach the picked rooms yet, the Wall says how to wake them from a phone instead of borrowing another speaker.

## 1.0.183
- Music: "📺 Great Room TV" is now a source button, first in the row with the others (Spotify, inputs). It plays the TV in every picked room and lights up when the room is on the TV. The separate wide TV button is gone.

## 1.0.182
- Music: "📺 Play Great Room TV in <rooms>" now works like the BluOS app: each picked room plays the Great Room TV Hub's optical input directly (Hub://192.168.1.103:11000/input2). No grouping or muting needed.

## 1.0.181
- Music: "📺 Play Great Room TV in <rooms>" now joins the picked rooms to whichever speaker is already playing the TV (Bluesound Hub optical input, "Great Room TV"). If none is, it explains how to start it once in the BluOS app. No longer switches the Great Room speaker's own optical input or mutes anything.

## 1.0.180
- Music: "📺 Play Great Room TV in …" plays the TV in whichever rooms are picked. The Great Room speaker still carries it (the TV feeds it), but is muted unless the Great Room is one of the picked rooms.

## 1.0.179
- Music: − and + buttons beside every volume slider (and "All picked") for fine control, 3 steps per tap.

## 1.0.178
- Music: play/pause, source and volume show your change straight away instead of waiting several seconds for BluOS to report back.
- Music: "📺 Play Great Room TV sound" button groups the picked rooms with the Great Room player and switches it to the TV (optical input). The Great Room's Optical Input shows as "Great Room TV".

## 1.0.177
- Rooms → Outside → Gate (owners only): car gate Open/Closed/Held open, since when, who opened it; Open/Close and Keep open 30 min (each needs a second tap).

## 1.0.176
- Home → Right now: open doors shown as one short line ("8 doors open · AC paused in 7 rooms"); the map still marks each door. Who's here "Today" lists 3 names + "N more".

## 1.0.175
- eFilm privacy glass is no longer switched by room taps on the house map, Lights → room on/off, Rooms "All on / All off", or Home "All lights off", and isn't counted as a light. Its own switch still works.

## 1.0.174
- Energy → Hot water: element runs are now light red full-height bands, so you can see where they cross the tank line.

## 1.0.173
- Energy → Hot water: dark bars along the bottom show when the electric element was heating (from the SPAN circuit's energy meter), plus "element heating now/off" and kWh used today.

## 1.0.172
- Home: "Who's here" now uses cameras only (no "phone home").

## 1.0.171
- Energy (owners): new "Hot water" sub-tab: 24 h chart of the water heater tank probe and the solar return probe, shaded where solar is adding heat, plus current readings.

## 1.0.170
- Home (owners): "Who's here" row. Now = recognised by a camera in the last 10 min or phone home; Today = recognised by a camera in the last 24 h. From the Protect face-alarm webhook (sensor.last_recognised_face).

## 1.0.169
- Energy: the totals row (solar today, sold, today vs. grid, this month, last 7 days) moved to its own "Totals" sub-tab. Tabs: Power | Totals | Guest room AC (owners).

## 1.0.168
- Energy: cards no longer squash on shorter screens (e.g. with the HA sidebar showing); the page scrolls instead, so both Powerwall systems and the tiles are always readable. Chart buttons no longer wrap.

## 1.0.167
- Energy (owners): the Guest room AC table moved to its own sub-tab ("Power" | "Guest room AC") so it no longer squeezes the power view.

## 1.0.166
- Energy (owners only): new **Guest room AC** card for Beach, Molokini, Mauka and Boardroom: hours each room's AC was cooling and the estimated cost, today, yesterday and this month, plus a total.

## 1.0.165
- House map: the Molokini door now has its sensor (UniFi, Dec 18) — shows open/closed and pauses the Molokini AC like the other suites.

## 1.0.164
- Motion: times are now current. The list re-reads as soon as the screen wakes and whenever motion starts or a door opens/closes (it could show "24 min ago" for motion 3 minutes old).
- Motion now includes doors: "Mudroom Door opened 2 min ago", open doors show "Open". The Access reader's camera ("Mud room door", never reported) is gone from the list.

## 1.0.163
- Lights → Yard: the Luxor theme buttons (Normal, Christmas…) now work. The Wall's safety filter was blocking them as unknown switches, so taps did nothing.

## 1.0.162
- Lights: new **Yard** tab (owners) for the Luxor landscape lights: the Luxor themes, an "All yard lights off" button, and every Luxor group by area (Front, Palms, Pool & tub, North side, Yard & walls) with on/off and a brightness slider.
- Save as scene: yard lights and any Luxor theme that is on are included (whole house), and there is a "Yard (Luxor)" choice.

## 1.0.161
- Save as scene: new "Only the lights that are on now" option, ticked by default. The scene then just turns those lights on and leaves every other light and the shades alone. Untick it for a full snapshot (also turns off the other lights in the area and sets the shades).

## 1.0.160
- House map: the Master makai slider and the Sitting slider now show open/closed (new UniFi door sensors); open, they pause the Master and Sitting ACs.

## 1.0.159
- Pool screen: pool/spa heat − / + now change the target right away (shows "setting…" while the Hayward controller catches up, ~10 s), and quick taps add up instead of all sending the same +1.

## 1.0.158
- House map: the Mauka door now shows open/closed (new UniFi door sensor).

## 1.0.157
- Night path lights: an on/off switch on the Beach, Molokini, Mauka and Master suite panels (guests can switch off their own suite), and the start/end times in owner Settings.

## 1.0.156
- Guest tablets: the lowest AC setting follows the humidity floor (72°F, higher on humid days), matching what the house enforces on the wall thermostats.

## 1.0.155
- Guest tablets now show the Energy screen (read-only: solar, house use, batteries, grid).

## 1.0.154

- Bar and Molokini thermostats were swapped after the re-pairing: the Wall now controls the right one in each room (climate.maui_bar = Bar, climate.bar = Molokini; checked against the wall displays).

## 1.0.153

- Room light lists in walking order: the room first (downlights, cove), then hall, bath (downlights, vanity, WC, toe kick), outside, closet. A suite's cove shows as "Bed cove".

## 1.0.152

- Beach suite: the "Bath ext tub downlight" (controls nothing) is gone, the tub light is named "Exterior tub downlights", and the room light list uses the full height so the last lights (Cove, Hall downlights) are no longer hidden below the fold.

## 1.0.151

- Lights → Outside: new "Color niches" (left and right) and "Maui island" tiles.

## 1.0.150

- Lights whose Home Assistant names were mixed up in the Lutron import now show in the right room: the Beach bath toe kick, WC linear and tub downlight, the Boardroom bath toe kick and the elevator hall downlight.

## 1.0.149

- Direct tablet address (port 8099 /wall) now opens the new Wall, like the Home Assistant panel ("Classic view" still switches back).

## 1.0.148

- Full screen sticks: once a tablet is put in full screen it stays that way; after the screen wakes, a reload or a swipe out, the next touch puts it back. Guest tablets hide the Exit button; switch to Owner to turn it off.

## 1.0.147

- House map: the entry gable lights now light up the Entry lanai (not the Entry hall), and the Entry lanai taps them on/off. Lights screen: new "Entry lanai" group under Outside.

## 1.0.146

- House map: the Great Room lanai (cove + downlights) and BBQ area now light up when their lights are on, and tap to turn them on or off.

## 1.0.145

- Ceiling fan controls for the Molokini and Mauka suites.

## 1.0.144

- Recent motion: the new Beach, Molokini and Mauka room sensors show with short names.

## 1.0.143

- House-wide notices on every tablet (owner and guest): "good time to open the sliders" in the evening and "time to close the sliders" in the morning, shown for 90 minutes; tap OK to dismiss on that tablet.

## 1.0.142

- Pool screen: the speed button matching the pump's current speed is highlighted, and running pumps show RPM (as in the Hayward app). The edge pump shows just Med / High (its Low and Medium are the same).

## 1.0.141

- Pool screen: Low / Med / High speed buttons under each variable-speed pump (filter, edge, spa pump, jets) — the same presets as the Hayward app.

## 1.0.140

- Pool screen: pump, fire bowl, chlorinator and Spa mode buttons now work (the Wall had been treating pool switches as protected). A message now shows if a control is refused.

## 1.0.139

- New Pool screen on owner tablets: pool and spa temperatures, pool/spa heat with target, Spa mode, pumps (speed and power), pool/step/spa lights, fire bowl and waterfall, water care (salt, pH, chlorine, chlorinator on/off with warnings) and the controller's schedules.

## 1.0.138

- House map: Boardroom slider on the right wall; lift-up wall stays at the bottom.

## 1.0.137

- House map: Boardroom doors moved to the right walls (lift-up wall at the bottom, slider at the top).

## 1.0.136

- House map: the Boardroom sliding door (alarm zone 12) now shows when open, alongside the lift-up wall.

## 1.0.135

- Ceiling fans on the room screens (Beach, Boardroom, Master suite, Master sitting): on/off plus Low / Medium / High.

## 1.0.134

- eFilm (privacy glass) lights turn on at 100% from the Wall; other dimmable lights still start at 40%.

## 1.0.133

- Spotify playlists: wait until Spotify confirms the speaker is awake before pressing play (up to ~10 s),
  retry once, and show a plain message instead of a server error ("no active device").

## 1.0.132

- Door sensors on the map: Beach slider (alarm zone 9) and Boardroom lift-up wall (zone 19).
- Climate "Door open — AC paused" now follows the real pause (maui_door_ac.yaml), not just an open door.

## 1.0.131

- Lights turned on from the Wall (single light, "All on", whole rooms/groups) come on at 40%, not 100%.
- Wake-up music choices wrap onto two lines with shorter names; the room "Radio" row is one compact line.

## 1.0.130

- Radio: commercial-free stations (Mana'o Radio, Radio Paradise, Radio Paradise Mellow, SomaFM Groove Salad)
  in every room's Music block and as wake-up choices. Guest suites wake to radio only; the Master suite also
  keeps the "MA-" Spotify playlists. Each room plays its own station — no Spotify clashes.
- "Play from your phone" now explains Wi-Fi (AirPlay / Spotify); Bluetooth doesn't reach the bedrooms.

## 1.0.129

- Music starts even quieter: rooms above 10% start at 6%.

## 1.0.128

- Music never starts loud: starting music from the Wall turns any picked room above 20% down to 12%
  (after Spotify starts, rooms go back to their earlier volume, capped at 12%).

## 1.0.127

- Room light lists also keep "eFilm" capitalised.

## 1.0.126

- Light names keep "eFilm" capitalised.

## 1.0.125

- Balancer by day: a restart no longer copies yesterday's 5 PM charge into today.

## 1.0.124

- Energy: tap "Battery balance … By day" for the balancer's last 14 days — kWh moved, kWh bought while
  boosting, and each system's charge at 5 PM.

## 1.0.123

- Recent motion: times come from the history of real motion, so a Home Assistant restart no longer
  makes every room look like it had motion at the same moment.

## 1.0.122

- Weather: solar uses the Forecast.Solar kWh forecast for today and tomorrow (rough estimate after that).
- Weather: ocean temperature (and pool/spa once the pool controller is connected) in the Now card.

## 1.0.121

- Weather: the solar estimate now reads daily production from the Envoy history (it showed "—").

## 1.0.120

- Weather: bigger sun dial with first light, sunrise, sunset and last light in a row under it; daylight
  hours no longer show "10 h 60 min".

## 1.0.119

- New **Weather** tab for owner and guest tablets:
  - **Now** (the house's Tempest station): temperature on a coloured arc, feels-like, today's high | low,
    rain chance, wind sustained | gusts and where it's coming from.
  - **Day picker** (Today, Tomorrow, next 3 days): high | low, conditions, rain chance, sun / cloud
    cover (met.no hourly, 9 AM–4 PM), wind. Owners also get a **solar estimate**: the best day of the last
    3 weeks scaled down by the cloud forecast.
  - **Sun dial**: midnight at top, noon at bottom; first light, sunrise, sunset, last light, hours of
    daylight and night, and where the sun is now. Times are calculated for the house (within ~2 min of
    weather apps, which use Kihei town).
  - **By the hour** for the chosen day.

## 1.0.118

- Wall scenes may include shades as well as lights when saved without the PIN.

## 1.0.117

- Fix: Snooze and "I'm up" on the wake-up screen did nothing. The wall server locked every script
  behind the homeowner PIN (storm-prep protection), so these calls were refused. The same lock was
  silently blocking the Home screen's Leave button and the Lights → Scenes buttons.
- Now allowed without the PIN: the wake-up snooze/stop scripts for each suite, script.maui_leave,
  turning on the wall's own scenes (scene.wall_*), scene reload, and saving a wall scene that holds
  only lights. All other scripts, scenes and automation triggers stay behind the PIN.

## 1.0.116

- Settings sheet in the light sand look: storm protection, cooling targets and diagnostics are restyled
  in place (same tested panels, new colours).

## 1.0.115

- Settings sheet: the storm-protection box is no longer squashed at the top.

## 1.0.114

- The new wall is now the default: the Wall panel opens straight into it. "Classic view" (in
  Settings) still switches back, and is remembered per tablet.
- Owner Settings gear (⚙, top right): storm-prep approval and settings, the cooling-target table
  and diagnostics export, without going through the classic view.

## 1.0.113

- Owners' alarm clock: a "Wake-up" tab on owner tablets for the Master suite — fades up the master
  bedroom lights, opens the master bedroom shade, says good morning and/or plays an "MA-" playlist on
  the Master Bed Bluesound (quiet → louder). The ringing screen (Snooze / I'm up) shows on owner tablets.
- Needs the updated `maui_wake.yaml` package (adds the `wake_master_*` helpers, automation and scripts).

## 1.0.112

- House mode: the Owners lock now finds T2's iPhone (mobile-app device "Temp").
- HA package `maui_storm_prep_package.yaml`: approval is requested only for heavy rain (3-day
  total over the threshold, now 2.0 in) or forecast wind/gusts of 40 mph+, or an official alert —
  no longer for ordinary low-sun days. Requests are sent to T2's iPhone (notify.mobile_app_temp).

## 1.0.111

- Music: now playing names the Spotify playlist ("from your \"Bossa Chill\" playlist").
- Home: motion names drop the "Makena Alarm" prefix.

## 1.0.110

- Home: the "Right now" rows scroll so the quick buttons (lights off, shades, Leave) always fit.

## 1.0.109

- Home: house mode buttons (Owners · Visitors · Vacation · Suspend) at the top of "Right now",
  with the classic wall's guard (Owners locked from the wall on Vacation when T2's phone has been
  away 48 h+).
- Home: "Motion" row with the latest motion; tap for every motion sensor and when it last moved.
- Energy: "Selling / buying" chart (now the default): above the line = selling to the grid, below =
  buying, last 24 h, with 9 AM–4 PM ("selling unpaid") and 5–9 PM ("peak price") shaded.
  "Solar / house" is the other tab.

## 1.0.108

- Playlists are now separate: "MA-" playlists are for the wake-up alarm only, "Maui-" (or
  "Makena-") playlists for the Music screen only.

## 1.0.107

- Spotify playlists: the wall server keeps a shared copy of the playlist list. HA can only list
  playlists while Spotify is active, so any tablet that sees a fresh list (or has one cached)
  saves it, and every tablet and the wake-up screen can use it even when Spotify is idle.

## 1.0.106

- Wake-up music (Beach and Molokini): pick one of the "MA-" Spotify playlists (shown without the
  prefix, e.g. "Hawaiian"). At wake time the voice says good morning once, then the playlist starts
  on the bedroom Bluesound at 4% and rises to ~32% over ~5 minutes. Snooze/I'm up pause it. If
  Spotify can't reach the speaker or is already playing elsewhere, the voice is used instead.
- Music: playlists starting "Maui-" / "MA-" show without the prefix ("Maui-Sunset" → "Sunset").
  "MA-" playlists also count as house playlists.
- Needs the updated `maui_wake.yaml` package (new `input_boolean.wake_<suite>_music` and
  `input_text.wake_<suite>_playlist`).

## 1.0.105

- Wake-up: the time ("7:00 AM") stays on one line on the tablet.

## 1.0.104

- Wake-up: a big On/Off switch at the top; the time is always visible, with quick picks
  (6:00–8:30) and −/+ 15 min; while it's on, changes save by themselves (no "Update" button).
  "Just tomorrow" is now "Just once", and the status says whether it rings today or tomorrow.
  On short screens (phones) the "How it works" card is hidden so nothing scrolls off.

## 1.0.103

- Music: only Spotify playlists whose names start with "Maui", "Makena" or "Mākena" show on the
  wall (e.g. "MauiCool"). Rename or create playlists in Spotify to control what appears; if none
  are named that way, all playlists show.

## 1.0.102

- Music: "Your Spotify playlists" (from the Spotify integration) appear as one-tap buttons for
  the picked rooms. The wall starts the playlist on a speaker Spotify can see (preferring one of
  the picked rooms), then groups the other picked rooms with it. If Spotify can't see any picked
  room it says which room it will start in and asks for a second tap. The list is remembered on
  the tablet for times Spotify is idle.

## 1.0.101

- Music: when no Spotify is connected, the controls explain why it's missing (Spotify only
  appears while a phone is connected to a speaker) and how to start it; BluOS presets will show
  as one-tap sources.

## 1.0.100

- "Guests" on the Home map (and "Guests staying" in Right now) now means a wake-up is set in that
  suite, instead of guessing from lights and music (which workers also use).
- Climate: Molokini (climate.maui_bar) is a bedroom, not an open-air room.

## 1.0.99

- Home map: motion shows as a small walking figure in the room (for 2 minutes after movement)
  instead of a green dot.
- Home map: an open sliding door is drawn with a gap in the middle, and every open door —
  sliders, the front door and the mudroom door — gets an orange OPEN tag.

## 1.0.98

- Climate: a room cooler than its setting now says "Cooler than 84° · AC resting" instead of
  "At target". Honeywell sometimes reports "cooling" while the fan is idle (nothing running);
  those rooms now show as resting, on Climate and on the Home map.
- Home map: rooms no longer get a warm/cool background tint (it mixed with the lights-on glow and
  read as random). Background = lights; the big number = room temperature, red when warmer than
  the AC setting.

## 1.0.97

- Power strip works out the flows per Tesla system and then adds them up. Example: System 1
  (full) sells 0.7 kW of its own spare sun while System 2's battery runs System 2's pool/garage
  loads — this now shows as "0.7 kW selling" from the sun, not as batteries selling to the grid.

## 1.0.96

- Home map wording: the AC line reads "set 84°" (with ❄ while cooling) instead of "→ 84°", and
  guest suites used in the last 24 hours say "guests" instead of "in use", which read like the AC.

## 1.0.95

- Power strip: the lines now add up to what the grid shows. When one system's battery covers its
  own panel while the other's sun is sold, that battery power is drawn as "batteries → grid"
  (e.g. 0.5 kW from the sun + 0.5 kW from batteries = 1.0 kW selling).
- Power strip labels are shorter so nothing is cut off on the tablet: House "3.9 kW using",
  Powerwalls "86%" with "0.5 kW giving / charging", Grid "1.0 kW selling". The flow area is narrower.

## 1.0.94

- Music: a speaker playing as part of a group no longer shows "Idle" — Bluesound reports grouped
  speakers as idle, so the wall now shows "♪ with Great Room" (Music) and "Playing together with
  Great Room" (Rooms), and Play/Pause on a grouped room controls the group.
- Music: with several rooms picked, choosing a source or pressing Play groups them first, so the
  music plays in every picked room (no need to press "Play together" first).

## 1.0.93

- Home map: each room shows its temperature now (red when more than 1° above its target) and,
  under it, the AC: "❄ 75°" while cooling toward 75°, "→ 75°" when it's at target, "AC off" when
  switched off. The guest-suite "G" now reads "in use", and the legend explains all of it.

## 1.0.92

- New wall power strip (Home and Energy): instead of one line, the sun now fans out to the
  House, the Powerwalls and the Grid, each line showing its own kW (e.g. 3.9 kW to the house and
  2.1 kW charging). When the sun can't cover the house, lines show the batteries or the grid
  feeding it.

## 1.0.91

- Guest tablets › Wake-up (new): set a wake time for that suite only — "Just tomorrow" or "Every
  day of my stay" (asks "When do you leave?"), and choose fade up the bedroom lights, open the
  shades, and a spoken good-morning on the suite speaker. At wake time the tablet shows a big
  clock over the ocean camera with Snooze 9 min (dims lights, goes quiet; shades stay) and I'm up.
  Runs in Home Assistant (needs the maui_wake.yaml package), so it works even if the tablet sleeps.
- Shades: every shade shows a little window that fills with fabric as it closes, and the Open /
  Half / Close button that matches its position is lit — on the Shades and Rooms screens.
- Rooms: light names drop the repeated room word ("Atrium downlights" → "Downlights") and wrap
  instead of being cut off.

## 1.0.90

- Guest tablets only show their own suite plus the shared rooms (Great Room, Kitchen, Bar, Entry,
  lanais) — never another guest suite.
- Rooms › Music: "Play from your phone" switches the room's speaker to Bluetooth and shows how to
  pair a phone (works on any Wi-Fi), with a note about Spotify and AirPlay on the house Wi-Fi.

## 1.0.89

- New wall › Rooms: pick a room on the left, control everything in it on the right — each light
  (on/off and brightness), All on / All off, the room's AC (− / + and on/off), its shades and its
  speaker (play/pause, volume).
- Guest tablets: "This tablet" (owner view) turns a tablet into the guest tablet for Beach,
  Boardroom, Molokini or Mauka. It opens in that suite with only Rooms and the outdoor cameras;
  the master suite, Alarm, Energy and the classic wall are hidden, and guest AC targets stay
  within 72–80°. "Owner" asks for the homeowner PIN (checked by the add-on) to switch back.
  Guest mode can only be turned on once a homeowner PIN is set in the add-on options.

## 1.0.88

- New wall: swipe left or right on a screen to go to the next or previous tab (touches that start
  on a slider, text box or open dialog are ignored, and vertical scrolling is unaffected).
- New wall › Cameras: cameras whose short names would match (two "Entry") keep their model name.

## 1.0.87

- New wall › Cameras: every UniFi Protect camera as a snapshot grid (refreshed every 10 s),
  a green "Motion" badge while a camera sees movement, and tap to enlarge (refreshes every 2 s).
- New wall: "Full screen" button in the header hides Home Assistant's menus and the tablet's
  bars where the browser allows it.
- New wall › Alarm: the keypad hint now says every arm/disarm asks for confirmation (the saved
  code is used, so it isn't typed each time).

## 1.0.86

- New wall › Alarm: big status (Disarmed / Armed …) with what's open and the keypad text, every
  named zone (doors, sliders, motion) with Closed / Open / Bypassed / Fault, and panel health
  (ready, AC power, battery, panel, fire, alarm). "Arm or disarm…" opens the existing alarm
  keypad unchanged, so the code handling and safety checks are exactly as before.

## 1.0.85

- New wall › Energy: the live power strip, a "Last 24 hours" chart of solar production against
  house use, both Powerwall systems (charge, charging/supplying, solar today) with the battery
  balancer's status, and tiles for solar made today, sold/bought, today vs. grid, this month's
  bill and solar over the last 7 days. Uses the same calculations as the classic Energy page.

## 1.0.84

- New wall › Shades: all 12 Lutron shades by floor and room (Bar, Beach, Master, Closets,
  Molokini, Mauka and their baths, utility window) with a little window picture of how far each
  is open, Open / Half / Close, and Open all / Close all per floor. Garage door shown as status only.
- New wall › Climate: idle zones say "At target" or "Idle" instead of "Holding", which was easy
  to confuse with a manual hold.

## 1.0.83

- New wall › Climate: all nine zones on one screen with inside temperature, target, and − / +
  (sent after a short pause so several taps become one change), Cool / Turn on, and what each
  room is doing. Rooms held by a manual change show "Held until …" with "Back to schedule".
  A top bar shows house mode, inside average, outside temperature and how many zones are cooling,
  with an "open a slider" tip on cool evenings and mornings, and a note when a door is open.

## 1.0.82

- New wall › Music: all 13 Bluesound rooms by area (Main house, Master suite, Guest suites,
  Outside) with what each is playing, its volume and a colour dot for grouped rooms. Tap rooms to
  pick them (a grouped room picks its whole group), then control them together: "Play together
  in N rooms" groups them, plus play/pause/next, source, a volume for all picked rooms and one per
  room, mute, Remove from group, and Stop. Spotify started from a phone shows as "controlled
  from a phone" and can be spread to other rooms.
- New wall › Lights: shorter tiles so the whole house fits without scrolling.

## 1.0.81

- New wall › Lights: every room by floor (Ground floor, Upstairs, Outside) on one screen, each
  showing On / Off / Mixed; tap to switch, plus an "off" button per floor.
- New wall › Lights › Scenes: run Home Assistant scenes and Leave; "+ Save as scene" captures the
  lights (and for whole-house scenes, the shades) exactly as they are now into a saved scene;
  wall-made scenes can be re-captured. Planned scenes (Good morning, Sunset, Good night, Dinner,
  Master reading, Master night) show as ready to set up.
- Outside lights now belong to groups: Great Room lanai, BBQ, Master lanais, Suite lanais.

## 1.0.80

- New wall: the live link now stays open through the Home Assistant ingress proxy (1.0.79 closed
  it straight away and fell back to polling).
- New wall: "Suites in use today" ignores the timestamp every entity gets when Home Assistant
  restarts, so a restart no longer marks every suite as in use.

## 1.0.79

- New wall design preview (Settings › "New wall design" › Try it; "Classic view" switches back):
  sand look with the menu across the top and a live Home screen. Home shows both floors of the
  house drawn from the floor plans, with lights, temperatures, open doors, motion and music on the
  map (tap a room to switch its lights), a live power strip, and a "Right now" panel with
  All lights off / Open shades / Close shades / Leave. Other tabs open the classic wall for now.
- Live updates: the new design receives changes from Home Assistant as they happen instead of
  re-reading every state every 6 seconds (falls back to 6-second polling if the live link fails).
  SPAN circuit sensors and wind readings are left out of the live feed.

## 1.0.78

- Running Net Balance and monthly costs now price each hour at the shared utility meter:
  both Tesla systems' imports and exports are netted per hour first. Energy one system
  sends to the other (e.g. Battery Balance boosts) was previously costed as a purchase at
  the buy rate while the matching export earned only the $0.04 sell rate.

## 1.0.77

- Energy › Solar Today / Solar 7-Day: no longer show "lifetime energy sensor is stale"
  every evening. The Envoy stops re-reporting its lifetime counter after sunset; the
  kiosk now accepts the unchanged counter while the same Envoy's live production
  sensor is still reporting. If both go quiet, it is still flagged.

## 1.0.76

- Energy › Solar Today / Solar 7-Day: fixed "statistics are unavailable or have
  unverified units". HA reports the stored unit as `statistics_unit_of_measurement`;
  the kiosk read a field that HA does not send, so it failed for every Envoy.
- Running Net Balance: no longer shows "Partial data" for overnight hours when Tesla's
  daily export counter is blank (no export happened). Export gaps never change the
  credit (flat sell rate); import gaps are still flagged unless the bridging hour shows
  no energy.
- Net Grid Power chart: carries each system's last reading forward (a missing update
  was treated as 0 kW), draws continuous export/import areas so the line no longer
  breaks when the net hovers near zero (e.g. during battery-balance boosts), and
  refreshes every 5 minutes instead of only at page load.

## 1.0.75

- Optional PIN-free Alarm controls: configure `alarm_pin_free`,
  `alarm_panel_entity_id`, and `alarm_code` in add-on options.
- The code remains server-side and is used only for the configured panel
  through the local Supervisor connection. HTTPS/secure ingress, explicit
  action confirmation, rate limits and live-state verification remain required.
- Disabled by default. Anyone with access to the secure wall can disarm when
  this mode is enabled. Turn it off to return to per-action alarm-code entry.

## 1.0.74

- Added a dedicated Alarm section for EyezOn/Envisalink: partition status,
  keypad text, numbered zones, open/fault/bypass/tamper/battery indications,
  and supported arm/disarm controls.
- Alarm actions require secure HA ingress/HTTPS, an alarm-system code, an
  exact panel target, and confirmation. Codes are not retained; the UI waits
  for reported panel state rather than treating an HTTP response as proof.
- Issue acknowledgment is local to the wall. It does not clear panel trouble,
  silence a siren, bypass a zone, or dismiss monitoring-company alerts.
- No Home Assistant YAML package update is required for the Alarm panel.

## 1.0.73

- HA Survey counts live automations, scripts and scenes independently of readable
  configuration. Individual configuration and registry failures are reported,
  not silently converted to empty inventories.
- Added reviewed sharing to the development Studio workspace. Sharing is disabled
  in the HA add-on and published builds; report downloads remain available.

## 1.0.72

- Added read-only diagnostic export in Wall Settings with category selection,
  a fresh Home Assistant state snapshot, exact sanitized preview and reviewed
  JSON download. No new credentials or Home Assistant package update required.

## 1.0.71

- **Fixed: solar period totals showed lifetime production** — Main Envoy's
  native daily and seven-day sensors were both reporting its lifetime value.
  The Energy page now derives each period independently from that same Envoy's
  validated hourly lifetime-energy records. Today uses Hawaii midnight; seven
  days means today plus the preceding six Hawaii calendar days. Both show the
  completed-hour cutoff. Missing history, counter resets, invalid units and
  stale data are explicit rather than displayed as trustworthy totals.
- Solar history requests are limited to seven days plus one baseline hour,
  cached for five minutes, and refreshed at Hawaii day rollover. Grid costs,
  grid flow, battery displays and Solar Live are unchanged.

## 1.0.70

- **Added: one approval prepares both Maui battery banks** — Settings now binds
  two distinct exact controls and targets into one short-lived immutable review.
  Home Assistant durably saves both prior values before writing, verifies both
  results, and restores both after partial failure, expiry, or restart recovery.
  Weather remains recommendation-only. The full review and control surface now
  lives in Settings; Overview only shows a compact urgent indicator.
- **Fixed: stale failures no longer override healthy monitoring** — A prior
  failed result does not keep the idle, valid system titled “Action Failed.”
  Requires updating the separately installed
  `ha-config/maui_storm_prep_package.yaml`.

## 1.0.69

- **Fixed: homeowner PIN unlock was hidden during initial Storm Prep setup** —
  The configuration-invalid state now shows the secure PIN gate, allowing the
  homeowner to unlock controls before saving the first verified battery target.

## 1.0.68

- **Fixed: Maui 4680 battery reserve controls were missing from Storm Prep** —
  The Storm Prep control picker now recognizes the home's writable `4680` and
  `gonser` backup-reserve entities. The package's server-side approval checks
  already enforced the same exact-entity, percent-range, and verification
  requirements.

## 1.0.67

- **Added: approval-first storm battery preparation** — The kiosk now surfaces
  official severe-weather and three-day low-sun/rain risk, but never changes a
  battery setting by itself. A homeowner must select and verify one exact
  battery control, then approve each time-limited request before Home Assistant
  applies it. The package reads the result back, preserves the original value,
  restores it at expiry or on demand, and reconciles interrupted recovery after
  a restart. Approval controls on the direct LAN kiosk require the homeowner PIN
  configured in the add-on options and unlock for ten minutes at a time. The PIN
  and privileged actions are accepted only over HTTPS/secure Home Assistant
  ingress; the plain-HTTP direct LAN page remains available for general controls
  but cannot unlock or perform storm preparation.
  Requires installing `ha-config/maui_storm_prep_package.yaml` in Home Assistant
  packages and restarting Home Assistant.

## 1.0.66

- **Fixed: energy-cost refresh overloaded Home Assistant** — The kiosk no
  longer requests two years of hourly data for four grid sensors every five
  minutes. Hawaii today/current month now use a small live request, while the
  system's six months of available history load once in month-sized background
  chunks. Failed live refreshes retain the last snapshot only as an explicitly
  partial value with its age, retries back off, and proxy/timeout failures now
  identify the failing layer instead of only saying “Load failed.”

## 1.0.65

- **Fixed: impossible daily/monthly grid-cost totals** — “Today” previously
  estimated cost from a rolling 24 hours of instantaneous grid power while the
  monthly chart used Home Assistant's hourly imported/exported energy
  statistics. Both charts now use the same hourly energy records, Hawaii
  calendar boundaries, and rate schedule. The monthly footer reconciles
  before-today cost/credit with today's cost, and missing or delayed statistics
  are identified as partial data instead of producing a confident bad total.

## 1.0.64

- **Fixed: misleading matrix footnote in Vacation mode** — The cooling matrix
  caption claimed Atrium / Bar / Kitchen are excluded in all modes. They are
  only excluded in Owners Home / Visitors (doors open); in Vacation they follow
  the Rest target. The caption now changes with the selected mode tab.

## 1.0.63

- **Fixed: wrong "peak backoff" shown when viewing from another timezone** —
  The status card computed the 5–9pm peak window (and the 9pm–7am night
  window) from the viewing device's clock. Checking the kiosk from the
  mainland during mainland evening hours made the card claim "Applied: 84° —
  peak backoff" while the house (on Hawaii time) was actually mid-day and
  correctly following the solar matrix. Both windows now always use the
  house's clock (Pacific/Honolulu), matching the automation.

## 1.0.62

- **Changed: manual holds now work in Vacation mode (2 hours)** — Previously
  Vacation always reclaimed thermostats within 15 minutes of a manual change.
  Now a hand-adjusted thermostat holds for 2 hours in Vacation (8 hours in
  Owners/Visitors, unchanged), so someone working at the house gets temporary
  control before the matrix takes back over. The status card hold line now
  reads "(2h in Vacation)". Requires re-pasting BOTH the "Maui Manual Setpoint
  Hold" and "Maui Solar-Aware Climate" automations.

## 1.0.61

- **Fixed: phantom "motion X ago" times after reconnects** — When Home
  Assistant restarts or an integration (e.g. UniFi Protect) reconnects, HA
  stamps every motion sensor with a new "last changed" time, making all rows
  show the same fake recent time. The Recent Motion tile now detects that
  pattern (3+ idle sensors sharing the same timestamp) and shows "quiet"
  instead of a misleading time. Real detections are unaffected.

## 1.0.60

- **Clarified: hold list in Vacation mode** — The house status card now
  appends "(ignored in Vacation)" to the manual-hold line, since Vacation
  mode always follows the matrix regardless of holds.

## 1.0.59

- **Improved: house status card now explains itself** — Instead of a single
  summary line, the card shows: the target source (which matrix row is in
  charge and its raw values), the applied targets after adjustments (with the
  reason — peak backoff, dew-point protection, or an open door/window), and
  which rooms are under a manual hold. No more guessing why a thermostat
  differs from the matrix.
- **Changed: the dew-point floor is now absolute** — A manually held room
  keeps its hand-set temperature, but never below the condensation floor.
  If someone sets a held room colder than the dew-point floor, the
  automation raises it back to the floor (requires re-pasting the
  "Maui Solar-Aware Climate" automation from `ha-config/`).

## 1.0.58

- **Fixed: Settings tab showed the obsolete pre-matrix screen** — The
  top-level Settings tab was still the old "Solar Awesome / Good / Moderate"
  setpoint list, whose helpers no longer exist (everything read "NaN"). It
  now shows the current settings: the Cooling matrix (with the Night row)
  and the Super View entity pickers — the same panel as "Pick entities" on
  the front page.

## 1.0.57

- **Added: Night row in the cooling matrix** — Between 9pm and 7am the
  automation uses a new "Night" matrix row instead of the solar tier, so
  bedrooms can be pre-set for sleeping (Owners default: master 78°, others
  84°; Visitors default: all 78°). Vacation mode has no Night row and always
  follows the solar tier. Requires the updated `maui_solar_tier_package.yaml`
  and `maui_solar_aware_climate.yaml`.
- **Changed: House status card** — Shows "Night · …" with the live Night
  targets during the night window in Owners/Visitors modes.

## 1.0.56

- **Added: Solar-tier cooling matrix** — Cooling is now driven by five named
  solar tiers (Poor ≤5 kW · Fair 5–10 · Good 10–15 · Strong 15–20 ·
  Excellent >20). Each house mode (Owners / Visitors / Vacation) has its own
  editable matrix of AC targets for three room groups (Master / Sitting /
  Rest), stored as Home Assistant `input_number` helpers.
- **Added: Cooling matrix editor in Settings** — Pick Entities → Cooling
  matrix. Tap +/− per cell; "Load recommended defaults" seeds the starting
  values. Requires the new `maui_solar_tier_package.yaml` in HA.
- **Changed: House status card** — Threshold line now shows the solar tier
  name and the live matrix targets (e.g. "Solar good · master 76° / sitting
  76° / rest 84°").

## 1.0.55

- **Fixed: House status card was clipping the climate threshold line** — The
  card now spans two grid rows (like the Weather tile), so the "Solar-strong /
  Standard / Peak backoff" line and the dew-floor note are fully visible.

## 1.0.54

- **Added: House status card on the Overview page** — A double-width tile
  showing the current house mode (Owners Home / Visitors / Vacation / Suspend),
  live solar production, home power draw, battery charge (lowest of the two
  Powerwalls), and which climate threshold is currently in effect: Peak backoff
  (5–9pm), Low battery (<25%), Solar-strong, or Standard — plus the dew-point
  floor when it is raising setpoints.

## 1.0.53

- **Fixed: UniFi network-gear status LEDs no longer count as lights** — Access
  point and PoE switch LEDs (UAP-AC-Lite, UAP-AC-M-Pro, USW-Lite-8-PoE, UDM,
  etc.) were included in the Lighting section's "All off" count. They're now
  filtered out like camera lights, so "All off" only touches real room lights.

## 1.0.52

- **"All off" now names exactly what it will turn off** — The confirmation
  prompt lists each light by name (e.g. "Turn off Bar Sconces, Kitchen Cans,
  Lanai Lantern?") instead of just a count. Useful because the count can include
  lights that don't appear in the Lighting list — typically ones not assigned to
  any room in Home Assistant.

## 1.0.51

- **Lighting list now shows everything "All off" controls** — Lighting loads
  wired through switch modules (Lutron etc.) now appear in the Lighting section
  (and no longer under Switches), so the "All off" count always matches the list
  you see.

## 1.0.50

- **Added: "All off" button in the Lighting section** — Turns off every light in
  the house with one action, including lighting loads wired through Lutron-style
  switch modules (which Home Assistant treats as switches, not lights). Shows how
  many lights are currently on, asks "Turn off N lights?" before acting (the
  prompt auto-dismisses after a few seconds), and is disabled when nothing is on.

## 1.0.49

- **Full screen now keeps the section menu permanently visible** — Instead of a
  hide/show "Sections" button, the side menu (Overview / Rooms / Lights / etc.)
  stays on screen at all times, including in full screen, so you can jump between
  sections with a single tap. The bottom button flips to "Exit full" while in
  full screen.

## 1.0.48

- **Fixed: Full screen also hid the section selector, so you were stuck on one
  page** — Going full screen hid the whole side menu, including the Overview /
  Rooms / Lights / etc. selector, leaving no way to switch sections. Now in full
  screen a floating **Sections** button (top-left) slides out the section menu so
  you can still navigate, then tap a section (or the backdrop) to close it. The
  **Exit full screen** button stays top-right.

## 1.0.47

- **Added: a direct, chrome-free kiosk URL for wall tablets** — The add-on now
  also publishes itself on your local network at `http://<home-assistant-ip>:8099/`.
  Open that in Safari (then "Add to Home Screen" for a standalone, full-screen
  window) and you get the kiosk with **no** Home Assistant header or sidebar
  around it. Connect once with your Home Assistant address + token and it
  sticks. Note: this is **local-network only** — it is not reachable through
  Nabu Casa remote access, and it has no Home Assistant login, so anyone on your
  Wi-Fi can open it. The "Wall" panel inside Home Assistant still works exactly
  as before.

## 1.0.46

- **Fixed: on iPad the "Full screen" button was cut off below the side menu,
  and there was no way back out of full screen** — The side menu didn't scroll,
  so on shorter iPad screens the Full screen control at the bottom was
  unreachable. The menu now keeps **Back** pinned at the top and **Full screen**
  pinned at the bottom, with only the category icons scrolling in between, so
  both are always tappable. "Full screen" now hides the side menu for a clean
  wall view (and still uses true browser full screen on devices that support
  it), and a floating **Exit full screen** button appears in the top-right so
  you can always get back — on iPad/iOS too. The Esc key also exits.

## 1.0.45

- **Fixed: "Recent Motion" still showed raw UniFi names (e.g. "South Pool G6
  PTZ High resolution…") instead of your camera names** — The OUTSIDE column
  resolves each motion sensor to its camera, but it was reading the camera's raw
  Home Assistant name and, on UniFi devices that expose several camera entities,
  often latched onto the "High resolution channel" stream. It now (1) honors a
  camera renamed on this kiosk — not just in Home Assistant — and (2) skips the
  secondary stream entities and picks the primary camera. The OUTSIDE rows now
  match the names shown on the Cameras tab.

## 1.0.44

- **Dew-point–aware temperatures: tiles now warn before you over-cool** — In a
  tropical oceanfront home, setting an AC below the outdoor dew point invites
  condensation and mold. Climate tiles now read the live outdoor dew point and,
  whenever a unit is cooling to a target *below* it, show an amber warning right
  on the room's temperature tile: **"Dewpoint conflict at 77°F."** It's
  warn-only — your setting is never changed for you. (A companion Home Assistant
  automation also sends a phone push the instant any unit is set below the dew
  point, however it was set — Honeywell app, kiosk, or voice.)

## 1.0.43

- **Camera names now follow Home Assistant automatically in "Recent Motion"** — the Outside rows previously showed the motion-sensor's own name, which is a separate entity from the camera. Now each motion sensor is linked to its camera (same device) and displays the camera's HA name. Rename a camera once in Home Assistant and the kiosk follows — no second rename needed. A per-kiosk rename still overrides if you set one.

## 1.0.42

- **Fixed: camera motion names in the "Recent Motion" widget couldn't be changed**
  — The OUTSIDE column lists each camera's *motion-detection sensor*, which is a
  separate entity from the camera itself. Renaming a camera in Home Assistant does
  not rename its motion sensor, so the widget kept showing the old names. These
  camera motion sensors are also intentionally excluded from the Motion tab, so
  there was no place to rename them.
  - The "Recent Motion" rows (both INSIDE and OUTSIDE) are now tappable, with a
    small pencil hint, and open the detail panel where you can rename each sensor
    for this kiosk. The new name appears immediately in the widget.

## 1.0.41

- **Fixed: motion sensors couldn't be renamed, and renames didn't show on the
  main screen** — The Motion tab listed sensors as plain, non-tappable rows, so
  there was no way to rename them, and the list always showed the cleaned-up HA
  name instead of your custom one.
  - Motion-tab rows are now tappable (with a small pencil hint) and open the
    detail panel where you can rename the sensor for this kiosk.
  - Both the Motion tab and the main-screen "Recent Motion" widget now show your
    custom name as soon as you set it.

## 1.0.40

- **Fixed: scenes showed a meaningless number (e.g. "2,026") instead of a
  status** — A scene has no on/off state; Home Assistant reports a scene's state
  as the timestamp it was last activated. The generic sensor tile was parsing
  that timestamp as a number ("2026-06-28T…" → "2,026"). Scenes now render with
  their own tile showing "Tap to run" plus when they last ran (e.g. "Ran 3h
  ago"). Tapping opens the detail panel with the existing "Activate Scene"
  button. Automations are unaffected — their state genuinely is on/off (enabled/
  disabled).

## 1.0.39

- **Brought the Scenes tab back — now for real scenes AND automations** — Once
  you create user-facing entries in HA (e.g. the "Entertain Evening" scene, or
  "Night Motion Pub", "Night Motion Stairs", "BBQ Path" automations) they need a
  home on the wall tablet.
  - The tab now matches Scenes (`scene.*`) and Automations (`automation.*`).
  - Scripts (`script.*`) remain excluded to keep auto-generated clutter out.
  - If specific entries still show that you don't want, tell me their names/IDs
    and I'll filter those out individually.

## 1.0.38

- **Removed the Scenes tab entirely** — The only entities it could show were
  Home Assistant's auto-generated `scene.*`/`script.*` entries, none of which are
  things a wall-tablet user needs to tap. The tab is gone, removing that
  clutter from the navigation.
  - When you create real, user-facing scenes in HA and want them on the wall
    tablet, the tab can be brought back filtered to just those scenes (as one-tap
    or On/Off buttons).

## 1.0.37

- **Scenes tab no longer shows background automations** — The tab was pulling in
  three Home Assistant types: Scenes (`scene.*`), Scripts (`script.*`), and
  Automations (`automation.*`). Automations are background trigger rules (e.g.
  "porch light at sunset"), not things you tap on a wall tablet, so they were
  the bulk of the clutter.
  - The tab now shows only real Scenes plus tappable Scripts.
  - Note: the kiosk can only show what HA exposes as `scene.*`/`script.*`
    entities. Lutron Caséta scenes created in the Lutron app are generally not
    surfaced to HA as scene entities, so they won't appear here until they exist
    as a Home Assistant scene or script.

## 1.0.36

- **Fixed: a shade tile's own rename was ignored, showing the room name
  instead** — If you renamed an individual shade in its detail (pencil) view —
  e.g. "Master deck" — the Shades tile still showed the room grouping name
  ("Master Bed"). The tile was set up to prefer a per-tile alias but that alias
  value was never actually filled in, so it always fell back to the room label.
  - A shade's explicit per-tile name now takes priority on the tile, matching
    what the pencil/detail view shows.
  - Room renames (renaming the whole group) still flow through the room label as
    before, so the two naming levels no longer collide.

## 1.0.35

- **Fixed: Shades room rename is now unified with the rest of the app** — In
  1.0.34 the Shades headers got their own separate rename, so renaming "Bed 5"
  to "UpMauka Room" only affected the Shades tab and did not match the room
  rename used everywhere else. Renaming a Shades room now writes to the **same**
  HA `area_id` alias the Rooms tab and device tiles use, so a single rename
  shows up everywhere that room appears (and across every kiosk).
  - The Shades view resolves each synthetic room ("Bed 5", "Bed 4", "Bed 4
    Bath", etc.) to the dominant HA area of its shade entities and keys the
    rename off that area.
  - If a room's shades have no HA area assigned, it falls back to the per-kiosk
    `shade:<label>` key so renaming still works.
  - Note: requires redeploying the add-on — the rename fix is not live until the
    new version is built and installed.

## 1.0.34

- **Fixed: Shades tab room headers couldn't be renamed** — Rooms like "Bed 4",
  "Bed 5", and "Bed 4 Bath" were stuck with their built-in names; renaming did
  nothing. Unlike the Rooms tab (driven by HA areas), the Shades tab groups
  shades into synthetic rooms via entity-id regex patterns, so they have no HA
  `area_id` and the alias system never reached them.
  - Shade room headers are now tappable and rename per-kiosk, reusing the same
    room-alias store under a namespaced `shade:<label>` key (no collision with
    real HA area aliases).
  - The rename propagates to the shade tile labels under that header, so headers
    and tiles stay in sync.

## 1.0.33

- **Fixed: Rooms whose lights are HA `switch.*` entities were invisible** —
  Areas like "Floor 1 Exterior" (Color Niche Left/Right) and "Floor 2 Exterior"
  (Lanai Sconces) never appeared in the Rooms tab. Their Lutron Caséta loads are
  exposed by Home Assistant as `switch.*` entities (device type "None" —
  switched/non-dimming), and the kiosk only counted `light.*` entities, so each
  area resolved to 0 lights and was hidden.
  - `deriveRooms` now also treats a `switch.*` entity as a room light when its
    name matches a lighting-fixture keyword (light, lamp, sconce, niche,
    chandelier, pendant, downlight, spotlight, cove, lantern, vanity), while
    excluding network/camera status LEDs.
  - Room and per-light controls are now domain-aware: service calls are split
    between `light.*` and `switch.*` so toggling/turning a room on/off actually
    works (calling `light.turn_on` on a switch silently no-ops in HA).
  - Switch-backed lights render as a simple on/off toggle (no dimmer slider) and
    show "On"/"Off" instead of a misleading brightness percentage.

## 1.0.32

- **Fixed: Entity and room renames instantly reverted in add-on mode** — API save
  calls were being routed to HA's own REST API (`/api/...`) instead of the
  add-on's Express server. Added `getApiBase()` utility that reads the runtime
  ingress path from `window.__HA_INGRESS_BASE__` (injected by the server) so
  alias saves are correctly routed through the HA ingress proxy.

## 1.0.31

- **Room alias propagation** — Renaming a room in the Rooms tab now automatically
  renames every entity tile whose friendly name starts with that room's HA name.
  Example: alias "Bedroom 3" → "Board Room" and all tiles in that room update to
  "Board Room Light", "Board Room Thermostat", etc. Entity-level aliases still
  override per-tile.

## 1.0.30

- **Motion sensor label cleanup** — Strips UniFi camera generation numbers (G5, G6)
  from outside motion labels (e.g. "Entry G6 PTZ" → "Entry PTZ", "G6 Instant" →
  "Instant"). Fixed title-casing so all-lowercase sensor names (e.g. "stairs")
  are now properly capitalized ("Stairs").

## 1.0.29

- **Naming system refactor** — Extracted shared `display.ts` library with canonical
  `friendlyName()`, `motionSensorLabel()`, and `displayName()` functions used
  consistently across all components. Removed duplicate implementations that had
  diverged between Wall.tsx and SuperView.tsx. No visible UI change.

## 1.0.28

- **Vacation presence indicator** — When house mode is Vacation, a dot and label now
  appear in the mode strip: green "Present" when your phone is home (automation
  armed), or grey "Not Present · Nh away" when away. Disappears in all other modes.

## 1.0.27

- **Fixed: Recent Motion tile crash** — MotionRow crashed when the entity alias map
  was undefined on first render. Added safe default so the tile loads correctly
  before aliases finish fetching from the server.

## 1.0.26

- **Entity aliases in Recent Motion tile** — User-assigned entity aliases are now
  applied to inside motion sensor labels in the SuperView Recent Motion panel.

## 1.0.25

- **Recent Motion tile** — Added to SuperView overview. Shows the six most recently
  triggered sensors split into Inside and Outside columns, sorted by last triggered
  time with a live "Xm ago" counter.
- **Vacation guard** — "Owners Home" button in the mode strip is disabled and
  struck-through when house mode is Vacation and your phone has not been home for
  48 hours, preventing accidental mode changes by workers or guests.

## 1.0.24

- **Shade tile labels** — Shade tiles now display their section's room name rather
  than the raw HA entity name, keeping labels consistent with section headers.

## 1.0.23

- **Alias sentinel bypass** — Entity aliases now skip all room-level name transforms
  so user-set names are displayed exactly as entered, without unwanted prefixes.

## 1.0.22

- **Alias persistence in add-on mode** — Entity and room aliases are stored in
  `/data/entity-aliases.json` and `/data/room-aliases.json` when no PostgreSQL
  database is configured, surviving add-on restarts.

## 1.0.21

- **Removed Fans and Locks tabs** — Cleaned up navigation to match the actual
  devices present in the home.

## 1.0.20

- **Samsung Tizen TV remote fix** — Fixed remote commands for 2022+ Samsung TVs;
  switched from the deprecated `play_media send_key` path to `remote.send_command`
  which HA returns HTTP 200 for even when the old path silently fails.

## 1.0.19

- **Duplicate entity disambiguation** — Entities that share a friendly name across
  integrations (HA appends `_2`, `_3` suffixes) are now resolved correctly in room
  grouping and sibling lookups.

## 1.0.18

- **Bluesound/Sonos group slave fix** — Slave/grouped speakers no longer show idle
  with no metadata. The tile now inherits playback state from the group
  master/leader entity. Removed erroneous unjoin calls that 500'd when the speaker
  was not actually grouped.

## 1.0.17

- **Multi-house climate** — Maui climate tiles now filter by entity ID allowlist
  rather than name prefix, preventing false matches with entities from other
  locations (e.g. mainland thermostat).

## 1.0.16

- **Honeywell TCC rename support** — TCC entities inherit the device name; renaming
  a thermostat now correctly targets the device record in HA rather than the entity.

## 1.0.15

- **Add-on supervisor proxy fix** — Fixed 401 errors on HA core API calls by setting
  `homeassistant_api: true` in config and correcting the origin construction (was
  incorrectly dropping the `/core` path segment).

## 1.0.14

- **Reliable update detection** — `config.yaml` version is now bumped on every
  release so HA's add-on manager correctly detects and offers updates.

## 1.0.13

- **Ingress asset path rewriting** — Fixed Vite-emitted absolute asset paths
  (`/assets/...`) so they carry the HA ingress prefix, preventing 404s for JS/CSS
  under the sidebar panel.

## 1.0.12

- **SPA catch-all route** — Added Express catch-all to serve `index.html` for all
  non-API routes, fixing hard refreshes and direct URL navigation under HA ingress.

## 1.0.11

- **Double-slash URL normalization** — HA ingress can produce `//wall`-style paths;
  the server now strips leading double slashes before routing.

## 1.0.10

- **Camera snapshot auto-refresh** — Outside camera images in SuperView now refresh
  every 15 seconds without a manual reload.

## 1.0.9

- **Energy chart accuracy** — Hourly cost calculation corrected to use HA long-term
  statistics for grid import/export rather than instantaneous sensor readings.

## 1.0.8

- **Auto-connect in add-on mode** — Kiosk no longer shows the connect dialog when
  running as an add-on; credentials are sourced from `SUPERVISOR_TOKEN`
  server-side automatically on startup.

## 1.0.7

- **Watchdog health check** — Added `/api/healthz` endpoint used by both the Docker
  `HEALTHCHECK` instruction and HA's add-on watchdog.

## 1.0.6

- **SUPERVISOR_TOKEN security** — Long-lived HA token is consumed server-side only;
  the browser never receives or stores it.

## 1.0.5

- **Auto-reconnect** — WebSocket connection to HA automatically reconnects on drop
  with exponential back-off.

## 1.0.4

- **Monthly grid cost chart** — Bar chart of monthly electricity cost history using
  HA long-term statistics.

## 1.0.3

- **Scenes support** — Scene tiles added to overview and rooms views with one-tap
  activation.

## 1.0.2

- **Multi-arch Docker image** — Image now builds for `linux/amd64` and `linux/arm64`
  via GitHub Actions, supporting Raspberry Pi-based HA installs.

## 1.0.1

- **HA ingress sidebar panel** — Add-on registers as a sidebar panel entry with
  icon and correct ingress routing.

## 1.0.0

- Initial release
- Solar-aware energy dashboard with real-time solar/battery/grid tile
- Cameras, climate, music, lighting, shades, scenes, sensors views
- Fully local — no Nabu Casa or Replit dependency
- Direct kiosk/tablet access on port 8099
- HA ingress panel at `/`
- `SUPERVISOR_TOKEN` used server-side; browser never sees the HA token
- Auto-reconnect on connection loss
- Watchdog health check via `/api/healthz`
