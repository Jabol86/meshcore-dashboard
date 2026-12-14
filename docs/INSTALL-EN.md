# MeshCore Dashboard — installation and usage

**Version 1.7.18 · [Polski](INSTALL-PL.md) · [Project home](../README.md)**

## 1. What you install

MeshCore Dashboard is a custom Home Assistant integration with a sidebar panel at `/meshcore-dashboard`. The separate **MeshCore / meshcore-ha** integration owns the radio connection. Dashboard uses its data and services. Configure one MeshCore connection per physical radio; Dashboard does not open a second connection.

Choose **Integration** in Marketplace/HACS. This is not a separate application installed from the system app/add-on store. Dashboard labels are currently Polish; integration setup and options have Polish and English translations.

## 2. Requirements

| Item | Requirement |
| --- | --- |
| Home Assistant | 2025.6.0 or newer; the local Hex integration icon needs HA 2026.3+ |
| Radio integration | Installed, working [meshcore-ha](https://github.com/meshcore-dev/meshcore-ha), 3.x; instructions checked against upstream 3.0.7 documentation |
| Radio | At least one MeshCore companion with firmware matching USB, BLE or TCP/Wi-Fi |
| HA account | Administrator for installation, configuration and administrative radio actions |
| Browser | A current desktop/mobile browser with JavaScript and local storage |
| Internet | Installation/dependency downloads, updates and OSM map tiles; the basic radio connection is local |

Back up your HA configuration before installing or upgrading. Dashboard needs no separate bot, MQTT server, external chat account or manually installed Python packages. HA installs radio dependencies with meshcore-ha.

### Companion connection

| MeshCore transport | What to prepare |
| --- | --- |
| USB | A host-accessible USB port, data-capable cable and USB companion firmware; a path such as `/dev/serial/by-id/...`, `/dev/ttyUSB0` or `/dev/ttyACM0`; upstream default speed: 115200 |
| BLE | A Bluetooth adapter accessible to the HA host and BLE companion firmware; device/address and pairing information where required. A Bluetooth proxy does not replace the adapter for PIN pairing. |
| Wi-Fi/TCP | A reachable radio/bridge host and TCP port, default 5000; firmware supporting that connection |

Pass the required device/adapter through to HA when using a VM or container. Wi-Fi here means the TCP transport to a companion or bridge supported by meshcore-ha. See the [upstream connection instructions](https://github.com/meshcore-dev/meshcore-ha/blob/main/docs/docs/installation.md) for current details and restrictions.

## 3. Install MeshCore first

1. Add `https://github.com/meshcore-dev/meshcore-ha` to Marketplace, or as a custom **Integration** in HACS. Manual installation is also documented upstream.
2. Install **MeshCore** and restart HA.
3. Open **Settings → Devices & services → Add integration → MeshCore**.
4. Choose `usb`, `ble` or `tcp` and enter the connection information.
5. Confirm that the companion connects and its data is available.
6. Add another **MeshCore** entry for each additional physical companion. Transport addresses and pairing credentials stay there.

Resolve radio connection problems before installing Dashboard. Dashboard cannot fix a USB driver, BLE range or an unreachable TCP host.

## 4. Install Dashboard — choose one method

### A. Built-in Marketplace

1. Open **Settings → Marketplace → Add from link**.
2. Add `https://github.com/Jabol86/meshcore-dashboard`. Connect GitHub if HA prompts you.
3. Select **Integration** if asked for the repository type.
4. Open **MeshCore Dashboard** and select **Install**.
5. Restart Home Assistant, then continue with section 5.

Add the repository by its link first; do not assume it is listed in the default catalog. See the [official Marketplace custom-repository guide](https://www.home-assistant.io/integrations/marketplace/#custom-repositories).

### B. HACS

If your installation uses HACS: **HACS → ⋮ → Custom repositories**. Add `https://github.com/Jabol86/meshcore-dashboard`, type **Integration**, download **MeshCore Dashboard** and restart HA. [HACS instructions](https://www.hacs.xyz/docs/faq/custom_repositories/).

### C. Manual installation

1. Open the [latest release](https://github.com/Jabol86/meshcore-dashboard/releases/latest).
2. Download **`meshcore-dashboard-1.7.18.zip`**, the manual-install package.
3. Extract and copy `custom_components/meshcore_dashboard` into your HA configuration folder. The manifest must end up at:

   ```text
   /config/custom_components/meshcore_dashboard/manifest.json
   ```

4. Do not leave an extra `meshcore-dashboard-1.7.18/custom_components/...` directory level inside `custom_components`.
5. Restart HA and configure the integration.

`meshcore_dashboard.zip` is a different package for Marketplace/HACS: component files are at the ZIP root. `checksums.txt` contains SHA-256 checksums for both packages. GitHub's automatic “Source code” archives are not the dedicated installation packages.

## 5. Initial configuration

1. **Settings → Devices & services → Add integration → MeshCore Dashboard**.
2. Set the panel title, default **MeshCore**.
3. Select companion entries. An empty selection includes all current and future MeshCore entries.
4. Configure archiving:

   | Setting | Default | Range |
   | --- | --- | --- |
   | Archive enabled | Yes | On/off |
   | Retention | 7 days | 1–30 days |
   | Message limit | 5000 total | 100–20000 |

5. Finish setup and open **MeshCore** in the sidebar. The panel URL is `/meshcore-dashboard`.
6. If you have multiple companions, choose the correct one in the top selector.

The panel and archive register automatically. Do not add `panel_custom`, Lovelace resources, files under `www`, or an archive automation. Change integration options later under **Devices & services → MeshCore Dashboard → Configure**.

## 6. Features and controls

### Three appearance themes

Use the palette icon in the top toolbar → **Wygląd panelu**. Select **Klasyczny** (Classic, the previous appearance following HA light/dark mode), **Jasny** (Light, white cards and navy/teal accents) or **Radiowy** (Radio, its own Dark/Light mode, RX/TX colors and Inter). The choice applies immediately and is stored in this browser per HA user. It does not change the overall HA theme, card layout, fields/options, draft, selected channel or radio configuration. Radio in Dark mode is the default if the browser has no saved preference. In Radio, use **Tryb Radiowego → Ciemny / Jasny** (Dark / Light). Radio Light keeps the same font and layout with colors adjusted for white cards. Previously saved Classic/Light choices are preserved. Inter is bundled locally and needs no external font server.


### Overview — Przegląd

- TX/RX counters, RX errors, signal, battery and other values provided by MeshCore. Radio counters include all radio traffic since its restart.
- Activity chart from HA history for available counters. A gap means missing measurements or a counter reset, not necessarily no radio traffic.
- **Wyświetlane parametry** (displayed metrics): independent top/bottom selection and ordering, stored locally per HA user and companion.
- **Opcje companiona** (companion options): local advert, flood advert, nearby-node discovery and announcing presence to people. Replies depend on firmware, range and the other devices.
- **Hashe ścieżki companiona** (companion path hashes): read, select 1/2/3 bytes and explicitly save. A second read confirms the value before the green success message. This is separate from TRACE hash width.

Enable **Self Diagnostics** in MeshCore options for companion statistics. Battery/telemetry also depend on available sensors and Self Telemetry settings. Historical charts need the corresponding entities recorded by Recorder.

### Channels — Kanały

- Channel selection, favorites/favorites-only filter and last-channel restore.
- Live messages and archive; **Cytuj** quotes a message. **Enter** sends; **Shift+Enter** inserts a newline.
- UTF-8 byte counter including quotes, turning red when a known limit is exceeded. Channel capacity also depends on the sender name; an unavailable name is not replaced with a guessed exact limit.
- Region selection, custom names, shortcuts and **Domyślny radia** (radio default). A region describes flood scope, not the sender's geographic position; support depends on MeshCore services and firmware.
- Per-message region, RSSI, SNR, hops and `1b/2b/3b` from real packet metadata. Missing data remains `—`/`—b`, never an invented zero or default hash width.
- Own messages: `0 ●` while listening for retransmissions, then a green count and `✓` after receiving a retransmission. This is not an ACK from every recipient. Unobservable repeats and missing final reports are distinguished.
- `↻` allows a manual resend after the observation window ends without a retransmission. It preserves text, channel and the original region selection and leaves the draft intact. Older messages missing the required metadata are not resent with a guessed scope.
- **Zarządzaj kanałami** (manage channels): add/write a channel on the companion, confirm before overwriting a slot, delete channels and configure region shortcuts.
- Unread counts from the retained archive. Opening a channel in the visible panel marks it read. Read marks and the last channel are local to this browser, per HA user and companion; they do not sync across browsers. The first visit establishes a baseline at the present time.

### Private messages — Prywatne

Conversations with contacts, name/key search and type filtering, defaulting to people. Add contacts from discovered entries, an unambiguous prefix of a known key, or a full contact card. A short 1–3-byte route hash is not sufficient identity to create a new person. DM delivery requires an ACK. The DM limit is 160 UTF-8 bytes, including any quote.

### Repeaters — RPT

- Known/discovered repeater list, search and favorites. A discovered entry does not imply active monitoring.
- Status and telemetry queries with local feedback, device information, local/flood adverts.
- Console hidden by default; commands/login follow the selected repeater's permissions.
- Editable TRACE sequence with name suggestions and optional return path. Example: `A → B → C`, returning as `A → B → C → B → A`. Results show RTT and segment measurements when reported. Without a return, only passing the probe to the radio is confirmed, not a complete RTT.
- Neighbors: **1. Rozpocznij odkrywanie** (start discovery), wait for the 60-second collection window, then **2. Pobierz sąsiadów** (fetch neighbors). Fetching alone can return the existing table.
- Neighbor graph/map. The origin is **the selected repeater's GPS**, never the companion or HA home. Missing coordinates are not replaced with invented positions. Link color describes a measured neighbor → RPT segment, not end-to-end route quality. The browser needs access to OSM tiles; attribution remains visible.

For scheduled monitoring add the repeater under **MeshCore → Configure → Add Repeater Station** and enable the required telemetry/neighbor entities. meshcore-ha controls polling, default 7200 seconds, and its traffic policy may extend the interval. Dashboard does not poll a repeater every minute; its chart refresh reads HA history. See [upstream remote-node tracking](https://github.com/meshcore-dev/meshcore-ha/blob/main/docs/docs/remote-device-tracking.md).

### Notifications, refresh and units

Notification history is for faults and technical events. Ordinary sends and successful setting changes do not fill that history. Notifications can be marked read, dismissed and cleared. **Odśwież panel** reloads frontend code/styles, not Python backend code. Refreshing contacts/history and querying a repeater are separate operations.

SNR uses **dB**, RSSI uses **dBm**. Higher SNR usually means more reception margin, but LoRa can decode at negative SNR. Quality colors are indicative and depend on settings such as SF. **dBi** is antenna gain, not a message reception reading.

## 7. Archive, data and permissions

The archive runs on the HA host even with the panel closed. Writes are debounced briefly; abrupt power loss can lose the last few seconds. A conversation loads up to 300 records from the last 7 days; longer retention applies to stored/API data. The browser also keeps a separate local copy.

Messages that HA never received cannot be recovered. Older Logbook entries are read when available but can lack metadata. Disabling archiving stops new writes without immediately deleting saved data. Clearing the HA archive is an administrator action separate from clearing a browser copy. Removing the Dashboard integration entry deletes its HA archive.

API reads require authentication. Non-admin users see only messages associated with conversation entities they can read. Radio writes remain subject to meshcore-ha and device permissions. No bot implementation is included; a separate private project can use the [API](API.md). Dashboard does not upload the message archive to an external server; map tiles and updates require internet connections.

## 8. Updates and migration

Update in Marketplace/HACS, restart HA and reload the browser. For manual installs, replace the component directory from the new manual package, then restart HA. **Odśwież panel** helps with JS/CSS changes but cannot replace a restart after Python changes.

If you previously copied the panel to `www`, install/test the new panel first. Then remove only the old **MeshCore** `panel_custom` entry and its separate archive automation/package. Keep other dashboards. Validate YAML and restart HA after editing it. Remove old `www/meshcore-dashboard` files once migration is verified; the installer does not delete them automatically.

## 9. Troubleshooting

| Symptom | Check |
| --- | --- |
| Repository missing from search | Add the full repository link as Integration; check the GitHub connection. |
| MeshCore Dashboard missing from Add integration | Correct component directory, working MeshCore dependency and completed HA restart; inspect HA logs. |
| Empty companion list | Configure a working MeshCore radio entry first, then check Dashboard companion selection. |
| Missing TX/RX or chart | Enable Self Diagnostics, check entity availability and Recorder, and wait for at least two counter readings. |
| Gaps in RPT activity | Check measurement age, tracking and upstream interval. “Odśwież status” fetches a new status; refreshing the chart only reads history. |
| Many repeaters have unknown state | Discovered contacts are not automatically monitored. Add only the nodes you want to poll to tracking. |
| No retransmission/ACK | Check message type, range, routing and firmware; no channel retransmission does not prove that nobody received it. |
| Missing region/RSSI/hash width | Data was unavailable, uncorrelated or absent from an older archive; the panel does not invent it. |
| Discovery/console/TRACE error | Check firmware support, password/ACL, permissions and the MeshCore traffic budget. |
| Missing map tiles/nodes | Check OSM access and repeater/neighbor GPS. Tile failure does not erase real GPS positions. |
| New icon missing | Local branding needs HA 2026.3+. Restart HA and reload the frontend; icons are cached. The sidebar can retain the standard radio symbol. |
| Local preferences/read marks disappeared | A different browser, HA origin or cleared local storage has separate state. |

## 10. Verify and uninstall

Check connectivity, channels/contacts and statistics. Send a short message to your own second radio; check a DM ACK. Close the panel, receive a message and verify the archive after reopening and after restarting HA. Test your phone and non-admin account if used. Apply channel/radio changes to the deliberately selected companion.

To remove: delete **MeshCore Dashboard** under **Devices & services** (removes its panel and archive), uninstall its files through Marketplace/HACS, then restart HA. The MeshCore radio integration is separate. Browser preferences/local messages remain until cleared locally.

Code is [MIT licensed](../LICENSE). Validation uses HA/radio doubles; this update was not tested on your live HA or a physical radio. The selected icon is **Hex / concept 6**; see [artwork and variants](branding/README.md).
