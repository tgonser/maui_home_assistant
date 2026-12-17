"""Tests for the Maui additions: event pass-through, opened-by, keep open."""
import time
from unittest.mock import AsyncMock, MagicMock, patch
import pytest
from custom_components.remootio.coordinator import RemootioCoordinator
from custom_components.remootio.sensor import RemootioLastOpenedBySensor


def make_coord():
    api = MagicMock(); api.host = "192.168.1.211"
    api.async_send_command = AsyncMock(return_value={"response": {"success": True}})
    c = RemootioCoordinator.__new__(RemootioCoordinator)
    RemootioCoordinator.__init__(c, MagicMock(), api, "Gate")
    c.data = {1: "closed"}; c._previous_states = {1: "closed"}
    c.async_set_updated_data = MagicMock(); c.async_update_listeners = MagicMock()
    return c


@pytest.mark.asyncio
async def test_relay_trigger_then_open_names_key():
    c = make_coord()
    with patch("custom_components.remootio.coordinator.async_dispatcher_send") as ds:
        await c._handle_device_event({"type": "RelayTrigger", "state": "closed",
            "data": {"keyNr": 5, "keyType": "unique key", "via": "bluetooth"}}, False)
        await c._handle_event_state_change("open")
    op = c.last_operation
    assert op["key_nr"] == 5 and op["key_type"] == "unique key" and op["source"] == "remootio"
    assert RemootioLastOpenedBySensor._describe(op) == "Key 5 (unique key, bluetooth)"
    c.hass.bus.async_fire.assert_called_once()
    assert c.hass.bus.async_fire.call_args[0][1]["key_nr"] == 5


@pytest.mark.asyncio
async def test_open_without_key_event_is_not_via_remootio():
    c = make_coord()
    with patch("custom_components.remootio.coordinator.async_dispatcher_send"):
        await c._handle_event_state_change("open")
    assert RemootioLastOpenedBySensor._describe(c.last_operation) == "Not via Remootio"


@pytest.mark.asyncio
async def test_stale_key_event_ignored_and_replayed_ignored():
    c = make_coord()
    with patch("custom_components.remootio.coordinator.async_dispatcher_send"):
        await c._handle_device_event({"type": "RelayTrigger", "data": {"keyNr": 1, "keyType": "master key", "via": "wifi"}}, True)
        await c._handle_event_state_change("open")
    assert c.last_operation["source"] == "not via remootio"
    c = make_coord()
    with patch("custom_components.remootio.coordinator.async_dispatcher_send"):
        await c._handle_device_event({"type": "RelayTrigger", "data": {"keyNr": 1, "keyType": "master key", "via": "wifi"}}, False)
        c._pending_operation["mono"] -= 60
        await c._handle_event_state_change("open")
    assert c.last_operation["source"] == "not via remootio"


@pytest.mark.asyncio
async def test_api_key_and_held_open():
    c = make_coord()
    with patch("custom_components.remootio.coordinator.async_dispatcher_send"):
        await c._handle_device_event({"type": "OutputHeldActive", "data": {"keyNr": 0, "keyType": "api key", "via": "wifi"}}, False)
        await c._handle_device_event({"type": "Output1Activated", "data": {}}, False)
        await c._handle_event_state_change("open")
    assert c.held_open is True
    assert RemootioLastOpenedBySensor._describe(c.last_operation) == "Home Assistant"
    await c._handle_device_event({"type": "Output1Deactivated", "data": {}}, False)
    assert c.held_open is False


@pytest.mark.asyncio
async def test_keep_open_sends_duration():
    c = make_coord()
    c.async_stop_event_listener = AsyncMock(); c.async_start_event_listener = AsyncMock()
    await c.async_keep_open(30)
    c.api.async_send_command.assert_awaited_once_with("OPEN", 1, 30)


@pytest.mark.asyncio
async def test_api_payload_includes_duration():
    import json
    from custom_components.remootio import api as apimod
    a = apimod.RemootioAPI(host="h", api_secret_key="00"*32, api_auth_key="00"*32)
    sent = {}
    def fake_build(payload, *_):
        sent.update(payload); return "x"
    ws = AsyncMock(); ws.recv = AsyncMock(return_value=json.dumps({"type": "X"}))
    cm = MagicMock(); cm.__aenter__ = AsyncMock(return_value=ws); cm.__aexit__ = AsyncMock(return_value=False)
    with patch.object(apimod.websockets, "connect", return_value=cm), \
         patch.object(a, "_async_authenticate", AsyncMock(return_value=("ab", 1))), \
         patch.object(apimod, "build_encrypted_message", fake_build):
        await a.async_send_command("OPEN", 1, 15)
    assert sent["action"] == {"type": "OPEN", "id": 2, "duration": 15}
