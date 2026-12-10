"""One dashboard; multiple companions managed by meshcore-ha."""
import voluptuous as vol

from homeassistant import config_entries
from homeassistant.core import callback
from homeassistant.helpers import config_validation as cv

from .const import DEFAULTS, DOMAIN


def companion_choices(hass):
    return {entry.entry_id: f"{entry.title} ({entry.entry_id[:8]})" for entry in hass.config_entries.async_entries("meshcore")}


def schema(hass, current):
    values = {**DEFAULTS, **current}
    return vol.Schema({
        vol.Required("title", default=values["title"]): vol.All(cv.string, vol.Length(min=1, max=40)),
        vol.Optional("companion_ids", default=values.get("companion_ids", [])): cv.multi_select(companion_choices(hass)),
        vol.Required("archive_enabled", default=values["archive_enabled"]): bool,
        vol.Required("archive_days", default=values["archive_days"]): vol.All(vol.Coerce(int), vol.Range(min=1, max=30)),
        vol.Required("archive_limit", default=values["archive_limit"]): vol.All(vol.Coerce(int), vol.Range(min=100, max=20000)),
    })


class ConfigFlow(config_entries.ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input=None):
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()
        errors = {}
        if not companion_choices(self.hass):
            errors["base"] = "meshcore_required"
        elif user_input is not None:
            user_input["title"] = user_input["title"].strip()
            if not user_input["title"]:
                errors["title"] = "invalid_title"
            else:
                return self.async_create_entry(title=user_input["title"], data=user_input)
        return self.async_show_form(step_id="user", data_schema=schema(self.hass, user_input or {}), errors=errors)

    @staticmethod
    @callback
    def async_get_options_flow(config_entry):
        return OptionsFlow(config_entry)


class OptionsFlow(config_entries.OptionsFlow):
    def __init__(self, entry):
        self._entry = entry

    async def async_step_init(self, user_input=None):
        errors = {}
        if user_input is not None:
            user_input["title"] = user_input["title"].strip()
            if not user_input["title"]:
                errors["title"] = "invalid_title"
            else:
                return self.async_create_entry(title="", data=user_input)
        current = user_input or {**self._entry.data, **self._entry.options}
        # A companion removed through meshcore-ha must not break the options form.
        choices = companion_choices(self.hass)
        current = {**current, "companion_ids": [entry for entry in current.get("companion_ids", []) if entry in choices]}
        return self.async_show_form(step_id="init", data_schema=schema(self.hass, current), errors=errors)
