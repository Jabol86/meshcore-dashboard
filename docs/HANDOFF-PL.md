# Kontynuacja projektu na innym komputerze

## Start

Repozytorium: <https://github.com/Jabol86/meshcore-dashboard>, gałąź `main`.

```sh
git clone https://github.com/Jabol86/meshcore-dashboard.git
cd meshcore-dashboard
git status
```

Otwórz **katalog główny tego repozytorium** jako projekt w Codexie. Plik `AGENTS.md` w jego korzeniu zawiera instrukcje dla agenta. Jako pierwszą wiadomość możesz wkleić:

> Przeczytaj AGENTS.md i docs/HANDOFF-PL.md. Sprawdź aktualny stan repozytorium i kontynuuj pracę nad MeshCore Dashboard. Zachowaj ustalenia projektu. Moje nowe zadanie: …

Kontekst jest w plikach, więc nowa sesja nie musi mieć historii poprzedniego czatu. Dostęp do zapisu na GitHubie trzeba zapewnić na nowym komputerze przez własne logowanie/połączenie. Repozytorium nie zawiera i nie przenosi tokenów.

## Zapisany stan bazowy

Bieżące wydanie z domyślnym Radiowym i jego jasnym wariantem to **1.7.18** (bazą porządkowania było 1.7.16): [najnowsze wydanie](https://github.com/Jabol86/meshcore-dashboard/releases/latest). Na polecenie właściciela stare obiekty Release i tagi 1.7.0–1.7.15 są usuwane dopiero po weryfikacji paczek 1.7.16. Historia commitów pozostaje. Starsze sekcje tego dokumentu opisują ustalenia historyczne; przed zmianami sprawdzaj bieżący main i docs/validation.json.

- Cztery zakładki: Przegląd, Kanały, Prywatne, RPT; wielu companionów.
- Automatycznie rejestrowany panel boczny, bez ręcznego `panel_custom` lub kopiowania zasobów do `www`.
- Archiwum wiadomości na hoście HA działa także przy zamkniętym panelu. UI uzupełnia je o lokalną kopię i historyczny Logbook, jeśli jest dostępny.
- Kanały: zapis/usuwanie na companionie, ulubione i filtr. Kontakty: dodawanie z odkrytych, prefiksu klucza lub karty, filtry nazwy i rodzaju.
- RPT: ulubione, status, telemetria, konsola, adverty, discovery, mapa sąsiadów, ręczna sekwencja TRACE z opcjonalnym powrotem.
- Wynik TRACE ma nazwy odbiorców, kierunki, SNR każdego odcinka i słupki jakości. Skróty niejednoznaczne pozostają oznaczone.
- Animowane tło jest sześciokątne. Wybór i kolejność parametrów są konfigurowalne lokalnie.
- Bot jest całkowicie oddzielony od tej publicznej integracji.

## Mapa plików

### Wydanie 1.7.18 — Radiowy domyślny, własny tryb jasny

Brak/niepoprawny zapis appearance:v1 wybiera teraz radio (domyślnie dark). Poprawne istniejące preferencje classic/light/radio nie są nadpisywane. Radio ma osobny radio-mode:v1:<user_id> z wartościami dark/light i data-radio-mode na hoście. Pamięć trybu jest niezależna od trzech motywów. Jasny Radiowy nadal ładuje Inter i zachowuje pola/siatki; kolory RX/TX są przyciemnione dla kontrastu na białych kartach. Atrybut light i color-scheme są wyliczane z motywu oraz trybu. Motyw Jasny pozostaje osobną wcześniejszą opcją. Nie zamieniać wszystkich zapisanych wyborów użytkowników na radio. Test appearance-browser obejmuje oba tryby, nowy domyślny i izolację użytkowników.


### Wydanie 1.7.17 — trzy motywy, bez nowego układu

Ikona palety otwiera appearance-dialog z trzema opcjami classic/light/radio. Klasyczny jest domyślny i śledzi HA darkMode; Jasny wymusza light wewnątrz panelu, Radiowy wymusza ciemny. applyAppearance ustawia data-theme i light, bez renderowania całego panelu. Pamięć: meshcore:appearance:v1:<user_id>, wspólna dla companionów i zakładek w danej przeglądarce. Nie dodawać motywu do konfiguracji radia ani nie kasować szkiców przy zmianie. CSS zmienia tylko prezentację; istniejące siatki, rozmiary i formularze pozostają.

Radiowy: InterVariable.woff2 z rsms/inter, commit 353b61b9f4430d5f420d56605a6e7993e0941470, niezmodyfikowany, z SIL OFL 1.1 w frontend/fonts/Inter-LICENSE.txt. FontFace ładuje go lokalnie raz i współdzieli przez document.fonts po przeładowaniu modułu. Nazwa family może być zwracana z cudzysłowami — normalizować przy dopasowaniu. Brak pliku/fontu ma zostawić czytelny systemowy fallback. Nie pobierać czcionek z Google/CDN w czasie działania. Testy: tests/appearance-browser.cjs obejmują zapis, użytkowników, szkic i pola, font oraz 4 widoki × 3 motywy × rozmiary ekranów. Sprzątanie wydań 1.7.16 było jednorazowe i w następnych wersjach jest nieaktywne.


### Wydanie porządkowe 1.7.16

Pełna dokumentacja użytkownika: docs/INSTALL-PL.md i docs/INSTALL-EN.md; README jest dwujęzyczny. Obie instrukcje trafiają do paczki ręcznej. Właściciel wybrał ikonę Hex nr 6; źródła docs/branding/hex-light.svg i hex-dark.svg, PNG 256/512 w custom_components/meshcore_dashboard/brand. Odtwarzanie przez tools/render-brand-icons.cjs. Nagłówek używa tego samego znaku jako SVG; sidebar nadal używa mdi:radio-tower.

Jednorazowe usuwanie starych wydań realizuje tools/cleanup_releases.py w workflow PO utworzeniu i weryfikacji nowego wydania. Plan .github/release-cleanup-1.7.16.json zawiera dokładne 16 identyfikatorów i SHA tagów. Brak --apply oznacza tylko podgląd. Inna wersja manifestu wyłącza operację; kolejne wydania nie mają być automatycznie czyszczone. Nie zmieniaj planu na regułę „usuń wszystko poza latest”. Nie usuwaj historii branchy.


### Aktualizacja 1.7.15 — czerwony licznik długości

`updateBytes()` oznacza klasą over-limit liczbę bajtów przekraczającą limit; uwzględnia cytat i TextEncoder UTF-8. DM: 160 B; kanał: 160 - UTF8(name + ': '), zgodnie z publicznym utils.channel_text_budget w meshcore-ha. Nie używamy nazwy wyświetlanej/aliasu urządzenia HA. Administrator odczytuje send_appstart (SELF_INFO) podczas refreshData, a surowe zdarzenia SELF_INFO aktualizują nazwę również później. Nazwy są w pamięci per entry, bez kluczy i bez zapisu lokalnego. Brak lub błąd odczytu nie stają się wymyśloną nazwą; wtedy próg pewny to 160 B, bez dokładnego mianownika kanału. Wysyłka i końcowa walidacja długości pozostają w meshcore-ha. Sprawdzono ad hoc progi kanału/DM, polskie znaki, czerwony kolor i przywracanie koloru po skróceniu, oraz podstawowe 13 scenariuszy przeglądarkowych.


### Aktualizacja 1.7.14 — kanały i metadane odbioru

`channel_activity` w websocket.py liczy tylko unikalne odebrane wiadomości z zachowanego archiwum, filtruje entry_id i POLICY_READ. Klient przekazuje mapę since, nie dostaje treści. Otwarcia kanałów i ostatni kanał są zapisywane lokalnie per użytkownik HA + companion; tożsamość kanału obejmuje slot i nazwę. Pierwsze otwarcie tworzy punkt odniesienia teraz. Nieprzeczytane nie synchronizują się między przeglądarkami. Po zamknięciu panelu dane nadal gromadzi Runtime; brak archiwum uniemożliwia pełny licznik z tego okresu. Zapytania są grupowane 250 ms, bez osobnego pobierania historii każdego kanału. Widoczny otwarty kanał jest oznaczany jako przeczytany; ukryta karta przeglądarki nie zeruje odczytu. Zmiana companiona czyści licznik UI i odtwarza jego osobną konfigurację. Znaczniki czasu zależą od zegara przeglądarki.

`messageHashBytes()` przyjmuje wyłącznie jawne path_hash_size 1–3 lub path_hash_mode 0–2 z odebranego pakietu. Brak danych nie jest trybem 1b. Etykieta pokazuje szerokość pakietu, nie bieżącą konfigurację nadawcy. Archiwum zachowuje również te pola na głównym rekordzie, jeśli upstream je poda. Potwierdzenie retransmisji jest mniejsze i wyrównane do prawej, a zwijany pasek parametrów ma szerokość treści. Nowy test: tests/channel-visits-browser.cjs.


### Aktualizacja 1.7.13 — retransmisje, ponawianie i feedback ustawień

- `retransmissionStatus()` rozdziela pending (0 i czerwona pulsująca kropka), confirmed (liczba i zielony ptaszek), empty (zero/niepełny raport i ręczny retry), unknown (brak danych). Potwierdzenie retransmisji nie jest ACK odbiorców. Brak danych nie jest zerem. Wiadomości prywatne zachowują status ACK.
- `retryChannelMessage()` wymaga własnej wiadomości kanałowej, tego samego entry_id, dostępnego niezmienionego kanału oraz zapisanego `scope`. Null oznacza pierwotny wybór domyślnego regionu radia, nie dowód konkretnego zakresu. Nie pobiera bieżącego regionu z selektora. `retryMessage()` nie narusza szkicu ani cytatu, blokuje dwuklik, zachowuje stary dymek i tworzy nowe nadanie. Nie ma automatycznego retry. Odróżnia przyjęcie przez radio od samego zakończenia wywołania usługi.
- Zdarzenie message_sent od razu rozpoczyna lokalny nasłuch 30 s; końcowe delivery_update usuwa timer. Licznik z co najmniej jedną odebraną kopią pozostaje confirmed również bez końcowego raportu.
- `message-meta` umieszcza region i zwijane parametry odbioru w jednym rzędzie. Zapis hashy ma lokalny phase pending/success/error z kolorem i animacją, respektującą reduced-motion. Sukces pozostaje poza trwałymi powiadomieniami.
- Nowe scenariusze w `tests/retransmission-browser.cjs`; przypadki brzegowe modelu w `tests/message-region.test.js`.


### Aktualizacja 1.7.12 — ustawienie hashy w panelu

W **Przegląd → Opcje companiona → Hashe ścieżki companiona** dostępny jest odczyt, wybór 1/2/3 bajtów i jawny zapis. Otwarcie okna wykonuje wyłącznie `send_device_query`; akceptujemy tylko jawne `path_hash_mode` 0/1/2. Nie używamy `get_path_hash_mode` do UI, ponieważ SDK potrafi zwrócić domyślne 0 po błędzie. Zapis to `set_path_hash_mode N` oraz ponowny `send_device_query` i porównanie wyniku. Stan i polecenia są przypisane do entry_id; brak admina, błędny odczyt i nieobsługiwany firmware blokują zapis. Zmiana selecta niczego nie wysyła. Ustawienie nie modyfikuje szerokości TRACE. `tests/companion-settings-browser.cjs` sprawdza te przypadki na atrapie.


### Aktualizacja 1.7.11 — wiadomości i regiony

- Nadawca jest większy niż treść i wyróżniony kolorem; dymki mają boczny akcent dla kierunku wiadomości. Zachowano dotychczasowy motyw.
- `messageRegion()` korzysta z `scope` nadania oraz `rx_log_data[].flood_scope`, `route_type`, `region_scope`, `scope_matches`. Rozróżnia brak danych, nierozpoznany zakres, niejednoznaczność i rzeczywisty flood bez regionu. Nigdy nie bierze bieżącego ustawienia kanału do opisywania starszych wiadomości. Zakres odbioru nie dowodzi regionu pierwotnego nadania.
- `archive.region_metadata()` zapisuje tylko nazwy i flagi, bez kluczy transportowych. Runtime nasłuchuje dodatkowo `meshcore_message_sent`, aby zachować `scope` po `send_id`, ponieważ upstream logbook obecnie go pomija. Ten dodatkowy nasłuch zapisuje archiwum, ale nie generuje drugiego zdarzenia publicznego API.
- Status „odebrane retransmisje: N” nie oznacza ACK ani liczby unikalnych RPT.
- Szerokość hashy w TRACE i ustawienie companiona to różne protokoły. W aktualnym `MeshCore/examples/companion_radio/MyMesh.cpp` `CMD_SET_PATH_HASH_MODE` przyjmuje tryby 0/1/2, a flood używa `mode + 1` bajtów. W `meshcore.execute_command`: `get_path_hash_mode` odczytuje tryb; `set_path_hash_mode 1` ustawia 2 bajty. Nie kopiować kodowania szerokości TRACE (1/2/4) do tego polecenia. Panel nie zmienia tej konfiguracji automatycznie.
- Próby tej wersji: 17 testów Python (w tym 2 paczek), 40 testów JS oraz osobny `tests/chat-browser.cjs` dla regionów i układu. Aktualne wyniki przeglądarkowe są w `docs/*-report.json`. Nie testowano fizycznego radia ani pełnego HA.

| Plik/katalog | Rola |
| --- | --- |
| `custom_components/meshcore_dashboard/manifest.json` | Manifest HA, zależności i wersja |
| `__init__.py` w komponencie | Rejestracja zasobów, panelu i cyklu życia integracji |
| `config_flow.py`, `strings.json`, `translations/` | Konfiguracja i opcje PL/EN |
| `archive.py` | Normalizacja, ograniczanie i filtrowanie archiwum wiadomości |
| `runtime.py`, `websocket.py` | Zdarzenia HA, zapis Store, historia i uprawnienia |
| `frontend/meshcore-dashboard-loader.js` | Element panelu i przeładowywanie modułów/CSS |
| `frontend/meshcore-dashboard.js` | Stan UI, zdarzenia, usługi, wiadomości, RPT i wynik TRACE |
| `frontend/model.js` | Czyste funkcje danych, encji, pomiarów, tras, nazw i geometrii |
| `frontend/views.js`, `frontend/meshcore-dashboard.css` | Szablony i responsywny wygląd |
| `frontend/network-map.js` | Mapa GPS sąsiadów z pozycją wybranego RPT |
| `docs/preview.html`, `docs/preview.js` | Jawny podgląd na fikcyjnych danych i atrapa HA |
| `tests/` | Kontrakty backendu, model JS i scenariusze przeglądarkowe |
| `tools/release.py` | Powtarzalne paczki Marketplace i ręczne, SHA-256 |
| `.github/workflows/release.yaml` | Testy, budowanie i publikacja GitHub Release |
| `docs/API.md` | Interfejs zdarzeń i historii dla osobnych konsumentów |
| `docs/INSTALL-PL.md` | Instalacja, migracja i próba na rzeczywistym HA |
| `docs/validation.json`, `docs/*-report.json` | Deklarowany zakres wykonanych testów |

Nazwy skrócone w tabeli odnoszą się do katalogu komponentu, o ile nie podano innej ścieżki.

## Uruchomienie lokalne

Środowisko testowe CI używa Pythona 3.13. Zależności przeglądarkowe są w `package.json`. Nie są częścią instalowanego komponentu.

### Windows / PowerShell

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tests/requirements.txt
npm install
npx playwright install chromium
.\.venv\Scripts\python.exe -m pytest -q
npm test
npm run test:browser
```

### Linux/macOS

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tests/requirements.txt
npm install
npx playwright install chromium
.venv/bin/python -m pytest -q
npm test
npm run test:browser
```

Na Linuksie Playwright może wymagać bibliotek systemowych: `npx playwright install --with-deps chromium`.

Podgląd: `npm run preview`, następnie <http://127.0.0.1:8765/docs/preview.html>. Podgląd nie jest połączeniem z radiem. Serwer wiąże tylko adres lokalny. Jeżeli port 8765 jest zajęty, zakończ własny poprzedni podgląd przed testami.

Opcjonalnie testy mogą użyć zainstalowanego Edge:

```powershell
$env:CHROMIUM_CHANNEL='msedge'
npm run test:browser
```

`PLAYWRIGHT_MODULE` jest opcjonalną ścieżką do modułu Playwright, gdy dostarcza go środowisko Codexa. Zwykłe `npm install` jej nie potrzebuje. Nie kopiuj ścieżek do bibliotek z innego komputera. W zarządzanym sandboxie Windows testy asyncio mogą wymagać uruchomienia poza sandboxem ze względu na lokalne gniazda; nie jest to dowód błędu integracji. Nie omijaj odmowy uprawnień.

## Co rzeczywiście sprawdzono

Stan 1.7.6: **15 testów Python** (13 kontraktów/archiwum i 2 paczek), **34 testy JS**, **42 scenariusze przeglądarkowe**. Scenariusze przeglądarkowe używały atrap HA i Edge na komputerze, w rozmiarach HD, Full HD i telefonów.

Nie uruchomiono pełnej instalacji HA ani fizycznego radia w tym środowisku testowym. Raportów nie wolno przedstawiać jako testu prawdziwego połączenia USB/BLE/TCP. Po zmianie protokołu potrzebna jest próba użytkownika na jego radiu.

Pliki PNG w `docs/` są z podglądu/testów na fikcyjnych danych. Mapa na zrzutach może pokazywać `TEST MAP TILE`, ponieważ testy przechwytują kafelki. Starsze zrzuty ilustrują wcześniejsze wersje; za aktualny kod odpowiadają źródła i tag wydania.

## Publikacja następnej wersji

1. Sprawdź bieżący `main`, zmiany użytkownika i aktualne wydanie. Ukończ zmianę i właściwe testy.
2. Podbij wersję spójnie: `manifest.json`, `const.py`, `frontend/model.js`, `frontend/meshcore-dashboard-loader.js`, `package.json`, README, instrukcja PL i `docs/validation.json`.
3. Napisz `docs/RELEASE-NOTES.md` dla użytkownika instalującego aktualizację. Zachowaj prawdziwe ograniczenia walidacji.
4. Uruchom `python tools/release.py` w aktywnym środowisku lub przez `.venv/.../python`. Wynik w `dist/`:
   - `meshcore_dashboard.zip` — pliki komponentu w głównym katalogu, pobierane przez Marketplace/HACS;
   - `meshcore-dashboard-VERSION.zip` — paczka ręczna z `custom_components/meshcore_dashboard/`;
   - `checksums.txt` — SHA-256 obu paczek.
5. Commit i push do `main` uruchamiają workflow, jeśli zmienił się manifest lub inny plik wymieniony w `paths` workflow. Workflow sam publikuje stabilny tag równy wersji manifestu i dołącza paczki.
6. Poczekaj na sukces Actions. Sprawdź publiczne Release, tag, `prerelease: false`, nazwy plików i ich digests zgodne z lokalnymi sumami. Dopiero wtedy informuj, że aktualizacja jest opublikowana.

Sama zmiana dokumentacji przekazania nie wymaga nowej wersji. Nie zmieniaj przy tym plików wyzwalających workflow wydania: istniejący workflow potrafi zastąpić paczki istniejącej wersji. ZIP-y są załącznikami wydań, a nie plikami trzymanymi w Git.

Instalacja/aktualizacja użytkownika: Marketplace/HACS → MeshCore Dashboard → pobranie → restart HA → przeładowanie przeglądarki. „Odśwież panel” przeładowuje moduły i CSS; nie przeładowuje backendu Python.

## Referencje protokołu

- <https://github.com/meshcore-dev/meshcore-ha> — szczególnie `services.py`, konwersja argumentów i zdarzenia.
- <https://github.com/meshcore-dev/meshcore_py> — `commands/messaging.py` (`send_trace`) oraz `reader.py` (`TRACE_DATA`).
- <https://github.com/meshcore-dev/MeshCore> — firmware i `discover.neighbors`.

Najważniejsza dotychczasowa regresja: ścieżka tekstowa SDK z przecinkami nie jest tym samym co argument `bytes` w usłudze HA. W publicznym panelu właściwe jest `plan.bytesHex`. Testy mają odrzucać przecinki na wejściu konwertera HA.
