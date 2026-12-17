"""Remootio Sensor Platform for garage door activity tracking."""
from __future__ import annotations

import logging

from homeassistant.components.sensor import (
    SensorDeviceClass,
    SensorEntity,
    SensorStateClass,
)
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers.device_registry import DeviceInfo
from homeassistant.helpers.dispatcher import async_dispatcher_connect
from homeassistant.helpers.entity_platform import AddEntitiesCallback
from homeassistant.helpers.restore_state import RestoreEntity
from homeassistant.helpers.update_coordinator import CoordinatorEntity
from homeassistant.util import dt as dt_util

from .const import DOMAIN, SIGNAL_REMOOTIO_OPERATED, SIGNAL_REMOOTIO_STATE_CHANGED
from .coordinator import RemootioCoordinator

_LOGGER = logging.getLogger(__name__)


async def async_setup_entry(
    hass: HomeAssistant,
    entry: ConfigEntry,
    async_add_entities: AddEntitiesCallback,
) -> None:
    """Set up Remootio sensors from a config entry."""
    coordinator: RemootioCoordinator = hass.data[DOMAIN][entry.entry_id]

    # Relay 2 (secondary) has no queryable state in the Remootio API, so
    # state-change signals for ch2 are never fired.  Only relay 1 gets sensors.
    sensors: list[SensorEntity] = [
        RemootioOperationCountSensor(coordinator, relay_number=1),
        RemootioLastOpenedSensor(coordinator, relay_number=1),
        RemootioLastClosedSensor(coordinator, relay_number=1),
        RemootioLastOpenedBySensor(coordinator),
    ]

    async_add_entities(sensors)


class _RemootioSensorBase(CoordinatorEntity[RemootioCoordinator], SensorEntity):
    """Base class for all Remootio sensor entities.

    Inherits from CoordinatorEntity (rather than plain SensorEntity) purely
    for its ``available`` property — these sensors derive their own value
    from dispatcher signals, not from ``coordinator.data``, but they still
    must go unavailable when the coordinator does (see
    RemootioCoordinator._MAX_CONSECUTIVE_FAILURES): otherwise they'd keep
    reporting stale counts/timestamps as available through an outage that
    correctly flips the cover/button entities unavailable.
    """

    _attr_has_entity_name = True

    def __init__(
        self,
        coordinator: RemootioCoordinator,
        relay_number: int,
        uid_suffix: str,
        translation_key_prefix: str,
    ) -> None:
        """Initialize the sensor base."""
        super().__init__(coordinator)
        self._relay_number = relay_number
        self._attr_unique_id = (
            f"remootio_{coordinator.host.replace('.', '_')}_{uid_suffix}_ch{relay_number}"
        )
        self._attr_translation_key = f"{translation_key_prefix}_{relay_number}"

    @property
    def device_info(self) -> DeviceInfo:
        """Return device info for device registry."""
        return self.coordinator.device_info

    async def async_added_to_hass(self) -> None:
        """Subscribe to dispatcher signal for state transitions."""
        await super().async_added_to_hass()
        signal = f"{SIGNAL_REMOOTIO_STATE_CHANGED}_{self.coordinator.host}_ch{self._relay_number}"
        self.async_on_remove(
            async_dispatcher_connect(self.hass, signal, self._handle_state_changed)
        )

    @callback
    def _handle_state_changed(self, old_state: str, new_state: str) -> None:
        """Handle a state transition — subclasses must override."""
        raise NotImplementedError


class RemootioOperationCountSensor(RestoreEntity, _RemootioSensorBase):
    """Sensor that counts how many times the garage door has been opened."""

    _attr_state_class = SensorStateClass.TOTAL_INCREASING
    _attr_icon = "mdi:counter"

    def __init__(self, coordinator: RemootioCoordinator, relay_number: int) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, relay_number, "operation_count", "operation_count_channel")
        self._count: int = 0

    @property
    def native_value(self) -> int:
        """Return the current count."""
        return self._count

    async def async_added_to_hass(self) -> None:
        """Restore state and subscribe to dispatcher signal."""
        await super().async_added_to_hass()

        last_state = await self.async_get_last_state()
        if last_state and last_state.state not in (None, "unknown", "unavailable"):
            try:
                self._count = int(last_state.state)
            except (ValueError, TypeError):
                self._count = 0

    @callback
    def _handle_state_changed(self, old_state: str, new_state: str) -> None:
        """Handle a state transition from the cover."""
        if new_state == "open":
            self._count += 1
            self.async_write_ha_state()


class RemootioLastOpenedSensor(_RemootioSensorBase):
    """Sensor that records when the garage door was last opened."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:garage-open"

    def __init__(self, coordinator: RemootioCoordinator, relay_number: int) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, relay_number, "last_opened", "last_opened_channel")
        self._timestamp = None

    @property
    def native_value(self):
        """Return the last opened timestamp."""
        return self._timestamp

    @callback
    def _handle_state_changed(self, old_state: str, new_state: str) -> None:
        """Handle a state transition from the cover."""
        if new_state == "open":
            self._timestamp = dt_util.utcnow()
            self.async_write_ha_state()


class RemootioLastClosedSensor(_RemootioSensorBase):
    """Sensor that records when the garage door was last closed."""

    _attr_device_class = SensorDeviceClass.TIMESTAMP
    _attr_icon = "mdi:garage"

    def __init__(self, coordinator: RemootioCoordinator, relay_number: int) -> None:
        """Initialize the sensor."""
        super().__init__(coordinator, relay_number, "last_closed", "last_closed_channel")
        self._timestamp = None

    @property
    def native_value(self):
        """Return the last closed timestamp."""
        return self._timestamp

    @callback
    def _handle_state_changed(self, old_state: str, new_state: str) -> None:
        """Handle a state transition from the cover."""
        if new_state == "closed":
            self._timestamp = dt_util.utcnow()
            self.async_write_ha_state()


class RemootioLastOpenedBySensor(RestoreEntity, CoordinatorEntity[RemootioCoordinator], SensorEntity):
    """[Maui] What opened the gate last.

    State: "Key 5 (unique key, wifi)", "Home Assistant", "Remootio automation",
    "Manual button" or "Not via Remootio" (gate remote, keypad, by hand).
    Attributes carry the raw key number/type/via so names can be mapped in HA.
    """

    _attr_has_entity_name = True
    _attr_icon = "mdi:account-key"
    _attr_translation_key = "last_opened_by"

    def __init__(self, coordinator: RemootioCoordinator) -> None:
        super().__init__(coordinator)
        self._attr_unique_id = f"remootio_{coordinator.host.replace('.', '_')}_last_opened_by"
        self._op: dict | None = None
        self._restored: str | None = None

    @property
    def device_info(self) -> DeviceInfo:
        return self.coordinator.device_info

    @staticmethod
    def _describe(op: dict) -> str:
        source = op.get("source")
        if source == "not via remootio":
            return "Not via Remootio"
        if source == "manual button":
            return "Manual button"
        key_type = op.get("key_type")
        if key_type == "api key":
            return "Home Assistant"
        if key_type == "automation":
            return "Remootio automation"
        if key_type == "smart home":
            return "Smart home (Alexa/Google)"
        held = " — kept open" if op.get("held") else ""
        return f"Key {op.get('key_nr')} ({key_type}, {op.get('via')}){held}"

    @property
    def native_value(self) -> str | None:
        if self._op is not None:
            return self._describe(self._op)
        return self._restored

    @property
    def extra_state_attributes(self) -> dict:
        op = self._op or {}
        return {
            "key_nr": op.get("key_nr"),
            "key_type": op.get("key_type"),
            "via": op.get("via"),
            "event": op.get("event"),
            "held": op.get("held"),
            "at": op.get("at"),
        }

    async def async_added_to_hass(self) -> None:
        await super().async_added_to_hass()
        last = await self.async_get_last_state()
        if last and last.state not in (None, "unknown", "unavailable"):
            self._restored = last.state
            attrs = dict(last.attributes)
            if attrs.get("at"):
                self._op = {k: attrs.get(k) for k in ("key_nr", "key_type", "via", "event", "held", "at")}
                self._op["source"] = (
                    "not via remootio" if last.state == "Not via Remootio"
                    else "manual button" if last.state == "Manual button" else "remootio"
                )
        self.async_on_remove(
            async_dispatcher_connect(
                self.hass,
                f"{SIGNAL_REMOOTIO_OPERATED}_{self.coordinator.host}",
                self._handle_operated,
            )
        )

    @callback
    def _handle_operated(self, op: dict) -> None:
        self._op = dict(op)
        self.async_write_ha_state()
