"""Authenticated archive endpoints."""
from time import time

import voluptuous as vol
from homeassistant.auth.permissions.const import POLICY_READ
from homeassistant.components import websocket_api
from homeassistant.core import callback

from .const import DOMAIN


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
    for handler in (history, clear_history):
        websocket_api.async_register_command(hass, handler)
