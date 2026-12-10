"""Lightweight HA contract doubles. These tests do not boot Home Assistant."""
import asyncio
from copy import deepcopy
import importlib
import inspect
from pathlib import Path
import sys
from types import ModuleType, SimpleNamespace

import pytest
import voluptuous as vol


def module(name, **values):
    result = ModuleType(name)
    result.__dict__.update(values)
    sys.modules[name] = result
    return result


class Flow:
    def __init_subclass__(cls, **kwargs):
        super().__init_subclass__()

    async def async_set_unique_id(self, value):
        self.unique_id = value

    def _abort_if_unique_id_configured(self):
        if getattr(self.hass, "already_configured", False):
            raise ValueError("already_configured")

    def async_show_form(self, **kwargs):
        return {"type": "form", **kwargs}

    def async_create_entry(self, **kwargs):
        return {"type": "create_entry", **kwargs}


class Store:
    files = {}
    fail_load = False

    def __init__(self, hass, version, key):
        self.key = key
        self.pending = None
        self.saves = 0

    async def async_load(self):
        if self.fail_load:
            raise OSError("read_failed")
        return deepcopy(self.files.get(self.key))

    def async_delay_save(self, callback, delay):
        self.pending = callback

    async def async_save(self, data):
        self.pending = None
        self.saves += 1
        self.files[self.key] = deepcopy(data)

    async def async_remove(self):
        self.files.pop(self.key, None)


def websocket_command(schema):
    def wrap(func):
        func.schema = vol.Schema({vol.Required("id"): int, **schema})
        return func
    return wrap


def require_admin(func):
    async def wrapped(*args):
        hass, connection, msg = args
        if not connection.user.is_admin:
            connection.send_error(msg["id"], "unauthorized", "Admin required")
            return
        return await func(*args)
    return wrapped


def callback(func):
    return func


def register_panel(hass, **values):
    async def register():
        hass.data.setdefault("frontend_panels", {})[values["frontend_url_path"]] = values
    return register()


class StaticPath:
    def __init__(self, url_path, path, cache_headers):
        self.url_path, self.path, self.cache_headers = url_path, path, cache_headers


module("homeassistant", __path__=[])
module("homeassistant.core", callback=callback)
module("homeassistant.config_entries", ConfigFlow=Flow, OptionsFlow=Flow)
module("homeassistant.components", __path__=[])
module("homeassistant.components.http", StaticPathConfig=StaticPath)
module("homeassistant.components.frontend", DATA_PANELS="frontend_panels", async_remove_panel=lambda hass, path: hass.data.get("frontend_panels", {}).pop(path, None))
module("homeassistant.components.panel_custom", async_register_panel=register_panel)
module("homeassistant.components.websocket_api", websocket_command=websocket_command, require_admin=require_admin, async_response=callback, async_register_command=lambda hass, handler: hass.commands.append(handler))
module("homeassistant.helpers", __path__=[])
module("homeassistant.helpers.storage", Store=Store)
module("homeassistant.helpers.config_validation", string=str, multi_select=lambda choices: vol.All(list, lambda selected: selected if all(item in choices for item in selected) else (_ for _ in ()).throw(vol.Invalid("unknown_entry"))))
module("homeassistant.exceptions", ConfigEntryNotReady=type("ConfigEntryNotReady", (Exception,), {}))
module("homeassistant.auth", __path__=[])
module("homeassistant.auth.permissions", __path__=[])
module("homeassistant.auth.permissions.const", POLICY_READ="read")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
integration = importlib.import_module("custom_components.meshcore_dashboard")


class Bus:
    def __init__(self):
        self.listeners = {}
        self.events = []

    def async_listen(self, name, handler):
        self.listeners.setdefault(name, []).append(handler)
        return lambda: self.listeners[name].remove(handler)

    def async_fire(self, name, data):
        self.events.append((name, data))
        for handler in list(self.listeners.get(name, [])):
            handler(SimpleNamespace(event_type=name, data=data))


class Connection:
    def __init__(self, admin=True, allowed=()):
        self.user = SimpleNamespace(is_admin=admin, permissions=SimpleNamespace(check_entity=lambda entity, policy: entity in allowed))
        self.results = []
        self.errors = []

    def send_result(self, *args):
        self.results.append(args)

    def send_error(self, *args):
        self.errors.append(args)


@pytest.fixture
def harness():
    Store.files = {}
    Store.fail_load = False
    companions = [SimpleNamespace(entry_id="usb", title="USB Companion"), SimpleNamespace(entry_id="ble", title="BLE Companion"), SimpleNamespace(entry_id="tcp", title="Wi-Fi Companion")]
    async def reload(entry_id):
        return True
    async def paths(items):
        hass.paths.extend(items)
    hass = SimpleNamespace(data={}, commands=[], paths=[], bus=Bus(), config_entries=SimpleNamespace(async_entries=lambda domain: companions if domain == "meshcore" else [], async_reload=reload), http=SimpleNamespace(async_register_static_paths=paths))
    entry = SimpleNamespace(entry_id="dashboard", data={}, options={}, async_on_unload=lambda unsub: None, add_update_listener=lambda handler: (lambda: None))
    return SimpleNamespace(hass=hass, entry=entry, companions=companions, integration=integration, Store=Store, Connection=Connection)
