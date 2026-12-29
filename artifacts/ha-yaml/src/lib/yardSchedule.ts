// Yard lights nightly schedule (HA: ha-config/maui_yard_schedule.yaml).
// Pure helpers for the Wall's Lights → Yard → Schedule card.

export const YARD = {
  enabled: "input_boolean.maui_yard_schedule",
  pool: "input_boolean.maui_yard_pool_lights",
  offset: "input_number.maui_yard_on_offset",
  brightness: "input_number.maui_yard_brightness",
  offTime: "input_datetime.maui_yard_off_time",
  color: "input_select.maui_yard_color",
  poolShow: "input_select.maui_yard_pool_show",
  on: "script.maui_yard_on",
  off: "script.maui_yard_off",
} as const;

/** Swatch colours for the Luxor slot names (approximate, for the chips). */
export const YARD_COLOR_SWATCH: Record<string, string> = {
  "Warm white": "#F6D7A0",
  "Soft white": "#F4E6CF",
  "Cool white": "#F4F7FA",
  "Keep each light's colour": "conic-gradient(#d33, #3a3, #36c, #d33)",
  Red: "#E0352B",
  Green: "#2FAF4A",
  Blue: "#2F5BE0",
  "Light pink": "#F2C4C4",
  Mint: "#C8EBCB",
  "Ice blue": "#C7DFF0",
  Lavender: "#DCCDEE",
  Purple: "#8E5BC9",
  Yellow: "#E8E04A",
  Teal: "#3FC4A5",
  Magenta: "#D84FA6",
  Violet: "#8A2BE2",
};

/** "22:30:00" → "10:30 PM" */
export function clockLabel(hms: string): string {
  const [h, m] = hms.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "—";
  const ap = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ap}`;
}

/** Step a "HH:MM:SS" time by ±minutes, wrapping round midnight. */
export function stepTime(hms: string, minutes: number): string {
  const [h, m] = hms.split(":").map(Number);
  const total = ((((h || 0) * 60 + (m || 0) + minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}:00`;
}

/** Tonight's on time: sunset (ISO, from sun.sun next_setting) + offset minutes. */
export function onTimeLabel(nextSettingIso: string | undefined, offsetMin: number, tz = "Pacific/Honolulu"): string {
  if (!nextSettingIso) return "";
  const t = new Date(new Date(nextSettingIso).getTime() + offsetMin * 60_000);
  if (Number.isNaN(t.getTime())) return "";
  return t.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
}

/** Luxor colour slot → name (slots 1–15 on the controller). */
export const SLOT_NAMES = ["", "Warm white", "Soft white", "Cool white", "Red", "Green", "Blue", "Light pink", "Mint", "Ice blue", "Lavender", "Purple", "Yellow", "Teal", "Magenta", "Violet"];
export const slotSwatch = (slot: number) => YARD_COLOR_SWATCH[SLOT_NAMES[slot] ?? ""] ?? "#ccc";

export const LOOK_SLOTS = [1, 2, 3, 4, 5, 6] as const;
export const lookEntity = (slot: number) => `input_text.maui_yard_look_${slot}`;
export const LOOK_ACTIVE = "input_text.maui_yard_look_active";
export const GROUP_COLOR_SCRIPT = "script.maui_yard_group_color";

export type LuxorGroup = { Grp: number; Name?: string; Colr: number; Inten: number };
export type Look = { name: string; groups: Array<{ grp: number; color: number; level: number }> };

/** Saved as "Name|grp:colour:intensity,…" in a 255-character input_text. */
export function encodeLook(name: string, groups: LuxorGroup[]): string {
  const clean = name.replace(/[|,:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 24) || "Look";
  const body = groups
    .filter((g) => Number.isFinite(g.Grp))
    .map((g) => `${g.Grp}:${Math.max(0, Math.min(15, g.Colr | 0))}:${Math.max(0, Math.min(100, g.Inten | 0))}`)
    .join(",");
  return `${clean}|${body}`.slice(0, 255);
}

export function parseLook(raw: string | undefined): Look | null {
  if (!raw || !raw.includes("|")) return null;
  const [name, body] = raw.split("|");
  const groups = (body ?? "").split(",").map((p) => p.split(":").map(Number)).filter((x) => x.length === 3 && x.every(Number.isFinite)).map(([grp, color, level]) => ({ grp, color, level }));
  return groups.length ? { name: name.trim() || "Look", groups } : null;
}

/** Where to save a look: the slot with the same name, else the first empty one. */
export function lookSlotFor(name: string, raws: Record<number, string | undefined>): number | null {
  const n = name.trim().toLowerCase();
  for (const s of LOOK_SLOTS) if (parseLook(raws[s])?.name.toLowerCase() === n) return s;
  for (const s of LOOK_SLOTS) if (!parseLook(raws[s])) return s;
  return null;
}
