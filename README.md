# MeshCore Dashboard for Home Assistant

**Home Assistant Marketplace / HACS integration · 1.7.14 · MIT**

A sidebar dashboard for MeshCore networks using one or more companions connected through **USB, Bluetooth (BLE), or Wi-Fi/TCP**. Radio connections are managed by [meshcore-ha](https://github.com/meshcore-dev/meshcore-ha); this integration adds the dashboard and a local message archive.

The dashboard currently uses Polish labels. Setup and integration options are available in English and Polish. Contract/unit tests and browser tests do not replace a trial on a real Home Assistant installation and radio.

## Features

- Companion counters, signal information, radio activity and local/flood adverts.
- Companion path-hash width: Overview → Companion options, explicit read and confirmed save (1/2/3 bytes), independent of TRACE.
- Channels and direct messages, with channel management, local favorites, quotes and clear sender/bubble styling.
- Per-message flood region metadata when available, retained in the archive; missing or unresolved scope is never inferred from current channel preferences.
- Multiple repeaters: statistics, favorites, console, adverts, discovery and route trace.
- Notifications with history and outside-click dismissal.
- Persistent archive on the Home Assistant host, also while the dashboard is closed.
- Companion selection in integration options; an empty selection includes current and future MeshCore entries.
- A documented message interface for separate private integrations. **No bot implementation, automatic replies, bot settings or private allowlists are included.**

## Requirements

- Home Assistant 2025.6.0 or newer.
- Marketplace (HA 2026.11+), or HACS on older supported versions, and a configured [meshcore-ha 3.x](https://github.com/meshcore-dev/meshcore-ha) installation.
- At least one companion with compatible MeshCore companion firmware.
- USB/BLE/TCP connectivity as supported by meshcore-ha. A BLE proxy does not replace a local Bluetooth adapter for PIN pairing; see its [installation guide](https://github.com/meshcore-dev/meshcore-ha/blob/main/docs/docs/installation.md).

MeshCore Dashboard does not open a second connection to the radio. Do not configure the same radio twice. Different companions should each have their own MeshCore integration entry.

## Install through the built-in Marketplace

1. Open **Settings → Marketplace → Add from link**.
2. Paste `https://github.com/Jabol86/meshcore-dashboard`. Connect GitHub if prompted.
3. Install **MeshCore Dashboard** and restart Home Assistant.
4. Open **Settings → Devices & services → Add integration → MeshCore Dashboard**.
5. Choose companion entries, or leave the list empty for all devices. Choose archive settings and finish.
6. Open **MeshCore** in the sidebar: `/meshcore-dashboard`.

This is a custom repository, not a listing in the default Marketplace catalogue. Add it by its repository link first. See the [Marketplace guide](https://www.home-assistant.io/integrations/marketplace/).

On older HA versions with HACS: **HACS → ⋮ → Custom repositories**, add the same URL with category **Integration**, then download and restart HA.

No `panel_custom`, Lovelace resource or archive automation YAML is required.

### Downloadable packages

Get [release 1.7.14](https://github.com/Jabol86/meshcore-dashboard/releases/tag/1.7.14):

- `meshcore_dashboard.zip` is downloaded automatically by Marketplace/HACS. Component files are at the archive root.
- [meshcore-dashboard-1.7.14.zip](https://github.com/Jabol86/meshcore-dashboard/releases/download/1.7.14/meshcore-dashboard-1.7.14.zip) is for manual installation. Copy its `custom_components/meshcore_dashboard` folder into `/config/custom_components/`, restart HA and add the integration.
- `checksums.txt` contains SHA-256 checksums for both archives.

## Adding USB, BLE or Wi-Fi companions

Open the companion selector in the dashboard and choose **＋ Dodaj / zarządzaj companionami**. **Dodaj / skonfiguruj companion** opens the MeshCore integration page, where you add another entry and choose its transport. Return to the dashboard and use **Ponów połączenie** to refresh the registry.

**Wybierz urządzenia widoczne w panelu** opens MeshCore Dashboard settings. Its options select which existing MeshCore entries to show; connection addresses and pairing credentials stay in meshcore-ha. This avoids publishing or duplicating transport configuration.

## Dashboard preferences and discovery

Use **Wyświetlane parametry** to choose top and bottom companion metrics. Change the order with the separate top/bottom arrow controls. Choices are stored in the browser per HA user and companion; they do not change radio configuration. Route tracing includes a searchable repeater picker and editable hop order.

Repeater discovery has two steps: send **Rozpocznij odkrywanie**, wait for the 60-second collection window, then **Pobierz sąsiadów**. The UI distinguishes the companion accepting a command from a remote repeater confirming execution. Companion **Ogłoś obecność · osoby** sends one local advert and listens for adverts; people are not forced to respond.

## Repeater neighbor map

The **Mapa** button opens the selected repeater and its located neighbors on a geographic map. The origin is **the selected repeater GPS**, never the companion or HA home. Missing coordinates are reported. Only observed neighbor-to-repeater links are colored by their measured SNR; this is not end-to-end route quality. Click a marker for readings and their timestamps. OpenStreetMap tiles load directly in the browser only when the map is opened; internet access is required and attribution stays visible. Tile images send an explicit origin Referer compatible with HA; a tile failure leaves GPS markers visible with a status message. The panel does not request the browser location.

Trace inputs show automatic name/key suggestions with keyboard support. The manual editor accepts the complete repeater sequence, displays names and optionally mirrors the route for the return. Enter sends chat messages; Shift+Enter adds a newline. The header honeycomb animation is decorative; signals travel along hexagon edges and TX/RX events add activity pulses. MeshCore HA receives the raw trace path as a continuous HEX token and converts it to bytes before invoking the SDK.

## Quoting a message

In **Kanały** or **Prywatne**, click **Cytuj** on a received message. The reply includes a short text excerpt and the sender name. The byte counter includes the quote. Use the close button above the draft to remove it.

## Channel region

In **Kanały**, choose a channel and choose a Polish preset in the **Region** menu below the message or select **Własny region…** to enter a name. The preference is saved in this browser per HA user, companion and channel. Select **Domyślny radia** to use the radio default. Open **Zarządzaj kanałami → Region i skróty** to set the region for a channel and up to six quick buttons for the current companion. If the companion refuses the requested scope, meshcore-ha may send outside that region.

## Archive

Archiving is configurable during setup and in integration options:

| Setting | Default | Range |
| --- | --- | --- |
| Enabled | Yes | On/off |
| Retention | 7 days | 1–30 days |
| Maximum messages | 5000 total | 100–20000 |

Messages are kept locally in HA storage, not sent to an external server. Changes are normally written after a short debounce and flushed on unload/shutdown through HA storage. An abrupt power loss can lose the last few seconds. The dashboard reads up to 300 messages of a conversation from the last 7 days. Increasing storage retention keeps more data available through the documented API.

Disabling archiving stops new writes; it does not immediately delete existing messages. The channel/contact management dialog has an explicit, administrator-only action to clear the selected companion's server archive. Removing the integration entry deletes the stored archive. Browser-local copies are separate and have their own clear action.

Archive reads require authentication. Non-administrators see only messages associated with conversation entities they can read in HA; records without such an entity are restricted to administrators. Radio writes remain protected by meshcore-ha's permissions.

The archive starts collecting after installation. It cannot recover packets HA never received. Structured entries from the previous `meshcore-history.yaml` Logbook package are also read when available, subject to Recorder retention.

## Migration from the manually copied panel

1. Back up your HA configuration and install this integration.
2. Confirm that the new `/meshcore-dashboard` panel works with the correct companions.
3. Remove only the old MeshCore `panel_custom` entry pointing at `/local/meshcore-dashboard/meshcore-dashboard-loader.js`. Leave other panels, such as Tablet or Energy, unchanged.
4. Disable/remove the separate **MeshCore · archiwum rozmów panelu** automation/package after confirming the new archive. Historical Logbook entries are not deleted.
5. After removing old YAML configuration, check configuration and restart HA. The old `/config/www/meshcore-dashboard/` files can be retained as a fallback until migration is verified.

Browser favorites and local messages use the same per-user/per-companion storage keys, so they remain available on the same HA origin. This integration does not install, publish or enable any separate bot package.

## Updates and removal

Download updates through Marketplace or HACS, restart HA and reload the browser. **Odśwież panel** reloads frontend modules/styles; it cannot reload Python backend changes. Integration option changes reload the integration automatically.

Remove the integration in **Settings → Devices & services** to remove its sidebar panel and archive. Marketplace/HACS removal then removes the component files. Local browser favorites/messages remain until cleared locally.

## Private consumers

See [docs/API.md](docs/API.md) for the versioned message event and authenticated history endpoints. Private implementations stay in a different repository or local integration; their source and configuration need not be added here.

## Continuing development on another computer

Read [AGENTS.md](AGENTS.md) and the [Polish handoff guide](docs/HANDOFF-PL.md). They contain the project constraints, architecture, portable setup, protocol pitfalls, validation limits and release procedure. Clone this repository and open its root in Codex; no previous chat history is required.

## Development and validation

```sh
python -m pip install -r tests/requirements.txt
python -m pytest -q
npm install
npx playwright install chromium
npm test
npm run test:browser
```

Python tests use explicit Home Assistant contract doubles; they do not boot HA. Browser tests use a marked mock HA fixture and never connect to a real radio. Run the [installation checklist](docs/INSTALL-PL.md) on a test HA before relying on the integration in production.

The UI is migrated from the manually installed v1.6 dashboard. MeshCore protocol/reference projects are linked for interoperability; their integrations and SDK are not vendored here.

License: [MIT](LICENSE), Copyright 2026 Jabol86.
