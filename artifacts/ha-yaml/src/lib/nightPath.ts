// Night path lights: an on/off switch per suite and shared start/end times
// (HA package maui_night_path_settings.yaml). Guests can switch off their own
// suite's path from its room panel; the times are owner Settings only.
export const NIGHT_PATH_SWITCH: Record<string, string> = {
  beach: "input_boolean.maui_night_path_beach",
  molokini: "input_boolean.maui_night_path_molokini",
  mauka: "input_boolean.maui_night_path_mauka",
  master: "input_boolean.maui_night_path_master",
};
export const NIGHT_PATH_START = "input_datetime.maui_night_path_start";
export const NIGHT_PATH_END = "input_datetime.maui_night_path_end";

/** "22:00:00" → "10 PM", "06:30:00" → "6:30 AM"; null when unknown. */
export function clockLabel(state: string | undefined): string | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(state ?? "");
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  const ap = h < 12 ? "AM" : "PM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return min ? `${h12}:${String(min).padStart(2, "0")} ${ap}` : `${h12} ${ap}`;
}

/** "10 PM–6 AM", or the default when the helpers aren't there yet. */
export function nightPathHours(start: string | undefined, end: string | undefined): string {
  const a = clockLabel(start), b = clockLabel(end);
  return a && b ? `${a}–${b}` : "10 PM–6 AM";
}

/** "22:00:00" → "22:00" for an <input type="time">. */
export function timeInputValue(state: string | undefined): string {
  const m = /^(\d{2}):(\d{2})/.exec(state ?? "");
  return m ? `${m[1]}:${m[2]}` : "";
}
