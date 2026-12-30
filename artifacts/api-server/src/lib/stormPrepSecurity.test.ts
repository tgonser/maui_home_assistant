import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  createStormPrepSession,
  isProtectedStormPrepTransport,
  isSensitiveStormPrepCall,
  isSensitiveStormPrepWsCommand,
  potentialStormPrepControlEntityIds,
  potentialStormPrepWsControlEntityIds,
  PROTECTED_STORM_PREP_CONTROL_HELPERS,
  sceneStateIsLightsOnly,
  sceneTurnOnIds,
  stormPrepSessionExpiry,
  stormPrepSessionCookie,
} from "./stormPrepSecurity.ts";

test("discovers configured, requested, and previous controls for both banks", () => {
  assert.deepEqual(
    PROTECTED_STORM_PREP_CONTROL_HELPERS.filter((id) => id.endsWith("_2")),
    [
      "input_text.maui_storm_prep_control_entity_2",
      "input_text.maui_storm_prep_verified_control_2",
      "input_text.maui_storm_prep_requested_control_2",
      "input_text.maui_storm_prep_previous_entity_2",
    ],
  );
});

test("recognizes protected storm-prep script calls", () => {
  assert.equal(
    isSensitiveStormPrepCall("/api/services/script/turn_on", {
      entity_id: "script.maui_storm_prep_approve",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall(
      "/api/services/script/maui_storm_prep_approve",
      {},
    ),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/script/turn_on", {
      entity_id: "script.some_unrelated_script",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/homeassistant/turn_on", {
      entity_id: "script.maui_storm_prep_approve",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/events/mobile_app_notification_action", {
      action: "MAUI_STORM_PREP_APPROVE_request-token",
    }),
    true,
  );
});

test("recognizes direct REST and WebSocket battery-control bypasses", () => {
  assert.equal(
    isSensitiveStormPrepCall("/api/services/number/set_value", {
      entity_id: "number.powerwall_backup_reserve",
      value: 100,
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/switch/turn_on", {
      target: { entity_id: "switch.enphase_storm_watch" },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/switch/turn_on", {
      target: { entity_id: "switch.kitchen_pendant_lights" },
    }),
    false,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/switch/turn_on", {
      target: {
        entity_id: "switch.kitchen_pendant_lights",
        device_id: "battery-device",
      },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/switch/turn_off", {
      data: {
        target: {
          entity_id: "switch.kitchen_pendant_lights",
          area_id: ["battery-room"],
        },
      },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/switch/turn_on", {
      target: { entity_id: "switch.control_1" },
    }),
    true,
  );
  assert.deepEqual(
    potentialStormPrepControlEntityIds(
      "/api/services/switch/turn_on",
      {
        target: { entity_id: "switch.control_lights" },
      },
    ),
    ["switch.control_lights"],
  );
  assert.equal(
    isSensitiveStormPrepWsCommand({
      type: "call_service",
      domain: "select",
      service: "select_option",
      target: { entity_id: "select.solaredge_battery_mode" },
      service_data: { option: "Backup" },
    }),
    true,
  );
  assert.deepEqual(
    potentialStormPrepWsControlEntityIds({
      type: "call_service",
      domain: "switch",
      service: "turn_on",
      target: { entity_id: "switch.control_lights" },
    }),
    ["switch.control_lights"],
  );
  assert.equal(
    isSensitiveStormPrepWsCommand({
      type: "call_service",
      domain: "switch",
      service: "turn_on",
      target: {
        entity_id: "switch.kitchen_pendant_lights",
        device_id: "battery-device",
      },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepWsCommand({
      type: "fire_event",
      event_type: "mobile_app_notification_action",
      event_data: {
        action: "MAUI_STORM_PREP_DECLINE_request-token",
      },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/light/turn_on", {
      entity_id: "light.kitchen",
    }),
    false,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/select/select_option", {
      entity_id: "select.gonser_operation_mode",
      option: "Backup",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/automation/trigger", {
      entity_id: "automation.maui_storm_prep_reconcile",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/input_text/set_value", {
      entity_id: "input_text.maui_storm_prep_previous_entity",
      value: "select.gonser_operation_mode",
    }),
    true,
  );
  for (const entity_id of [
    "input_text.maui_storm_prep_control_entity_2",
    "input_text.maui_storm_prep_verified_control_2",
    "input_text.maui_storm_prep_requested_control_2",
    "input_text.maui_storm_prep_previous_entity_2",
  ]) {
    assert.equal(
      isSensitiveStormPrepCall("/api/services/input_text/set_value", {
        entity_id,
        value: "number.second_bank_backup_reserve",
      }),
      true,
      `${entity_id} must require homeowner authorization`,
    );
  }
  assert.equal(
    isSensitiveStormPrepCall("/api/services/input_number/set_value", {
      entity_id: "input_number.maui_storm_prep_duration_hours",
      value: 120,
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepWsCommand({
      type: "call_service",
      domain: "input_number",
      service: "set_value",
      service_data: {
        entity_id: "input_number.maui_storm_prep_duration_hours",
        value: 120,
      },
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall(
      "/api/states/input_boolean.maui_storm_prep_recovery_required",
      { state: "on" },
    ),
    true,
  );
});

test("query strings cannot bypass REST service or control classification", () => {
  const body = { entity_id: "number.powerwall_backup_reserve", value: 100 };
  assert.equal(
    isSensitiveStormPrepCall("/api/services/script/turn_on?attempt=1", {
      entity_id: "script.maui_storm_prep_approve",
    }),
    true,
  );
  assert.equal(
    isSensitiveStormPrepCall("/api/services/number/set_value?attempt=1", body),
    true,
  );
  assert.deepEqual(
    potentialStormPrepControlEntityIds(
      "/api/services/number/set_value?attempt=1#ignored",
      body,
    ),
    ["number.powerwall_backup_reserve"],
  );
  assert.equal(
    isSensitiveStormPrepCall(
      "/api/events/mobile_app_notification_action?attempt=1",
      { action: "MAUI_STORM_PREP_APPROVE_request-token" },
    ),
    true,
  );
});

test("accepts only intact, unexpired signed sessions", () => {
  const now = 1_700_000_000_000;
  const session = createStormPrepSession(now);
  const header = `other=value; maui_storm_prep_auth=${session.value}`;
  assert.equal(stormPrepSessionExpiry(header, now), session.expiresAt);
  assert.equal(stormPrepSessionExpiry(`${header}tampered`, now), undefined);
  assert.equal(
    stormPrepSessionExpiry(header, session.expiresAt + 1),
    undefined,
  );
  assert.match(stormPrepSessionCookie(session.value), /; Secure$/);
});

test("accepts privileged actions only over protected transport", () => {
  assert.equal(isProtectedStormPrepTransport({ encrypted: true }), true);
  assert.equal(
    isProtectedStormPrepTransport({
      remoteAddress: "127.0.0.1",
      forwardedProto: "https",
    }),
    true,
  );
  assert.equal(
    isProtectedStormPrepTransport({
      remoteAddress: "172.30.32.2",
      ingressPath: "/api/hassio_ingress/test",
    }),
    true,
  );
  assert.equal(
    isProtectedStormPrepTransport({
      remoteAddress: "192.168.1.20",
      forwardedProto: "https",
      ingressPath: "/forged",
    }),
    false,
  );
  assert.equal(
    isProtectedStormPrepTransport({
      remoteAddress: "127.0.0.1",
      forwardedProto: "http",
    }),
    false,
  );
});

test("proxy uses the shared protected transaction helper set", () => {
  const route = readFileSync(resolve(process.cwd(), "src/routes/ha.ts"), "utf8");
  assert.match(route, /PROTECTED_STORM_PREP_CONTROL_HELPERS\.map/);
  assert.ok(
    PROTECTED_STORM_PREP_CONTROL_HELPERS.includes(
      "input_text.maui_storm_prep_control_entity",
    ),
  );
  assert.ok(
    PROTECTED_STORM_PREP_CONTROL_HELPERS.includes(
      "input_text.maui_storm_prep_previous_entity",
    ),
  );
});

test("the wall's everyday scripts and light scenes run without the PIN", () => {
  for (const id of ["script.wake_master_stop", "script.wake_master_snooze", "script.wake_molokini_stop", "script.maui_leave", "script.maui_yard_on", "script.maui_yard_off", "script.maui_yard_group_color"]) {
    assert.equal(isSensitiveStormPrepCall("/api/services/script/turn_on", { entity_id: id }), false, id);
  }
  assert.equal(isSensitiveStormPrepCall("/api/services/script/wake_beach_snooze", {}), false);
  assert.equal(isSensitiveStormPrepCall("/api/services/scene/turn_on", { entity_id: "scene.wall_evening" }), false);
  assert.equal(isSensitiveStormPrepCall("/api/services/scene/reload", {}), false);
  // Anything else stays locked.
  assert.equal(isSensitiveStormPrepCall("/api/services/script/turn_on", { entity_id: ["script.wake_master_stop", "script.maui_storm_prep_approve"] }), true);
  assert.equal(isSensitiveStormPrepCall("/api/services/script/turn_on", { entity_id: "script.wake_master_stop", area_id: "house" }), true);
  assert.equal(isSensitiveStormPrepCall("/api/services/scene/turn_on", { entity_id: "scene.battery_full" }), true);
  assert.equal(isSensitiveStormPrepCall("/api/services/scene/apply", { entities: { "light.x": "on" } }), true);
  // Wall scene configs may hold lights and shades only.
  assert.equal(isSensitiveStormPrepCall("/api/config/scene/config/wall_x", { entities: { "light.a": {}, "cover.b": { state: "open" } } }), false);
  assert.equal(isSensitiveStormPrepCall("/api/config/scene/config/wall_evening", { name: "Evening", entities: { "light.a": { state: "on" } } }), false);
  assert.equal(isSensitiveStormPrepCall("/api/config/scene/config/wall_evening", { name: "x", entities: { "light.a": {}, "number.gonser_4680_system_1_backup_reserve": { state: 100 } } }), true);
});

test("pool equipment switches are everyday wall controls; other switches stay protected", () => {
  for (const id of ["switch.back_yard_omnilogic_pool_pool_filter", "switch.back_yard_omnilogic_pool_fire_bowl", "switch.back_yard_omnilogic_system_spaon", "switch.back_yard_omnilogic_pool_chlorinator"]) {
    assert.equal(isSensitiveStormPrepCall("/api/services/switch/turn_on", { entity_id: id }), false, id);
  }
  assert.equal(isSensitiveStormPrepCall("/api/services/switch/turn_on", { entity_id: ["switch.back_yard_omnilogic_pool_pool_filter", "switch.4680_system_2_storm_watch"] }), true);
  assert.equal(isSensitiveStormPrepCall("/api/services/switch/turn_off", { entity_id: "switch.span_panel_2_main_house_solar_water_heater_breaker" }), true);
});

test("Luxor theme switches are everyday wall controls; mixed with a battery switch stays protected", () => {
  for (const id of ["switch.luxor_theme_christmas262", "switch.luxor_theme_normal"]) {
    for (const svc of ["turn_on", "turn_off", "toggle"]) {
      assert.equal(isSensitiveStormPrepCall(`/api/services/switch/${svc}`, { entity_id: id }), false);
    }
  }
  assert.equal(isSensitiveStormPrepCall("/api/services/switch/turn_on", { entity_id: ["switch.luxor_theme_normal", "switch.4680_system_2_storm_watch"] }), true);
  assert.equal(isSensitiveStormPrepCall("/api/services/switch/turn_on", { entity_id: "switch.luxor_theme_x.y" }), true);
});

test("sceneTurnOnIds only recognises a plain scene run", () => {
  const p = "/api/services/scene/turn_on";
  assert.deepEqual(sceneTurnOnIds(p, { entity_id: "scene.sunset" }), ["scene.sunset"]);
  assert.deepEqual(sceneTurnOnIds(p, { entity_id: "scene.sunset", area_id: "x" }), []);
  assert.deepEqual(sceneTurnOnIds(p, { entity_id: ["scene.sunset", "script.x"] }), []);
  assert.deepEqual(sceneTurnOnIds(p, {}), []);
  assert.deepEqual(sceneTurnOnIds("/api/services/scene/apply", { entity_id: "scene.sunset" }), []);
  assert.deepEqual(sceneTurnOnIds("/api/services/script/turn_on", { entity_id: "scene.sunset" }), []);
});

test("a scene runs without the PIN only if it holds lights and shades", () => {
  const s = (entity_id: unknown) => ({ attributes: { entity_id } });
  assert.equal(sceneStateIsLightsOnly(s(["light.a", "cover.floor_1_bar_shade_group_1", "switch.luxor_theme_normal", "switch.floor_1_exterior_color_niche_right", "switch.floor_1_exterior_zone_12"])), true);
  assert.equal(sceneStateIsLightsOnly(s(["light.a", "number.gonser_4680_system_1_backup_reserve"])), false);
  assert.equal(sceneStateIsLightsOnly(s(["light.a", "switch.span_panel_2_lights_breaker"])), false);
  assert.equal(sceneStateIsLightsOnly(s(["light.a", "cover.car_gate_remootio_garage_door_channel_1"])), false);
  assert.equal(sceneStateIsLightsOnly(s(["light.a", "lock.front"])), false);
  assert.equal(sceneStateIsLightsOnly(s([])), false);
  assert.equal(sceneStateIsLightsOnly({ attributes: {} }), false);
  assert.equal(sceneStateIsLightsOnly(null), false);
});
