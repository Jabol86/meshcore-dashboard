"""Authenticated archive endpoints."""
from time import time
import math

import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import callback

from .const import DOMAIN
from .archive import timestamp


def get_runtime(hass, connection, msg):
    runtime = hass.data.get(DOMAIN, {}).get("runtime")
    if runtime is None or not runtime.active:
        connection.send_error(msg["id"], "not_loaded", "MeshCore Dashboard is not loaded")
        return None
    return runtime


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/history", vol.Required("entry_id"): str, vol.Required("mode"): vol.In(["channel", "direct"]), vol.Required("target"): str, vol.Optional("limit", default=300): vol.All(vol.Coerce(int), vol.Range(min=1, max=500)), vol.Optional("since", default=0): vol.All(vol.Coerce(float), vol.Range(min=0))})
@callback
def history(hass, connection, msg):
    runtime = get_runtime(hass, connection, msg)
    if runtime is None:
        return
    if not runtime.accepts_entry(msg["entry_id"]):
        connection.send_error(msg["id"], "companion_not_configured", "Companion is not configured for this dashboard")
        return
    records = runtime.archive.query(msg["entry_id"], msg["mode"], msg["target"], time(), limit=500, since=msg["since"])
    user = connection.user
    if not user.is_admin:
        records = [row for row in records if row.get("entity_id") and user.permissions.check_entity(row["entity_id"], POLICY_READ)]
    connection.send_result(msg["id"], {"enabled": runtime.options["archive_enabled"], "messages": records[-msg["limit"]:]})


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/clear_history", vol.Optional("entry_id"): str})
@websocket_api.require_admin
@websocket_api.async_response
async def clear_history(hass, connection, msg):
    runtime = get_runtime(hass, connection, msg)
    if runtime is None:
        return
    runtime.archive.clear(msg.get("entry_id"))
    await runtime.store.async_save(runtime.archive.dump(time()))
    connection.send_result(msg["id"], {"cleared": True})


@callback
def register(hass):
    for handler in (history, clear_history, channel_activity):
        websocket_api.async_register_command(hass, handler)


def channel_key(value):
    if not isinstance(value, str) or not 1 <= len(value) <= 3 or not value.isascii() or not value.isdecimal() or str(int(value)) != value or int(value) > 255:
        raise vol.Invalid("invalid channel index")
    return value


def finite_timestamp(value):
    if not math.isfinite(value):
        raise vol.Invalid("invalid timestamp")
    return value


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/channel_activity", vol.Required("entry_id"): str, vol.Required("since"): vol.All({channel_key: vol.All(vol.Coerce(float), vol.Range(min=0), finite_timestamp)}, vol.Length(max=256))})
@callback
def channel_activity(hass, connection, msg):
    """Count unique incoming archived messages without exposing hidden entities."""
    runtime = get_runtime(hass, connection, msg)
    if runtime is None:
        return
    if not runtime.accepts_entry(msg["entry_id"]):
        connection.send_error(msg["id"], "companion_not_configured", "Companion is not configured for this dashboard")
        return
    now = time()
    runtime.archive.prune(now)
    counts = dict.fromkeys(msg["since"], 0)
    for row in runtime.archive.records.values():
        target = str(row.get("channel_idx"))
        if row["entry_id"] != msg["entry_id"] or row["message_type"] != "channel" or row["outgoing"] or target not in counts:
            continue
        if not connection.user.is_admin and (not row.get("entity_id") or not connection.user.permissions.check_entity(row["entity_id"], POLICY_READ)):
            continue
        if timestamp(row["timestamp"], now) > msg["since"][target]:
            counts[target] += 1
    connection.send_result(msg["id"], {"enabled": runtime.options["archive_enabled"], "counts": counts})
