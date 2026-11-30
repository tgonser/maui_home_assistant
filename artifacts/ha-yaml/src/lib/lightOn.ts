import type { HAState } from "./ha";

// Turning a light on from the Wall never jumps to 100%: dimmable lights come
// on at 40% (T2, Nov 30 2026). On/off-only lights just turn on.
export const ON_PCT = 40;

export function isDimmable(s: HAState | undefined): boolean {
  const modes = s?.attributes.supported_color_modes;
  return Array.isArray(modes) && (modes as string[]).some((m) => m !== "onoff");
}

/** Split ids into [dimmable, on/off-only] using their current states. */
export function splitDimmable(states: Map<string, HAState>, ids: string[]): [string[], string[]] {
  const dim: string[] = [], plain: string[] = [];
  for (const id of ids) (isDimmable(states.get(id)) ? dim : plain).push(id);
  return [dim, plain];
}
