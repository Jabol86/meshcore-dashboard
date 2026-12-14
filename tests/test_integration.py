import json
from pathlib import Path
from time import time

import pytest

from custom_components.meshcore_dashboard.const import DOMAIN, PANEL_PATH, STORAGE_KEY, VERSION
from custom_components.meshcore_dashboard.config_flow import ConfigFlow, OptionsFlow
from custom_components.meshcore_dashboard.runtime import Runtime
from custom_components.meshcore_dashboard import websocket


def data(**changes):
    return {"entry_id": "usb", "entity_id": "binary_sensor.usb_0", "message_type": "channel", "channel_idx": 0, "message": "before opening dashboard", "timestamp": time(), **changes}


async def test_setup_archive_restart_and_cleanup(harness):
    h, entry, integration = harness.hass, harness.entry, harness.integration
    assert await integration.async_setup(h, {})
    assert len(h.commands) == 3
    assert await integration.async_setup_entry(h, entry)
    panel = h.data["frontend_panels"][PANEL_PATH]
    assert panel["config"]["integration_backend"] is True
    assert panel["webcomponent_name"] == "meshcore-dashboard-panel"
    assert len(h.paths) == 1
    h.bus.async_fire("meshcore_message", data())
    runtime = h.data[DOMAIN]["runtime"]
    assert len(runtime.archive.records) == 1
    forwarded = [d for name, d in h.bus.events if name == "meshcore_dashboard_message"]
    assert forwarded[0]["api_version"] == 1 and forwarded[0]["update"] is False
    assert await integration.async_unload_entry(h, entry)
    assert not h.bus.listeners["meshcore_message"] and not h.bus.listeners["meshcore_delivery_update"]
    assert PANEL_PATH not in h.data["frontend_panels"]
    assert await integration.async_setup_entry(h, entry)
    assert len(h.paths) == 1
    assert len(h.data[DOMAIN]["runtime"].archive.records) == 1
    await integration.async_unload_entry(h, entry)
    await integration.async_remove_entry(h, entry)
    assert STORAGE_KEY not in harness.Store.files


async def test_companion_selection_and_disabled_archive(harness):
    harness.entry.options = {"companion_ids": ["usb"], "archive_enabled": False}
    runtime = Runtime(harness.hass, harness.entry)
    await runtime.start()
    harness.hass.bus.async_fire("meshcore_message", data(entry_id="ble"))
    harness.hass.bus.async_fire("meshcore_message", data(entry_id="unknown"))
    harness.hass.bus.async_fire("meshcore_message", data())
    assert not runtime.archive.records
    assert len([1 for name, _ in harness.hass.bus.events if name == "meshcore_dashboard_message"]) == 1
    await runtime.stop()


async def test_sent_scope_archived_with_panel_closed_without_duplicate_public_event(harness):
    h = harness.hass
    runtime = Runtime(h, harness.entry)
    await runtime.start()
    h.bus.async_fire("meshcore_message_sent", data(send_id="tx", scope="pl-mz"))
    h.bus.async_fire("meshcore_message_sent", data(entry_id="unknown", send_id="other", scope="waw"))
    assert len(runtime.archive.records) == 1
    assert not [d for name, d in h.bus.events if name == "meshcore_dashboard_message"]
    h.bus.async_fire("meshcore_message", data(send_id="tx", outgoing=True))
    rows = runtime.archive.query("usb", "channel", "0", time())
    assert len(rows) == 1 and rows[0]["scope"] == "pl-mz" and rows[0]["outgoing"] is True
    assert len([d for name, d in h.bus.events if name == "meshcore_dashboard_message"]) == 1
    await runtime.stop()
    assert not h.bus.listeners["meshcore_message_sent"]


async def test_read_permissions_and_admin_clear(harness):
    h = harness.hass
    runtime = Runtime(h, harness.entry)
    await runtime.start()
    h.data[DOMAIN] = {"runtime": runtime}
    h.bus.async_fire("meshcore_message", data())
    msg = {"id": 1, "type": "meshcore_dashboard/history", "entry_id": "usb", "mode": "channel", "target": "0", "limit": 300, "since": 0}
    denied = harness.Connection(admin=False)
    websocket.history(h, denied, msg)
    assert denied.results[0][1]["messages"] == []
    allowed = harness.Connection(admin=False, allowed=["binary_sensor.usb_0"])
    websocket.history(h, allowed, msg)
    assert len(allowed.results[0][1]["messages"]) == 1
    await websocket.clear_history(h, allowed, {"id": 2})
    assert allowed.errors[0][1] == "unauthorized"
    admin = harness.Connection()
    await websocket.clear_history(h, admin, {"id": 3, "entry_id": "usb"})
    assert not runtime.archive.records
    await runtime.stop()


async def test_channel_unread_counts_are_deduplicated_incoming_scoped_and_permission_filtered(harness):
    import voluptuous as vol
    valid = {"id": 1, "type": "meshcore_dashboard/channel_activity", "entry_id": "usb", "since": {"0": 0, "255": 1}}
    assert websocket.channel_activity.schema(valid)["since"] == {"0": 0, "255": 1}
    for since in ({"256": 0}, {"00": 0}, {"-1": 0}, {"0": float("inf")}, {"0": float("nan")}, {"0": -1}):
        with pytest.raises(vol.Invalid):
            websocket.channel_activity.schema({**valid, "since": since})
    h = harness.hass
    runtime = Runtime(h, harness.entry)
    await runtime.start()
    h.data[DOMAIN] = {"runtime": runtime}
    now = time()
    first = data(timestamp=now, message="incoming")
    h.bus.async_fire("meshcore_message", first)
    h.bus.async_fire("meshcore_delivery_update", {**first, "repeater_count": 2})
    h.bus.async_fire("meshcore_message", data(timestamp=now, outgoing=True, send_id="own"))
    h.bus.async_fire("meshcore_message", data(timestamp=now, entry_id="ble"))
    h.bus.async_fire("meshcore_message", data(timestamp=now, channel_idx=1, entity_id="binary_sensor.hidden"))
    request = {"id": 1, "entry_id": "usb", "since": {"0": now - 1, "1": now - 1}}
    admin = harness.Connection()
    websocket.channel_activity(h, admin, request)
    assert admin.results[0][1]["counts"] == {"0": 1, "1": 1}
    reader = harness.Connection(admin=False, allowed=["binary_sensor.usb_0"])
    websocket.channel_activity(h, reader, request)
    assert reader.results[0][1]["counts"] == {"0": 1, "1": 0}
    websocket.channel_activity(h, admin, {**request, "since": {"0": now + 1}})
    assert admin.results[-1][1]["counts"] == {"0": 0}
    websocket.channel_activity(h, admin, {**request, "entry_id": "not-configured"})
    assert admin.errors[-1][1] == "companion_not_configured"
    await runtime.stop()


async def test_panel_conflict_and_load_failure_do_not_overwrite(harness):
    h = harness.hass
    h.data["frontend_panels"] = {PANEL_PATH: {"existing": True}}
    assert await harness.integration.async_setup_entry(h, harness.entry) is False
    assert h.data["frontend_panels"][PANEL_PATH] == {"existing": True}
    h.data["frontend_panels"] = {}
    harness.Store.files[STORAGE_KEY] = {"messages": ["sentinel"]}
    harness.Store.fail_load = True
    with pytest.raises(Exception):
        await harness.integration.async_setup_entry(h, harness.entry)
    assert harness.Store.files[STORAGE_KEY] == {"messages": ["sentinel"]}
    assert not h.bus.listeners["meshcore_message"]


async def test_config_flow_requires_companion_and_supports_multiple(harness):
    flow = ConfigFlow()
    flow.hass = harness.hass
    form = await flow.async_step_user()
    values = form["data_schema"]({"title": "Mesh", "companion_ids": ["usb", "ble", "tcp"], "archive_enabled": True, "archive_days": 7, "archive_limit": 1000})
    assert (await flow.async_step_user(values))["type"] == "create_entry"
    harness.companions.clear()
    assert (await flow.async_step_user())["errors"]["base"] == "meshcore_required"


async def test_options_removed_companions_are_filtered(harness):
    harness.entry.options = {"companion_ids": ["deleted", "usb"]}
    flow = OptionsFlow(harness.entry)
    flow.hass = harness.hass
    form = await flow.async_step_init()
    values = form["data_schema"]({})
    assert values["companion_ids"] == ["usb"]


def test_distribution_structure_and_no_embedded_bot():
    root = Path(__file__).resolve().parents[1]
    component = root / "custom_components/meshcore_dashboard"
    manifest = json.loads((component / "manifest.json").read_text())
    assert manifest["domain"] == DOMAIN and manifest["version"] == VERSION
    assert "meshcore" in manifest["dependencies"] and manifest["config_flow"]
    assert len(list((root / "custom_components").iterdir())) == 1
    assert "MIT License" in (root / "LICENSE").read_text()
    for file in component.rglob("*"):
        if file.suffix in (".py", ".js", ".json"):
            text = file.read_text(encoding="utf8")
            assert "meshcore_bot" not in text and "bot_set" not in text
    assert not (component / "bot.py").exists()
