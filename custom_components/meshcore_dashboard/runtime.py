"""Home Assistant lifetime and archive storage."""
from __future__ import annotations

from time import time

from homeassistant.core import callback
from homeassistant.helpers.storage import Store

from .archive import MessageArchive, normalize
from .const import DEFAULTS, STORAGE_KEY


class Runtime:
    def __init__(self, hass, entry):
        self.hass = hass
        self.entry = entry
        self.options = {**DEFAULTS, **entry.data, **entry.options}
        self.archive = MessageArchive(self.options["archive_days"], self.options["archive_limit"])
        self.store = Store(hass, 1, STORAGE_KEY)
        self.unsubs = []
        self.active = False

    async def start(self):
        # Subscribe before awaiting storage so messages received during load are merged.
        self.active = True
        self.unsubs = [self.hass.bus.async_listen(name, self.handle) for name in ("meshcore_message", "meshcore_delivery_update")]
        self.unsubs.append(self.hass.bus.async_listen("meshcore_message_sent", self.handle_sent))
        try:
            saved = await self.store.async_load()
            live = self.archive.dump(time())
            self.archive.load(saved, time())
            self.archive.load(live, time())
        except Exception:
            await self.stop(save=False)
            raise

    @callback
    def handle_sent(self, event):
        # The upstream logbook event drops send scope. Keep it by send_id before
        # its later message/delivery updates arrive, also with the panel closed.
        # Do not publish a second message event to external consumers.
        if not self.active or not self.options["archive_enabled"] or not self.accepts_entry(event.data.get("entry_id")):
            return
        if event.data.get("message_type") != "channel" or not event.data.get("send_id"):
            return
        if self.archive.add({**event.data, "outgoing": True}, time()):
            self.store.async_delay_save(lambda: self.archive.dump(time()), 5)

    @callback
    def handle(self, event):
        if not self.active:
            return
        if not self.accepts_entry(event.data.get("entry_id")):
            return
        message = normalize(dict(event.data), time())
        if message is None:
            return
        if self.options["archive_enabled"] and self.archive.add(dict(event.data), time()):
            self.store.async_delay_save(lambda: self.archive.dump(time()), 5)
        # Documented interface for separate, privately installed consumers.
        self.hass.bus.async_fire("meshcore_dashboard_message", {**message, "api_version": 1, "update": event.event_type == "meshcore_delivery_update"})

    def accepts_entry(self, entry_id):
        selected = self.options.get("companion_ids", [])
        return isinstance(entry_id, str) and (not selected or entry_id in selected) and any(entry.entry_id == entry_id for entry in self.hass.config_entries.async_entries("meshcore"))
    async def stop(self, save=True):
        self.active = False
        for unsub in self.unsubs:
            unsub()
        self.unsubs.clear()
        if save:
            await self.store.async_save(self.archive.dump(time()))
