# MeshCore Dashboard 1.7.5

- Tło przedstawia sześciokątną siatkę typu plaster miodu, bez trójkątnych przekątnych. Sygnały poruszają się po wspólnych krawędziach heksagonów; zachowano impulsy TX/RX, ograniczenie liczby klatek i obsługę ograniczonego ruchu.
- Naprawiono `invalid_argument: ... is not hex` podczas trasowania. Usługa `execute_command` integracji meshcore-ha deklaruje ścieżkę `send_trace` jako `bytes` i wywołuje `bytes.fromhex()` przed przekazaniem jej do SDK. Panel wysyła teraz ciągły HEX, który integracja zamienia na bajty. Przecinki pozostają w edytorze oraz reprezentacji tekstowej SDK, ale nie są wysyłane jako argument konwertera HA. Dotyczy próby z powrotem i jednokierunkowej.
- Atrapa HA w testach sprawdza poprawność HEX oraz zgodność długości ścieżki z szerokością hasha przed symulowaniem odpowiedzi radia. Poprzednia atrapa nie uwzględniała tej warstwy konwersji.

## Aktualizacja

Zainstaluj 1.7.5 w Marketplace/HACS, zrestartuj HA i przeładuj przeglądarkę. Paczki: `meshcore_dashboard.zip`, `meshcore-dashboard-1.7.5.zip`, `checksums.txt`. GPS wybranego RPT nadal stanowi punkt odniesienia mapy sąsiadów. Bot pozostaje oddzielny.

Walidacja obejmuje 15 testów Python (w tym 2 testy paczek), 33 testy modelu JS i 39 scenariuszy przeglądarkowych na atrapie HA. Test geometrii sprawdza sześć krawędzi komórek i brak trójkątnych połączeń. Testy mapy nie odpytują publicznego serwera OSM. Nie wykonano testów fizycznego radia ani pełnego startu HA.
