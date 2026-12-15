# MeshCore Dashboard

**Home Assistant · 1.7.18 · MIT**

[Polski — pełna instrukcja](docs/INSTALL-PL.md) · [English — complete guide](docs/INSTALL-EN.md) · [Pobierz / Download](https://github.com/Jabol86/meshcore-dashboard/releases/latest)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="custom_components/meshcore_dashboard/brand/dark_icon.png">
  <img src="custom_components/meshcore_dashboard/brand/icon.png" width="96" height="96" alt="MeshCore Dashboard — Hex">
</picture>

## Panel w Home Assistant / Dashboard preview

Nazwy operatorów i urządzeń oraz treść rozmowy są przykładowe. / Operator names, device names, and chat messages are examples.

### Przegląd / Overview

![Przegląd statystyk i wykres aktywności MeshCore](docs/screenshots/overview.png)

### Kanały / Channels

![Rozmowa na kanale, cytowanie wiadomości i wybór regionu](docs/screenshots/channels.png)

### Repeatery / Repeaters

![Statystyki repeatera, sterowanie i graf sąsiadów](docs/screenshots/repeaters.png)

## Polski

MeshCore Dashboard to integracja z własnym panelem bocznym Home Assistanta. Umożliwia rozmowy na kanałach i prywatnie, podgląd companiona oraz zarządzanie repeaterami MeshCore. Obsługuje kilka companionów przez USB, Bluetooth lub Wi-Fi/TCP za pośrednictwem [meshcore-ha](https://github.com/meshcore-dev/meshcore-ha).

**Potrzebujesz:** HA 2025.6.0+, działającej integracji MeshCore (`meshcore-ha` 3.x), co najmniej jednego radia z firmware companion i uprawnień administratora do instalacji. Panel ma polskie etykiety; konfiguracja integracji jest po polsku i angielsku.

1. Najpierw zainstaluj i skonfiguruj **MeshCore** z własnym radiem.
2. W **Ustawienia → Marketplace → Dodaj z linku** dodaj `https://github.com/Jabol86/meshcore-dashboard`, zainstaluj i zrestartuj HA. Jeżeli używasz HACS, dodaj repozytorium jako **Integracja**.
3. W **Ustawienia → Urządzenia i usługi → Dodaj integrację** wybierz **MeshCore Dashboard**, ustaw companiony i archiwum. Otwórz **MeshCore** w menu bocznym.

Repozytorium dodaje się linkiem; instalacja nie wymaga `panel_custom`, zasobów Lovelace ani osobnej automatyzacji archiwum. [Pełna instrukcja PL](docs/INSTALL-PL.md) opisuje wymagania, trzy metody instalacji, wszystkie zakładki, aktualizację, migrację i rozwiązywanie problemów.

**Wygląd:** ikona palety w górnym pasku → Klasyczny, Jasny albo Radiowy. Wybór zapisuje się w tej przeglądarce per użytkownik HA. Radiowy jest domyślny dla niezapisanych preferencji; ma własny tryb Ciemny/Jasny, zachowuje obecny układ i używa kolorów RX/TX oraz lokalnego kroju Inter.

**Funkcje:** statystyki i historia radia, adverty i discovery, ustawienie hashy 1/2/3 bajty, kanały i regiony, wiadomości prywatne i cytaty, ulubione, ostatni kanał, nieprzeczytane wiadomości, archiwum HA, retransmisje i ręczne ponawianie, RPT/telemetria/konsola/TRACE, graf i mapa sąsiadów, komunikaty techniczne oraz wybór i kolejność parametrów.

## English

MeshCore Dashboard is a Home Assistant integration with its own sidebar panel. It provides channel and private messaging, companion monitoring and MeshCore repeater tools. Multiple USB, Bluetooth or Wi-Fi/TCP companions are managed through [meshcore-ha](https://github.com/meshcore-dev/meshcore-ha).

**You need:** HA 2025.6.0+, a working MeshCore integration (`meshcore-ha` 3.x), at least one radio running companion firmware, and an administrator account for installation. The dashboard currently has Polish labels; integration setup is available in Polish and English.

1. Install and configure **MeshCore** with your radio first.
2. Under **Settings → Marketplace → Add from link**, add `https://github.com/Jabol86/meshcore-dashboard`, install and restart HA. If you use HACS, add the repository as an **Integration**.
3. Under **Settings → Devices & services → Add integration**, select **MeshCore Dashboard**, configure companions and archiving, then open **MeshCore** in the sidebar.

Add this repository by its link. Installation needs no `panel_custom`, Lovelace resources or separate archive automation. The [complete English guide](docs/INSTALL-EN.md) covers requirements, all three installation methods, every tab, upgrades, migration and troubleshooting.

**Appearance:** palette icon in the top toolbar → Classic, Light or Radio (Polish labels: Klasyczny, Jasny, Radiowy). Selection is stored in this browser per HA user. Radio is the default when no preference is saved; it has its own Dark/Light mode, retains the current layout and uses RX/TX colors with locally bundled Inter typography.

**Features:** radio counters/history, adverts/discovery, 1/2/3-byte companion hash setting, channels/regions, private messages/quotes, favorites, last-channel restore, unread counts, HA archive, retransmission indicators/manual resend, RPT telemetry/console/TRACE, neighbor graph/map, technical notifications and configurable metric selection/order.

## Dokumentacja / Documentation

| PL | EN / technical |
| --- | --- |
| [Instalacja i obsługa](docs/INSTALL-PL.md) | [Installation and usage](docs/INSTALL-EN.md) |
| [Dalsza praca nad kodem](docs/HANDOFF-PL.md) | [Developer instructions (PL)](AGENTS.md) |
| [Ikona Hex i projekty](docs/branding/README.md) | [API and private consumers](docs/API.md) |
| [Wydanie](docs/RELEASE-NOTES.md) | [Validation scope](docs/validation.json) |

Bot nie jest częścią publicznej integracji. Osobny prywatny projekt może korzystać z API. / No bot implementation is included; a separate private project can use the API.

Testy używają atrap HA i radia; nie zastępują próby na własnej instalacji. / Tests use HA/radio doubles and do not replace testing on your installation.

Licencja / License: [MIT](LICENSE), © 2026 Jabol86.

Krój Inter / Inter typeface: SIL Open Font License 1.1, [license](custom_components/meshcore_dashboard/frontend/fonts/Inter-LICENSE.txt). Project code remains MIT.
