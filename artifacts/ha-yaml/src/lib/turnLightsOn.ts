import { haCallService, type HAState } from "./ha";
import { ON_PCT, splitDimmable } from "./lightOn";

/** Turn lights on from the Wall: dimmable ones at 40%, the rest just on. */
export async function turnLightsOn(states: Map<string, HAState>, ids: string[]) {
  const [dim, plain] = splitDimmable(states, ids);
  const calls: Promise<unknown>[] = [];
  if (dim.length) calls.push(haCallService("light", "turn_on", { entity_id: dim, brightness_pct: ON_PCT }));
  if (plain.length) calls.push(haCallService("light", "turn_on", { entity_id: plain }));
  await Promise.all(calls);
}
