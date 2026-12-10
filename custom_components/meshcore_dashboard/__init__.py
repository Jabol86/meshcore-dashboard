"""MeshCore Dashboard: automatically registered panel with local archive."""
from pathlib import Path
import logging

from homeassistant.components import frontend, panel_custom
from homeassistant.components.http import StaticPathConfig
from homeassistant.exceptions import ConfigEntryNotReady
from homeassistant.helpers.storage import Store

from .const import DOMAIN, PANEL_PATH, STATIC_URL, STORAGE_KEY, VERSION
from .runtime import Runtime
from .websocket import register

_LOGGER = logging.getLogger(__name__)


async def async_setup(hass, config):
    data = hass.data.setdefault(DOMAIN, {})
    if not data.get("websocket_registered"):
        register(hass)
        data["websocket_registered"] = True
    return True


async def async_setup_entry(hass, entry):
    data = hass.data.setdefault(DOMAIN, {})
    if data.get("runtime"):
        return False
    # Never replace another integration's panel or an existing user's panel.
    if PANEL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
        _LOGGER.error("The sidebar path /%s is already in use", PANEL_PATH)
        return False
    runtime = Runtime(hass, entry)
    try:
        await runtime.start()
        if not data.get("static_registered"):
            await hass.http.async_register_static_paths([StaticPathConfig(STATIC_URL, str(Path(__file__).parent / "frontend"), False)])
            data["static_registered"] = True
        await panel_custom.async_register_panel(hass, webcomponent_name="meshcore-dashboard-panel", frontend_url_path=PANEL_PATH, sidebar_title=runtime.options["title"], sidebar_icon="mdi:radio-tower", module_url=f"{STATIC_URL}/meshcore-dashboard-loader.js?v={VERSION}", config={"view": "overview", "integration_backend": True, "companion_ids": runtime.options.get("companion_ids", [])}, require_admin=False)
    except Exception as error:
        if runtime.active:
            await runtime.stop()
        raise ConfigEntryNotReady("Could not load MeshCore Dashboard") from error
    data["runtime"] = runtime
    data["owner"] = entry.entry_id
    entry.async_on_unload(entry.add_update_listener(_updated))
    return True


async def _updated(hass, entry):
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass, entry):
    data = hass.data.get(DOMAIN, {})
    if data.get("owner") != entry.entry_id:
        return True
    runtime = data.pop("runtime", None)
    data.pop("owner", None)
    frontend.async_remove_panel(hass, PANEL_PATH)
    if runtime:
        await runtime.stop()
    return True


async def async_remove_entry(hass, entry):
    """Removing the config entry deletes its message archive."""
    await Store(hass, 1, STORAGE_KEY).async_remove()
