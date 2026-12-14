from datetime import datetime, timezone

from custom_components.meshcore_dashboard.archive import MessageArchive, normalize

NOW = 1900000000.0


def message(**changes):
    return {"entry_id": "usb", "entity_id": "binary_sensor.usb_channel_0", "message_type": "channel", "channel_idx": 0, "message": "Hello <script>", "timestamp": NOW, **changes}


def test_regions_survive_partial_updates_and_reload_without_keys():
    archive = MessageArchive()
    archive.add(message(send_id="scope", outgoing=True, scope="pl-mz"), NOW)
    archive.add(message(send_id="scope", rx_log_data=[{"flood_scope": "#waw", "region_scope": True, "route_type": 0, "scope_matches": ["#waw"], "scope_key": "secret"}]), NOW)
    loaded = MessageArchive()
    loaded.load(archive.dump(NOW), NOW)
    row = loaded.query("usb", "channel", "0", NOW)[0]
    assert row["scope"] == "pl-mz"
    assert row["rx_log_data"] == [{"flood_scope": "#waw", "region_scope": True, "route_type": 0, "scope_matches": ["#waw"]}]
    assert "scope" not in normalize(message(), NOW)
    assert normalize(message(scope=None), NOW)["scope"] is None
    assert "scope" not in normalize(message(scope="x" * 129), NOW)
    assert "scope" not in normalize(message(scope={"key": "secret"}), NOW)
    assert normalize(message(path_hash_mode=1, path_hash_size=2), NOW)["path_hash_size"] == 2
    assert "path_hash_mode" not in normalize(message(path_hash_mode=True), NOW)


def test_zero_channel_and_missing_or_invalid_values():
    assert normalize(message(), NOW)["channel_idx"] == 0
    for data in (None, {}, message(channel_idx=True), message(channel_idx=256), message(message=None), message(message_type="other")):
        assert normalize(data, NOW) is None


def test_private_prefix_and_no_secret_fields():
    result = normalize(message(message_type="direct", pubkey_prefix="AABBCCDDEEFF1234", channel_secret="secret", private_key="hidden", command="private command"), NOW)
    assert result["pubkey_prefix"] == "aabbccddeeff"
    assert "channel_secret" not in result and "private_key" not in result and "command" not in result
    assert normalize(message(message_type="direct", pubkey_prefix="ab"), NOW) is None


def test_scope_direction_and_delivery_update():
    archive = MessageArchive()
    archive.add(message(send_id="send", outgoing=True), NOW)
    archive.add(message(send_id="send", snr=7), NOW)
    assert len(archive.records) == 1
    assert archive.query("usb", "channel", "0", NOW)[0]["outgoing"] is True
    assert archive.query("ble", "channel", "0", NOW) == []
    assert archive.query("usb", "channel", "1", NOW) == []
    assert archive.add(message(send_id="send", snr=7), NOW) is False


def test_pruning_bounds_reload_and_defensive_copy():
    archive = MessageArchive(days=1, limit=100)
    for index in range(120):
        archive.add(message(timestamp=NOW - index, message=str(index)), NOW)
    assert len(archive.records) == 100
    archive.add(message(timestamp=NOW - 90000), NOW)
    assert len(archive.records) == 100
    saved = archive.dump(NOW)
    loaded = MessageArchive(days=1, limit=100)
    loaded.load(saved, NOW)
    assert loaded.dump(NOW) == saved
    rows = loaded.query("usb", "channel", "0", NOW)
    rows[0]["message"] = "changed"
    assert loaded.query("usb", "channel", "0", NOW)[0]["message"] != "changed"
    assert loaded.query("usb", "channel", "0", NOW, since=NOW - 10)
    loaded.prune(NOW + 90000)
    assert not loaded.records


def test_clear_scope_and_corrupt_saved_data():
    archive = MessageArchive()
    archive.load({"messages": [None, "bad", message(), message(entry_id="ble")]}, NOW)
    archive.clear("usb")
    assert not archive.query("usb", "channel", "0", NOW)
    assert archive.query("ble", "channel", "0", NOW)
    archive.clear()
    assert archive.dump(NOW) == {"messages": []}


def test_delivery_flags_and_route_width_survive_restart():
    archive = MessageArchive()
    archive.add(message(send_id="channel", outgoing=True, progressive=False, collecting=True, repeats_observable=True), NOW)
    assert archive.query("usb", "channel", "0", NOW)[0]["collecting"] is True
    archive.add(message(send_id="channel", progressive=False, repeater_count=1, rx_log_data=[{"path": "aabb", "path_len": 1, "path_hash_size": 2, "snr": 9}]), NOW)
    archive.add(message(message_type="direct", pubkey_prefix="123456789abc", send_id="dm", outgoing=True, ack_received=True), NOW)
    loaded = MessageArchive()
    loaded.load(archive.dump(NOW), NOW)
    channel = loaded.query("usb", "channel", "0", NOW)[0]
    assert channel["outgoing"] is True
    assert channel["collecting"] is False
    assert channel["repeats_observable"] is True
    assert channel["rx_log_data"][0]["path_hash_size"] == 2
    assert loaded.query("usb", "direct", "123456789abc", NOW)[0]["ack_received"] is True
