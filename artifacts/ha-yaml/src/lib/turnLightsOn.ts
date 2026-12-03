import { haCallService, type HAState } from "./ha";
import { ON_PCT, isDimmable, splitDimmable } from "./lightOn";

/** Turn lights on from the Wall: dimmable ones at 40%; eFilm and on/off-only
 *  lights fully on (brightness 100% for any dimmable eFilm). */
export async function turnLightsOn(states: Map<string, HAState>, ids: string[]) {
  const [dim, plain] = splitDimmable(states, ids);
  const calls: Promise<unknown>[] = [];
  if (dim.length) calls.push(haCallService("light", "turn_on", { entity_id: dim, brightness_pct: ON_PCT }));
  const full = plain.filter((id) => isDimmable(states.get(id)));
  const onoff = plain.filter((id) => !isDimmable(states.get(id)));
  if (full.length) calls.push(haCallService("light", "turn_on", { entity_id: full, brightness_pct: 100 }));
  if (onoff.length) calls.push(haCallService("light", "turn_on", { entity_id: onoff }));
  await Promise.all(calls);
}
