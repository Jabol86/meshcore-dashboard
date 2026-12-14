"""Bounded message archive. No Home Assistant imports or private MeshCore API."""
from __future__ import annotations

from copy import deepcopy
from datetime import datetime, timezone
import math
import re
from typing import Any

HEX = re.compile(r"^[a-f0-9]{12,64}$", re.I)


def region_metadata(data: dict) -> dict:
    """Keep region names and routing flags, never transport/channel keys."""
    result = {}
    for key in ("scope", "flood_scope"):
        value = data.get(key)
        if key in data and value is None:
            result[key] = None
        elif isinstance(value, str) and len(value) <= 128 and not any(ord(c) < 32 for c in value):
            result[key] = value
    if isinstance(data.get("region_scope"), bool):
        result["region_scope"] = data["region_scope"]
    route = data.get("route_type")
    if type(route) is int and 0 <= route <= 3:
        result["route_type"] = route
    if isinstance(data.get("scope_matches"), list):
        result["scope_matches"] = [v for v in data["scope_matches"][:8] if isinstance(v, str) and 0 < len(v) <= 128 and not any(ord(c) < 32 for c in v)]
    return result


def timestamp(value: Any, fallback: float) -> float:
    """Normalize SDK timestamps (seconds) and ISO timestamps."""
    try:
        if isinstance(value, bool):
            return fallback
        if isinstance(value, (int, float)):
            result = float(value)
        else:
            result = datetime.fromisoformat(str(value).replace("Z", "+00:00")).timestamp()
        return result if math.isfinite(result) and 0 < result <= fallback + 86400 else fallback
    except (ValueError, TypeError, OverflowError):
        return fallback


def normalize(data: Any, now: float) -> dict | None:
    """Whitelist public message metadata; never store command or channel secrets."""
    if not isinstance(data, dict):
        return None
    entry, kind, message = data.get("entry_id"), data.get("message_type"), data.get("message")
    if not isinstance(entry, str) or not entry or len(entry) > 128:
        return None
    if kind not in ("channel", "direct") or not isinstance(message, str) or len(message) > 8192:
        return None
    result = {"entry_id": entry, "message_type": kind, "message": message}
    if kind == "channel":
        result.update(region_metadata(data))
    if kind == "channel":
        index = data.get("channel_idx")
        if isinstance(index, bool) or not isinstance(index, int) or not 0 <= index <= 255:
            return None
        result["channel_idx"] = index
    else:
        key = data.get("pubkey_prefix") or data.get("contact_public_key")
        if not isinstance(key, str) or not HEX.fullmatch(key):
            return None
        result["pubkey_prefix"] = key.lower()[:12]
    at = timestamp(data.get("timestamp"), now)
    result["timestamp"] = datetime.fromtimestamp(at, timezone.utc).isoformat()
    result["outgoing"] = data.get("outgoing") is True
    for key in ("entity_id", "sender_name", "send_id", "signature", "author"):
        if isinstance(data.get(key), str):
            result[key] = data[key][:256]
    for key in ("snr", "rssi", "hop_count", "repeater_count"):
        value = data.get(key)
        if isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value):
            result[key] = value
    for key in ("path_hash_size", "path_hash_mode"):
        value = data.get(key)
        if type(value) is int and 0 <= value <= 3:
            result[key] = value
    for key in ("ack_received", "repeats_observable", "collecting", "progressive"):
        if isinstance(data.get(key), bool):
            result[key] = data[key]
    if data.get("progressive") is False and "collecting" not in data:
        result["collecting"] = False
    copies = data.get("rx_log_data")
    if isinstance(copies, list):
        result["rx_log_data"] = []
        for copy in copies[-8:]:
            if not isinstance(copy, dict):
                continue
            safe = region_metadata(copy)
            for key in ("snr", "rssi", "path_len", "path_hash_size"):
                value = copy.get(key)
                if isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(value):
                    safe[key] = value
            if isinstance(copy.get("path"), str):
                safe["path"] = copy["path"][:512]
            result["rx_log_data"].append(safe)
    return result


def key_for(message: dict) -> tuple:
    target = message.get("channel_idx") if message["message_type"] == "channel" else message["pubkey_prefix"]
    identity = ("send", message["send_id"]) if message.get("send_id") else ("recv", message.get("entity_id"), message["timestamp"], message["message"])
    return message["entry_id"], message["message_type"], target, identity


class MessageArchive:
    """Retain messages across dashboard sessions and HA restarts."""

    def __init__(self, days: int = 7, limit: int = 5000):
        self.days = max(1, min(int(days), 30))
        self.limit = max(100, min(int(limit), 20000))
        self.records: dict[tuple, dict] = {}

    def load(self, saved: Any, now: float) -> None:
        if isinstance(saved, dict) and isinstance(saved.get("messages"), list):
            for item in saved["messages"][-self.limit:]:
                self.add(item, now)
        self.prune(now)

    def add(self, data: Any, now: float) -> bool:
        message = normalize(data, now)
        if message is None or timestamp(message["timestamp"], now) < now - self.days * 86400:
            return False
        key = key_for(message)
        old = self.records.get(key)
        # A partial delivery update must preserve the direction of its original message.
        if old is not None and isinstance(data, dict) and "outgoing" not in data:
            message["outgoing"] = old["outgoing"]
        merged = {**(old or {}), **message}
        if old == merged:
            return False
        self.records[key] = merged
        self.prune(now)
        return True

    def prune(self, now: float) -> None:
        ordered = sorted((m for m in self.records.values() if timestamp(m["timestamp"], now) >= now - self.days * 86400), key=lambda m: m["timestamp"])[-self.limit:]
        self.records = {key_for(m): m for m in ordered}

    def query(self, entry: str, kind: str, target: str, now: float, limit: int = 300, since: float = 0) -> list[dict]:
        self.prune(now)
        rows = [m for m in self.records.values() if m["entry_id"] == entry and m["message_type"] == kind and str(m.get("channel_idx") if kind == "channel" else m.get("pubkey_prefix")) == target and timestamp(m["timestamp"], now) >= since]
        return deepcopy(rows[-max(1, min(int(limit), 500)):])

    def clear(self, entry: str | None = None) -> None:
        self.records = {k: m for k, m in self.records.items() if entry is not None and m["entry_id"] != entry}

    def dump(self, now: float) -> dict:
        self.prune(now)
        return {"messages": deepcopy(list(self.records.values()))}
