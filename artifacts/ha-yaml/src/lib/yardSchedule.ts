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
