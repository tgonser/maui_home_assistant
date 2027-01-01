import type { HAState } from "./ha";
import { lightGroup } from "./houseMap.ts";

// One entry per room you can "pick and control": which light groups, which
// thermostat, shades and speaker belong to it, and whether guests may pick it.

export type RoomDef = {
  id: string;
  name: string;
  area: "Ground floor" | "Upstairs" | "Outside";
  lights: string[];          // light groups from houseMap.lightGroup
  climate?: string;
  shades?: string[];
  media?: string;
  fan?: string;              // Modern Forms ceiling fan
  guest: boolean;            // false = owners only (master suite)
};

export const ROOMS: RoomDef[] = [
  { id: "great", name: "Great Room", area: "Ground floor", lights: ["great"], climate: "climate.atrium", media: "media_player.great_room", guest: true },
  { id: "kitchen", name: "Kitchen", area: "Ground floor", lights: ["kitchen", "pantry"], climate: "climate.kitchen", guest: true },
  { id: "bar", name: "Bar", area: "Ground floor", lights: ["bar", "mud"], climate: "climate.maui_bar", shades: ["cover.floor_1_bar_shade_group_1"], media: "media_player.great_room_tv_bsr", guest: true },
  { id: "entry", name: "Entry & stairs", area: "Ground floor", lights: ["entry", "stair"], guest: true },
  { id: "beach", name: "Beach suite", area: "Ground floor", lights: ["beach", "bath2"], climate: "climate.beach_room",
    shades: ["cover.floor_1_bedroom_2_suite_bed_2_shade_group_1", "cover.floor_1_bedroom_2_suite_bed_2_bath_shade_group_1"], media: "media_player.beach_guest_bed", fan: "fan.beach_fan", guest: true },
  { id: "boardroom", name: "Boardroom suite", area: "Ground floor", lights: ["boardroom", "bath3"], climate: "climate.boardroom", fan: "fan.boardroom_fan", guest: true },
  { id: "molokini", name: "Molokini suite", area: "Upstairs", lights: ["molokini", "bath4"], climate: "climate.bar",
    shades: ["cover.floor_2_bedroom_4_suite_bed_4_shade_group_1", "cover.floor_2_bedroom_4_suite_bed_4_bath_shade_group_1"], media: "media_player.molokini_guest_bed", fan: "fan.molokini_fan", guest: true },
  { id: "mauka", name: "Mauka suite", area: "Upstairs", lights: ["mauka", "bath5"], climate: "climate.upper_mauka",
    shades: ["cover.floor_2_bedroom_5_suite_bed_5_shade_group_1", "cover.floor_2_bedroom_5_suite_bed_5_shade_group_2"], fan: "fan.mauka_fan", guest: true },
  { id: "master", name: "Master suite", area: "Upstairs", lights: ["master", "mbath", "mwic"], climate: "climate.master_bed_2",
    shades: ["cover.floor_2_master_suite_master_bed_shade_group_1", "cover.floor_2_master_suite_master_bath_shade_group_1",
      "cover.floor_2_master_suite_master_bath_floor_2_master_suite_master_bath_shade_group_2", "cover.floor_2_master_suite_closets_floor_2_master_suite_closets_shade_group_1"],
    media: "media_player.master_bed", fan: "fan.master_bed_fan", guest: false },
  { id: "sitting", name: "Master sitting", area: "Upstairs", lights: ["sitting"], climate: "climate.sitting", media: "media_player.master_sitting_room", fan: "fan.master_sitting_fan", guest: false },
  { id: "ext_lanai", name: "Great Room lanai", area: "Outside", lights: ["ext_lanai"], media: "media_player.great_room_lanai", guest: true },
  { id: "ext_bbq", name: "BBQ", area: "Outside", lights: ["ext_bbq"], media: "media_player.bbq_lanai", guest: true },
  { id: "ext_master", name: "Master lanais", area: "Outside", lights: ["ext_master"], media: "media_player.master_lanai", guest: false },
  { id: "ext_island", name: "Maui island", area: "Outside", lights: ["ext_island"], guest: true },
];

export const GUEST_SUITE_IDS = ["beach", "boardroom", "molokini", "mauka"];
/** Guest thermostat range (owners get the full range). */
export const GUEST_TEMP = { min: 72, max: 80 };

// Lowest AC setting a guest can choose: 72°F, or the house's humidity
// (dew-point) floor when that is higher. HA enforces the same floor on the
// wall thermostats (maui_guest_ac_floor.yaml), so the tablet never offers a
// setting the house would raise again.
export const DEW_FLOOR_SENSOR = "sensor.maui_dew_point_setpoint_floor";
export function guestMinTemp(floor: unknown): number {
  const f = Math.round(Number(floor));
  if (!Number.isFinite(f) || f <= 0) return GUEST_TEMP.min;
  return Math.min(GUEST_TEMP.max, Math.max(GUEST_TEMP.min, f));
}

/** Owners get every room. A guest tablet gets its own suite plus the shared
 *  rooms — never the master suite and never another guest's suite. */
export function roomsFor(role: TabletRole): RoomDef[] {
  if (role.kind === "owner") return ROOMS;
  return ROOMS.filter((r) => r.guest && (!GUEST_SUITE_IDS.includes(r.id) || r.id === role.room));
}

/** Every light entity in a room, in walking order: the room itself first, then
 *  the hall, the bath, outside, the closet (T2, Dec 10 2026). Within each part,
 *  downlights first, then cove / vanity / WC / toe kick; then by name. */
export function roomLights(states: Map<string, HAState>, room: RoomDef): HAState[] {
  const groups = new Set(room.lights);
  return [...states.values()]
    .filter((s) => { const g = lightGroup(s.entity_id); return g != null && groups.has(g) && s.state !== "unavailable"; })
    .sort((a, b) => {
      const ka = lightOrder(lightName(a)), kb = lightOrder(lightName(b));
      return ka[0] - kb[0] || ka[1] - kb[1] || lightName(a).localeCompare(lightName(b));
    });
}

/** [part, kind] sort key for a light's display name. */
export function lightOrder(name: string): [number, number] {
  const n = name.toLowerCase();
  const part = /^hall\b/.test(n) ? 1 : /^bath\b/.test(n) ? 2 : /^(exterior|ext)\b/.test(n) ? 3 : /^(closet|wic)\b/.test(n) ? 4 : 0;
  const kinds: Array<[RegExp, number]> = [[/downlight/, 0], [/cove/, 1], [/vanity|sconce/, 2], [/\bwc\b/, 3], [/linear/, 4], [/toe ?kick/, 5]];
  const kind = kinds.find(([re]) => re.test(n))?.[1] ?? 6;
  return [part, kind];
}

/** "Floor 2 Bedroom 4 Suite Bed 4 Bath Toe Kicks" → "Bath toe kicks". */
export function lightName(s: HAState): string {
  const raw = String(s.attributes.friendly_name ?? s.entity_id);
  const out = raw
    .replace(/^Floor \d\s+/i, "")
    .replace(/^(Bedroom \d Suite|Master Suite|Great Room|Exterior|Equipment\/Utility)\s+/i, "")
    .replace(/^Bed \d\s+/i, "")
    .trim() || raw;
  // A suite's bare "Cove" is the linear cove over the bed.
  if (/^cove$/i.test(out) && /Bedroom \d Suite/i.test(raw)) return "Bed cove";
  return sentenceCase(out);
}

// Lower-case for a calm look, but keep product names as written (eFilm).
function sentenceCase(s: string): string {
  return (s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()).replace(/\befilm\b/gi, "eFilm");
}

/** Names for a room's lights with the shared room word removed, so
 *  "Atrium downlights" / "Atrium chandelier" read "Downlights" / "Chandelier".
 *  Repeated words ("Bar bar artwork") collapse. */
export function roomLightNames(lights: HAState[]): Map<string, string> {
  const words = lights.map((l) => lightName(l).split(/\s+/).filter((w, i, a) => i === 0 || w.toLowerCase() !== a[i - 1].toLowerCase()));
  let common = 0;
  if (words.length > 1) {
    const shortest = Math.min(...words.map((w) => w.length));
    while (common < shortest - 1 && words.every((w) => w[common].toLowerCase() === words[0][common].toLowerCase())) common++;
  }
  const out = new Map<string, string>();
  lights.forEach((l, i) => {
    const rest = words[i].slice(common).join(" ");
    out.set(l.entity_id, sentenceCase(rest));
  });
  return out;
}

// ── Tablet role ──────────────────────────────────────────────────────────────

export type TabletRole = { kind: "owner" } | { kind: "guest"; room: string };
export const ROLE_KEY = "wall:role";

export function parseRole(raw: string | null): TabletRole {
  try {
    const v = JSON.parse(raw ?? "null") as TabletRole | null;
    if (v && v.kind === "guest" && GUEST_SUITE_IDS.includes(v.room)) return v;
  } catch { /* fall through */ }
  return { kind: "owner" };
}

/** Fan speed presets for the room screens (Modern Forms has 6 speeds). */
export const FAN_SPEEDS: Array<{ label: string; pct: number }> = [
  { label: "Low", pct: 33 }, { label: "Medium", pct: 67 }, { label: "High", pct: 100 },
];
/** Which preset a fan's current percentage falls in (null when off):
 *  speeds 1–2 Low, 3–4 Medium, 5–6 High. */
export function fanPreset(on: boolean, pct: number): string | null {
  if (!on) return null;
  return pct <= 40 ? "Low" : pct <= 70 ? "Medium" : "High";
}
