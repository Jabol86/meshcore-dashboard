# MeshCore Dashboard 1.7.4

- Usunięto zbędne podpisy nad panelem i obok opcji companiona.
- Enter wysyła wiadomość na kanale i w DM. Shift+Enter pozostawia nową linię; składanie znaków przez IME nie wysyła wiadomości.
- Naprawiono politykę Referer dla kafelków OpenStreetMap: obrazy HTML mają własne `strict-origin-when-cross-origin`, także gdy HA stosuje `no-referrer`. Nie są zmieniane nagłówki ani reguły bezpieczeństwa całego HA. Odpowiedź 403 lub błąd sieci usuwa niedostępne kafelki, pozostawiając pozycje GPS i pomiary z czytelnym komunikatem. Brak automatycznych prób obchodzenia blokady lub zmiany serwera.
- Ikony odświeżania wykresów mają jeden symbol SVG bez nakładających się znaków. Rzeczywiste przerwy w pomiarach są oznaczone na wykresie; panel nie dopisuje ruchu ani zer.
- Zmniejszono czcionkę i odstępy grafu sąsiadów. Instrukcja odkrywania jest w dymku pod ikoną informacji. Stały opis zastąpiono komunikatem wyłącznie podczas aktywnego odkrywania lub po jego wyniku.
- Odczyt statusu i telemetrii ma animowane oczekiwanie oraz zielony wynik albo czerwony błąd przy wybranym RPT. Udane odczyty są przejściowe i nie trafiają do trwałych powiadomień technicznych.

## Przebudowane trasowanie

Edytor przyjmuje pełną sekwencję stacji i pozwala wybrać także aktualnie zaznaczony RPT. Przykład:

`Nerv → Ławki → Ławki ATK`

Po zaznaczeniu „Dodaj trasę powrotną” wynik to:

`Nerv → Ławki → Ławki ATK → Ławki → Nerv`

Podgląd używa nazw, a polecenie wysyła hash każdej stacji. Naprawiono kluczowy błąd protokołu: SDK `send_trace` oczekuje hashy oddzielonych przecinkami, a wcześniejszy panel sklejał je w jeden ciąg. Zmiana szerokości hasha przelicza stacje wybrane z listy. Zmiana trasy usuwa nieaktualny wynik poprzedniej próby.

Próbę nadaje companion przez wskazane RPT; nie jest to zdalne uruchomienie nadajnika TRACE na RPT. Bez zaznaczonego powrotu panel wysyła próbę jednokierunkową i potwierdza tylko przyjęcie przez radio, bez oczekiwania na pomiar RTT. Automatyczna trasa do wybranego kontaktu pozostaje osobnym trybem.

## Aktualizacja

Zainstaluj 1.7.4 w Marketplace/HACS, zrestartuj HA i przeładuj przeglądarkę. Paczki: `meshcore_dashboard.zip`, `meshcore-dashboard-1.7.4.zip`, `checksums.txt`. GPS wybranego RPT nadal stanowi jedyny punkt odniesienia mapy sąsiadów. Bot pozostaje oddzielny.

Walidacja: 15 testów Python (w tym 2 testy paczek), 32 testy modelu JS i 39 scenariuszy przeglądarkowych na atrapie HA. Testy mapy przechwytują odpowiedzi kafelków i sprawdzają Referer oraz zachowanie po 403 bez odpytywania publicznego OSM. Nie wykonano testów fizycznego radia ani pełnego startu HA.
