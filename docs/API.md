# MeshCore Dashboard API v1

This is an interoperability interface, not an embedded bot. A separate local/private integration can subscribe to it without publishing its implementation.

## Message event

HA event: `meshcore_dashboard_message`.

- `api_version`: `1`.
- `update`: `false` for an original `meshcore_message`, `true` for a `meshcore_delivery_update`.
- `entry_id`: the MeshCore config-entry ID, required for routing a response to the correct companion.
- `message_type`: `channel` or `direct`.
- `channel_idx`: integer, including valid index `0`, for channel messages.
- `pubkey_prefix`: 12 lower-case hexadecimal characters for direct messages.
- `message`, ISO `timestamp`, boolean `outgoing`.
- Optional `entity_id`, `sender_name`, `send_id`, `signature`, `author`, `snr`, `rssi`, `hop_count`, `repeater_count`, `rx_log_data`.
- Optional channel region metadata: `scope`, `flood_scope`, `region_scope`, `route_type`, `scope_matches`; also retained per `rx_log_data` entry when upstream provides it. Missing metadata does not mean unscoped. Names describe flood scope, not geographic location; received scope does not prove original send scope. Keys are never retained.

The archive also observes `meshcore_message_sent` to preserve outgoing `scope` by `send_id` before upstream logbook/delivery updates, which can omit that field. This archive-only observation does not generate an additional public API event. Thus history may contain sent scope even when a live upstream message event omitted it.

Events are emitted only for known companion entries included in the dashboard configuration, while the integration is running. They are emitted even when archiving is disabled. Delivery updates and repeated upstream events are not new commands; consumers must deduplicate and explicitly filter `update` and `outgoing`. Sender display names on channels do not authenticate a person.

Use the existing public meshcore-ha services to send messages, with an explicit `entry_id`. This integration does not add a radio-write bypass or automatic reply service.

## History WebSocket command

Authenticated HA WebSocket request:

```json
{
  "id": 1,
  "type": "meshcore_dashboard/history",
  "entry_id": "MESHCORE_CONFIG_ENTRY_ID",
  "mode": "channel",
  "target": "0",
  "limit": 300,
  "since": 0
}
```

For `mode: "direct"`, `target` is the lower-case 12-character contact prefix. `limit` is 1–500; `since` is Unix seconds. Response: `{"enabled": true, "messages": [...]}`. `enabled` reports whether new archiving is enabled, not whether old records exist.

Non-administrators receive only records whose `entity_id` they can read. Message records without an entity ID are returned only to administrators. Unknown or excluded companions return `companion_not_configured`; an unloaded integration returns `not_loaded`.

## Clearing history

Administrators only:

```json
{"id": 2, "type": "meshcore_dashboard/clear_history", "entry_id": "MESHCORE_CONFIG_ENTRY_ID"}
```

Omitting `entry_id` clears the integration's entire server archive. This does not clear local copies in other browsers or old Recorder/Logbook entries. New arriving events can create new records immediately after clearing.

No authentication credentials, channel secrets or private keys are included in this API. Authorization for the original meshcore-ha services remains with that integration.

## Channel activity / unread counts

Authenticated WebSocket: `{"id": 2, "type": "meshcore_dashboard/channel_activity", "entry_id": "MESHCORE_CONFIG_ENTRY_ID", "since": {"0": 1900000000.0, "1": 1900000010.0}}`.

`since` maps up to 256 channel indices (0–255 as strings) to finite non-negative Unix timestamps. Response: `{"enabled": true, "counts": {"0": 2, "1": 0}}`. Counts include only unique incoming channel messages newer than the supplied watermark, from the retained archive. Companion scope and entity read permissions match the history endpoint. Counts reveal neither messages nor inaccessible entities. There is no global read/unread state on HA: the dashboard keeps visit marks and last selected channel in browser storage, separately per HA user/companion/channel identity. First visit initializes marks to the present. An open channel is marked read only while the page is visible. This does not synchronize read status across browsers.
