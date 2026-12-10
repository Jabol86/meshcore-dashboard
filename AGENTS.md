# Wytyczne dla Codexa i innych agentów

Ten plik obowiązuje w całym repozytorium. Przeczytaj także [docs/HANDOFF-PL.md](docs/HANDOFF-PL.md) przed rozpoczęciem zmian. Dokumentacja w repozytorium ma umożliwiać kontynuację na innym komputerze bez dostępu do poprzedniego czatu.

## Projekt i zakres

- Repozytorium: `Jabol86/meshcore-dashboard`, główna gałąź `main`, licencja MIT.
- To integracja Home Assistant instalowana przez Marketplace/HACS, z własnym panelem bocznym. Domena: `meshcore_dashboard`, adres panelu: `/meshcore-dashboard`.
- Połączenia USB, Bluetooth i Wi-Fi/TCP obsługuje zewnętrzna integracja `meshcore-ha` (domena `meshcore`). Nie otwieraj drugiego połączenia do tego samego radia.
- Panel ma obsługiwać wielu companionów. Każde wywołanie usługi, zdarzenie, historia, preferencje i wynik RPT muszą być przypisane do właściwego `entry_id` i odbiorcy.
- Publiczna integracja nie zawiera bota: żadnej zakładki bota, automatycznych odpowiedzi, prywatnych list odbiorców ani konfiguracji bota. Osobny prywatny projekt może korzystać z interfejsu w `docs/API.md`.
- Komunikacja z właścicielem i etykiety panelu są po polsku. Konfiguracja integracji ma tłumaczenia PL i EN.

## Sposób pracy

1. Sprawdź aktualny stan Git i zdalne zmiany przed edycją. Zachowuj zmiany użytkownika. Nie używaj force push ani resetowania jego pracy.
2. Traktuj repozytorium jako źródło prawdy. Nie zakładaj istnienia ścieżek, narzędzi, tokenów ani katalogów ze starego komputera.
3. Zrealizuj konkretną prośbę użytkownika i uruchom właściwe sprawdzenia. Nie zastępuj wykonania zadania samym opisem planu.
4. Zmiany całej szaty graficznej wymagają osobnej, wyraźnej prośby. Najpierw przedstaw konkretny podgląd. Obecny kierunek wyglądu ma pozostać zachowany przy zwykłych poprawkach funkcji.
5. Jeśli zadanie obejmuje publikację aktualizacji, doprowadź ją do rzeczywistego wydania GitHub z paczkami ZIP. Sam commit nie oznacza dostępności aktualizacji w Marketplace.
6. Aktualizuj `docs/HANDOFF-PL.md` i dokumentację zachowania, gdy zmieniają się istotne ustalenia lub architektura.

## Wymagania interfejsu

- Zachowuj kompaktowy układ na komputerze HD i telefonie. Testowane rozmiary: 1366×768, 1920×1080, 390×844 oraz 360×740. Przewijanie historii lub okna dialogowego ma nie rozszerzać całej strony w poziomie.
- Tło to siatka **sześciokątów / plaster miodu**, bez trójkątnych przekątnych. Animacje respektują ograniczenie ruchu w systemie i zatrzymują się w ukrytej karcie.
- W czacie Enter wysyła, Shift+Enter wstawia nową linię. Nie wysyłaj w trakcie składania znaku przez IME.
- Zwykłe potwierdzenia wysyłki i udane odczyty RPT nie trafiają do trwałych powiadomień. Historia powiadomień służy awariom i komunikatom technicznym. Odczyty statusu/telemetrii mają lokalny stan oczekiwania i przejściowy wynik.
- Ulubione kanały filtrują zarówno listę, jak i selektor. Prywatne kontakty mają filtr nazwy/klucza i rodzaju, domyślnie osoby.
- Widoczność i kolejność parametrów góry/dołu zapisują się w przeglądarce osobno dla użytkownika HA i companiona. Zachowuj kolejność zapisanych tablic.
- Konsola RPT jest domyślnie ukryta. Kliknięcie poza dialogiem zamyka go. Podpowiedzi trasy obsługują mysz, klawiaturę i Escape bez przypadkowego wysłania próby.

## Dane radiowe i protokół — szczególnie ważne

- Nie wymyślaj pomiarów. Brak SNR/RSSI jest brakiem danych, nie zerem. Nie przedłużaj wykresów zerami po ostatnim odczycie; rzeczywiste przerwy oznaczaj.
- Kopie RX są usłyszanymi retransmisjami, nie ACK wszystkich odbiorców. Bliskość RPT nie gwarantuje usłyszenia kopii. Dla DM etykieta dostarczenia wymaga ACK.
- RSSI ma jednostkę dBm, SNR dB, a dBi opisuje zysk anteny. Nie zamieniaj tych wielkości. Słupki jakości SNR są orientacyjne, nie procentem skuteczności dostarczenia.
- Nazwy RPT w trasie dopasowuj do hashy. Przy kilku pasujących stacjach pokaż niejednoznaczność. Nie zgaduj unikalnej tożsamości na podstawie krótkiego hasha.
- W ręcznej trasie użytkownik wybiera **pełną sekwencję** RPT, również aktualnie zaznaczoną stację. Dla `Nerv → Ławki → ATK` powrót to `Nerv → Ławki → ATK → Ławki → Nerv`. Nie dopisuj ponownie wybranego RPT jako ukrytego celu.
- **`meshcore.execute_command` konwertuje ostatni argument `send_trace` przez `bytes.fromhex()`. Wysyłaj ciągły HEX z `plan.bytesHex`, np. `send_trace 0 123 1 24fb9abe24fb`. Nie wysyłaj tam przecinków.** Sam SDK potrafi przyjąć tekst z przecinkami, ale jest to inna warstwa niż konwerter usługi HA. Atrapa w `docs/preview.js` celowo sprawdza ten kontrakt.
- Próba TRACE wychodzi z companiona przez wskazane RPT. Bez zaznaczonego powrotu potwierdzaj tylko przekazanie próby do radia, nie pomiar RTT ani przejście całej trasy.
- Wynik trasy pokazuje odbiorców kolejnych odcinków. Ostatni element TRACE_DATA bez hasha jest odczytem w companionie. Powtórne przejście przez ten sam RPT ma własny SNR. Zachowaj dokładność odczytów, np. 12,75 dB.
- Odkrywanie sąsiadów: `discover.neighbors` na wybranym RPT → 60 s zbierania → odczyt tabeli. Rozróżniaj przyjęcie polecenia przez companion od odpowiedzi RPT `OK - Discover sent`.

## Mapa

- Mapa sąsiadów dotyczy **wybranego RPT i jego sąsiadów**. Punktem odniesienia jest wyłącznie GPS tego RPT. Nie podstawiaj pozycji companiona, telefonu ani domu HA.
- Stacji bez współrzędnych nie umieszczaj w wymyślonym miejscu. Pokaż liczbę brakujących pozycji. Kolorowe linie oznaczają tylko zmierzone relacje sąsiad → odbierający RPT, nie jakość całej trasy.
- Kafelki OSM pobieraj tylko po otwarciu mapy, zachowując widoczną atrybucję i cache przeglądarki. Obrazy HTML mają `referrerPolicy='strict-origin-when-cross-origin'`, bo HA może używać `no-referrer`.
- Nie obchodź odpowiedzi 403 przez fałszowanie nagłówków, proxy lub automatyczną zmianę serwera. Błąd kafelków ma pozostawić czytelne pozycje GPS i pomiary z informacją o niedostępnym podkładzie.
- Testy przeglądarkowe mapy muszą przechwytywać kafelki lokalnie. Nie odpytywać publicznego OSM w automatycznych testach.

## Testy i publikacja

- Instrukcje środowiska i komendy są w `docs/HANDOFF-PL.md`. Testy Python używają atrap kontraktów HA; nie uruchamiają prawdziwego HA. Podgląd przeglądarkowy również jest atrapą i nie łączy się z radiem.
- Testy przeglądarkowe uruchamiaj kolejno — serwer podglądu zajmuje port 8765. Nie uruchamiaj ich równolegle.
- Przy zmianie sposobu wywoływania protokołu sprawdź kod bieżącego `meshcore-ha` oraz `meshcore_py`, nie tylko atrapy. Uaktualnij atrapę, jeśli nie odzwierciedla rzeczywistej warstwy konwersji.
- Przy wydaniu utrzymuj spójną wersję manifestu, `const.py`, modelu JS, loadera, `package.json` oraz dokumentacji. Aktualizuj zakres faktycznie wykonanej walidacji.
- `meshcore_dashboard.zip` ma pliki komponentu w głównym katalogu. Paczka ręczna `meshcore-dashboard-VERSION.zip` ma katalog `custom_components/meshcore_dashboard/`. Buduj przez `python tools/release.py`; nie zastępuj tego zwykłym ZIP-em całego repozytorium.
- Po publikacji sprawdź powodzenie Actions, publiczne wydanie bez flagi prerelease, nazwy plików i sumy SHA-256. Nie deklaruj instalacji w HA użytkownika, jeśli jej rzeczywiście nie wykonano.
- Nie publikuj tokenów, `.env`, konfiguracji HA użytkownika, kluczy kanałów, haseł RPT, prywatnych rozmów ani źródeł prywatnego bota. Nie dodawaj cache, `.venv`, `node_modules`, lokalnych XML-ów testów i tymczasowych katalogów do Git.
