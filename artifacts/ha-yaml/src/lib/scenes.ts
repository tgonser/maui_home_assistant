import type { HAState } from "./ha";

// "Save as scene": snapshot lights (and, for whole-house scenes, shades) into
// a persistent Home Assistant scene. Wall-made scenes get ids starting
// "wall_" so they are easy to tell apart and safe to overwrite.

export const PLANNED_SCENES = ["Good morning", "Sunset", "Good night", "Dinner", "Master reading", "Master night"];

/** Yard lights a scene can hold: every Luxor group plus the pool, step and spa lights. */
export function isYardLight(entityId: string): boolean {
  return entityId.startsWith("light.luxor_") || /^light\.back_yard_omnilogic_(pool|spa)_/.test(entityId);
}

export function sceneSlug(name: string): string {
  const s = name.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
  return `wall_${s || "scene"}`;
}

type SceneEntity = Record<string, unknown> & { state: string };

/** Build the scene config HA's config API expects. Lights keep brightness
 *  and colour (effect) when on; shades keep their position. */
export function buildSceneConfig(name: string, states: HAState[]): { id: string; name: string; entities: Record<string, SceneEntity>; icon: string } {
  const entities: Record<string, SceneEntity> = {};
  for (const st of states) {
    if (st.state === "unavailable" || st.state === "unknown") continue;
    if (st.entity_id.startsWith("light.")) {
      const e: SceneEntity = { state: st.state };
      const b = Number(st.attributes.brightness);
      if (st.state === "on" && Number.isFinite(b)) e.brightness = b;
      // Yard (Luxor) and pool lights report their colour or light show as the effect.
      const fx = st.attributes.effect;
      if (st.state === "on" && typeof fx === "string" && fx) e.effect = fx;
      entities[st.entity_id] = e;
    } else if (st.entity_id.startsWith("cover.")) {
      const pos = Number(st.attributes.current_position);
      entities[st.entity_id] = Number.isFinite(pos) ? { state: st.state, current_position: pos } : { state: st.state };
    } else if (st.entity_id.startsWith("switch.")) {
      entities[st.entity_id] = { state: st.state }; // e.g. a Luxor theme
    }
  }
  return { id: sceneSlug(name), name, entities, icon: "mdi:palette" };
}
