# MeshCore Dashboard 1.7.0

Pierwsze publiczne wydanie z paczkami do pobrania przez wbudowany Marketplace Home Assistant i HACS.

## Instalacja we wbudowanym Marketplace

1. Ustawienia → Marketplace → **Dodaj z linku**.
2. Wklej `https://github.com/Jabol86/meshcore-dashboard`.
3. Pobierz integrację, zrestartuj HA i dodaj **MeshCore Dashboard** w Urządzeniach i usługach.
4. Wcześniej skonfiguruj przynajmniej jednego companiona w `meshcore-ha` (USB, BLE lub Wi-Fi/TCP).

Repozytorium jest dodawane z linku; nie jest jeszcze pozycją domyślnego katalogu Marketplace.

## Pliki

- `meshcore_dashboard.zip`: paczka instalowana automatycznie przez Marketplace/HACS; pliki integracji znajdują się w głównym katalogu ZIP-a.
- `meshcore-dashboard-1.7.0.zip`: instalacja ręczna; wypakuj do katalogu konfiguracji HA, zachowując `custom_components/meshcore_dashboard/`.
- `checksums.txt`: sumy SHA-256 obu paczek.

## Zakres

Panel dla wielu companionów, kanały i DM, zarządzanie RPT, konsola, trace, discovery, powiadomienia i lokalne archiwum HA. Bot nie jest dołączony. Oddzielny prywatny projekt może korzystać z udokumentowanego interfejsu wiadomości.

Poprzedni ręcznie dodany panel i pakiet historii usuń dopiero po sprawdzeniu nowego panelu. Dotychczasową integrację `meshcore-ha` zostaw.

Kod przeszedł testy kontraktów Python i testy modelu oraz interfejsu na atrapie HA. Nie jest to deklaracja zakończonych testów na fizycznym radiu ani pełnego uruchomienia w docelowym HA.
