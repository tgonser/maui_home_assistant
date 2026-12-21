// "Who's here" for the owners' Home screen.
// Now   = recognised by a camera in the last 10 min, or a person.* tracked home.
// Today = recognised by a camera in the last 24 h (not already in Now).
// Camera names come from sensor.last_recognised_face → attributes.last_seen
// (name → ISO time), fed by the UniFi Protect face-alarm webhook.
type St = { state?: string; attributes?: Record<string, unknown> };

export const NOW_MS = 10 * 60_000;
export const TODAY_MS = 24 * 3600_000;

export function agoText(ms: number): string {
  if (ms < 60_000) return "just now";
  const m = Math.round(ms / 60_000);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return `${h} h ago`;
}

export function whosHere(states: Map<string, St>, now: number) {
  const seen = (states.get("sensor.last_recognised_face")?.attributes?.last_seen ?? {}) as Record<string, unknown>;
  const cam: { name: string; at: number }[] = [];
  for (const [name, iso] of Object.entries(seen && typeof seen === "object" ? seen : {})) {
    const at = Date.parse(String(iso));
    if (name && name !== "Unknown" && Number.isFinite(at) && now - at <= TODAY_MS && at <= now + 60_000) cam.push({ name, at });
  }
  cam.sort((a, b) => b.at - a.at);
  const homePeople = [...states.entries()]
    .filter(([id, s]) => id.startsWith("person.") && s.state === "home")
    .map(([id, s]) => String(s.attributes?.friendly_name ?? id.slice(7)));
  const nowList: { name: string; how: string }[] = [];
  const key = (n: string) => n.trim().toLowerCase();
  const inNow = new Set<string>();
  for (const c of cam) if (now - c.at <= NOW_MS) { nowList.push({ name: c.name, how: agoText(now - c.at) }); inNow.add(key(c.name)); }
  for (const p of homePeople) if (!inNow.has(key(p))) { nowList.push({ name: p, how: "phone home" }); inNow.add(key(p)); }
  const today = cam.filter((c) => !inNow.has(key(c.name))).map((c) => ({ name: c.name, how: agoText(now - c.at) }));
  return { now: nowList, today };
}
