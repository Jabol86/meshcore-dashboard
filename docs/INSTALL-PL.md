# MeshCore Dashboard — instalacja i obsługa

**Wersja 1.7.18 · [English](INSTALL-EN.md) · [Strona projektu](../README.md)**

## 1. Co instalujesz

MeshCore Dashboard jest niestandardową integracją Home Assistant z panelem bocznym `/meshcore-dashboard`. Połączenie z radiem prowadzi osobna integracja **MeshCore / meshcore-ha**. Dashboard korzysta z jej danych i usług. Dla jednego radia konfigurujesz jedno połączenie w MeshCore; nie tworzysz drugiego połączenia w Dashboardzie.

W Marketplace/HACS wybieraj typ **Integracja**. To nie jest aplikacja uruchamiana obok HA w sklepie dodatków systemowych. Interfejs panelu jest obecnie po polsku; formularze konfiguracji integracji mają tłumaczenia PL i EN.

## 2. Wymagania

| Element | Wymaganie |
| --- | --- |
| Home Assistant | 2025.6.0 lub nowszy; lokalna ikona Hex w ustawieniach integracji wymaga HA 2026.3+ |
| Integracja radiowa | Zainstalowany i działający [meshcore-ha](https://github.com/meshcore-dev/meshcore-ha), gałąź 3.x; instrukcję sprawdzono względem dokumentacji 3.0.7 |
| Radio | Co najmniej jeden MeshCore companion z firmware właściwym dla USB, BLE lub TCP/Wi-Fi |
| Konto HA | Administrator do instalacji, konfiguracji i operacji administracyjnych radia |
| Przeglądarka | Aktualna przeglądarka na komputerze lub telefonie; JavaScript i lokalna pamięć przeglądarki |
| Internet | Do pobrania kodu/zależności, aktualizacji i podkładu mapy OSM; podstawowe połączenie z radiem jest lokalne |

Wykonaj kopię zapasową konfiguracji HA przed instalacją lub aktualizacją. Dashboard nie wymaga osobnego bota, serwera MQTT, konta w zewnętrznym czacie ani ręcznego instalowania pakietów Pythona. Zależności radiowe instaluje HA razem z meshcore-ha.

### Połączenie z companionem

| Typ w MeshCore | Co przygotować |
| --- | --- |
| USB | Port USB dostępny dla hosta HA, kabel z transmisją danych, firmware USB companion; ścieżka np. `/dev/serial/by-id/...`, `/dev/ttyUSB0` lub `/dev/ttyACM0`; domyślna prędkość upstream: 115200 |
| BLE | Adapter Bluetooth dostępny dla hosta HA i firmware BLE companion; urządzenie/adres Bluetooth oraz dane parowania, jeżeli są wymagane. Proxy Bluetooth nie zastępuje adaptera przy parowaniu PIN. |
| Wi-Fi/TCP | Osiągalny adres hosta radia/mostu i port TCP, domyślnie 5000; firmware obsługujący tę metodę |

Przy HA w maszynie wirtualnej lub kontenerze udostępnij odpowiedni port/adapter temu środowisku. Wi-Fi oznacza tu transport TCP do companiona lub mostu obsługiwanego przez meshcore-ha. Szczegóły i aktualne ograniczenia są w [instrukcji połączeń MeshCore](https://github.com/meshcore-dev/meshcore-ha/blob/main/docs/docs/installation.md).

## 3. Najpierw zainstaluj MeshCore

1. Dodaj `https://github.com/meshcore-dev/meshcore-ha` do Marketplace lub jako niestandardową **Integrację** w HACS. Alternatywnie użyj metody ręcznej z dokumentacji upstream.
2. Zainstaluj **MeshCore** i zrestartuj HA.
3. Otwórz **Ustawienia → Urządzenia i usługi → Dodaj integrację → MeshCore**.
4. Wybierz `usb`, `ble` albo `tcp` i podaj dane połączenia.
5. Sprawdź, czy companion jest połączony i czy integracja odczytuje jego dane.
6. Dla kolejnego fizycznego companiona dodaj kolejny wpis **MeshCore**. Dane połączeń i parowania pozostają w tej integracji.

Jeżeli ten etap nie działa, najpierw popraw połączenie w MeshCore. Instalacja Dashboardu nie naprawi sterownika USB, zasięgu BLE ani niedostępnego hosta TCP.

## 4. Instalacja Dashboardu — wybierz jedną metodę

### A. Wbudowany Marketplace

1. Otwórz **Ustawienia → Marketplace → Dodaj z linku**.
2. Wklej `https://github.com/Jabol86/meshcore-dashboard` i dodaj repozytorium. Połącz konto GitHub, jeśli HA o to poprosi.
3. Wybierz typ **Integracja**, jeżeli pojawi się takie pytanie.
4. Otwórz pozycję **MeshCore Dashboard** i wybierz **Zainstaluj**.
5. Zrestartuj Home Assistant, a następnie przejdź do konfiguracji z punktu 5.

Repozytorium należy najpierw dodać linkiem; nie zakładaj, że będzie widoczne w domyślnym katalogu. Zobacz [oficjalny opis Marketplace i repozytoriów niestandardowych](https://www.home-assistant.io/integrations/marketplace/#custom-repositories).

### B. HACS

Jeżeli Twoja instalacja używa HACS: **HACS → ⋮ → Niestandardowe repozytoria**. Dodaj `https://github.com/Jabol86/meshcore-dashboard`, typ **Integracja**, pobierz **MeshCore Dashboard** i zrestartuj HA. [Instrukcja HACS](https://www.hacs.xyz/docs/faq/custom_repositories/).

### C. Instalacja ręczna

1. Otwórz [aktualne wydanie](https://github.com/Jabol86/meshcore-dashboard/releases/latest).
2. Pobierz **`meshcore-dashboard-1.7.18.zip`** — paczkę do instalacji ręcznej.
3. Rozpakuj i skopiuj katalog `custom_components/meshcore_dashboard` do katalogu konfiguracyjnego HA, tak aby plik manifestu znalazł się tutaj:

   ```text
   /config/custom_components/meshcore_dashboard/manifest.json
   ```

4. Nie twórz dodatkowego poziomu `meshcore-dashboard-1.7.18/custom_components/...` wewnątrz `custom_components`.
5. Zrestartuj HA i skonfiguruj integrację.

`meshcore_dashboard.zip` jest osobną paczką dla Marketplace/HACS: ma pliki komponentu bezpośrednio w głównym katalogu ZIP. `checksums.txt` zawiera SHA-256 obu paczek. Archiwa „Source code” z GitHuba nie są dedykowanymi paczkami instalacyjnymi.

## 5. Pierwsza konfiguracja

1. **Ustawienia → Urządzenia i usługi → Dodaj integrację → MeshCore Dashboard**.
2. Ustaw tytuł panelu, domyślnie **MeshCore**.
3. Wybierz companiony. Pusta lista oznacza wszystkie obecne i przyszłe wpisy MeshCore.
4. Ustaw archiwum:

   | Ustawienie | Domyślnie | Zakres |
   | --- | --- | --- |
   | Zapis archiwum | Włączony | Wł./wył. |
   | Retencja | 7 dni | 1–30 dni |
   | Limit wiadomości | 5000 łącznie | 100–20000 |

5. Zakończ konfigurację i otwórz **MeshCore** w menu bocznym. Adres panelu to `/meshcore-dashboard`.
6. Jeśli masz kilka companionów, wybierz właściwy w górnym selektorze.

Panel i archiwum rejestrują się automatycznie. Nie dodawaj wpisu `panel_custom`, zasobu Lovelace, plików do `www` ani automatyzacji archiwum. Opcje integracji można później zmienić w **Urządzenia i usługi → MeshCore Dashboard → Konfiguruj**.

## 6. Funkcje i obsługa

### Trzy motywy wyglądu

Kliknij ikonę palety w górnym pasku → **Wygląd panelu**. Dostępne są **Klasyczny** (dotychczasowy, zgodny z jasnym/ciemnym motywem HA), **Jasny** (białe karty i granatowo-turkusowe akcenty) oraz **Radiowy** (tryb Ciemny/Jasny, kolory RX/TX i Inter). Wybór jest natychmiastowy i zapisuje się w tej przeglądarce, osobno dla użytkownika HA. Nie zmienia motywu całego Home Assistanta, układu kart, pól, opcji, szkicu, kanału ani ustawień radia. Domyślny jest Radiowy w trybie Ciemnym, jeżeli przeglądarka nie ma zapisanego wcześniejszego wyboru. W Radiowym wybierz **Tryb Radiowego → Ciemny / Jasny**; jasny wariant używa tych samych czcionek i układu, z kolorami dopasowanymi do białych kart. Istniejące wybory Klasyczny/Jasny pozostają zachowane. Inter jest w paczce i nie wymaga zewnętrznego serwera czcionek.


### Przegląd i companion

- Liczniki TX/RX, błędy RX, sygnał, bateria i inne parametry udostępniane przez MeshCore. Liczniki dotyczą całego ruchu radia od jego restartu.
- Wykres aktywności z historii HA dla dostępnych liczników. Przerwa oznacza brak pomiarów albo restart licznika, a nie automatycznie brak ruchu.
- **Wyświetlane parametry**: osobny wybór i kolejność góry/dół. Ustawienia są lokalne dla użytkownika HA i companiona.
- **Opcje companiona**: advert lokalny, advert flood, szukanie pobliskich węzłów i ogłoszenie obecności osobom. Odpowiedź zależy od urządzeń, zasięgu i firmware.
- **Hashe ścieżki companiona**: odczyt, wybór 1/2/3 bajtów i jawny zapis. Panel ponownie odczytuje wartość, zanim pokaże zielone potwierdzenie. To inne ustawienie niż szerokość hashy w TRACE.

Do statystyk companiona włącz **Enable Self Diagnostics** w opcjach MeshCore; bateria/telemetria zależą też od udostępnianych sensorów i ustawień Self Telemetry. Historia wymaga rejestrowania odpowiednich encji przez Recorder.

### Kanały

- Wybór kanału, ulubione i filtr tylko ulubionych; zapamiętywanie ostatniego kanału.
- Wiadomości na żywo oraz archiwum; cytowanie przez **Cytuj**. **Enter** wysyła, **Shift+Enter** dodaje nową linię.
- Licznik bajtów UTF-8 uwzględnia cytat i robi się czerwony po przekroczeniu znanego limitu. Dla kanału limit zależy również od nazwy nadawcy; przy braku tej nazwy dokładny limit nie jest zgadywany.
- Wybór regionu, własny region, skróty i powrót do **Domyślny radia**. Region opisuje zakres flood, nie położenie geograficzne nadawcy; obsługa zależy od firmware i usług MeshCore.
- Przy wiadomości: region, RSSI, SNR, hopy i `1b/2b/3b` z rzeczywistych danych pakietu. Brak danych oznacza `—`/`—b`, a nie zero lub domyślny hash.
- Wysłana wiadomość: `0 ●` podczas nasłuchu retransmisji, zielony licznik i `✓` po odebraniu retransmisji. To nie ACK wszystkich odbiorców. Gdy obserwacja jest niemożliwa albo brak raportu, panel to rozróżnia.
- Przycisk `↻` po zakończeniu nasłuchu bez retransmisji umożliwia ręczne ponowienie. Zachowuje treść, kanał i wybór regionu; nie kasuje szkicu. Stare wiadomości bez zapisanych danych nie są ponawiane na podstawie zgadywanego regionu.
- **Zarządzaj kanałami**: dodawanie/zapis na companionie, zastępowanie wybranego slotu po potwierdzeniu, usuwanie i ustawienia skrótów regionów.
- Liczniki nieprzeczytanych z zachowanego archiwum. Widoczne otwarcie kanału oznacza go jako przeczytany. Stan i ostatni kanał zapisują się w tej przeglądarce per użytkownik i companion; nie synchronizują się między przeglądarkami. Pierwsza wizyta ustala punkt odniesienia teraz.

### Prywatne

Rozmowy z kontaktami, filtrowanie nazwy/klucza i rodzaju, domyślnie osoby. Kontakt dodasz z listy odkrytych, jednoznacznego prefiksu znanego klucza lub pełnej karty kontaktu. Krótki hash trasy 1–3 bajty nie jest wystarczającą tożsamością nowej osoby. Status dostarczenia DM wymaga ACK. Limit DM wynosi 160 bajtów UTF-8, włącznie z cytatem.

### RPT

- Lista znanych i odkrytych repeaterów, wyszukiwanie i ulubione. Odkryty wpis nie oznacza aktywnego monitoringu.
- Odczyt statusu i telemetrii z lokalnym potwierdzeniem, informacje o urządzeniu, lokalny/flood advert.
- Konsola domyślnie zwinięta; polecenia i logowanie działają zgodnie z uprawnieniami danego RPT.
- Ręczna sekwencja TRACE z podpowiedziami nazw i opcjonalnym powrotem. Przykład: `A → B → C`, z powrotem `A → B → C → B → A`. Wynik pokazuje RTT oraz pomiary odcinków, jeśli radio je zwróci. Bez powrotu potwierdzane jest przekazanie próby do radia, nie pełne RTT.
- Sąsiedzi: **1. Rozpocznij odkrywanie**, odczekaj okno 60 s, potem **2. Pobierz sąsiadów**. Sam odczyt może zwrócić dotychczasową tabelę.
- Graf sąsiadów i mapa. Punktem odniesienia jest **GPS wybranego RPT**. Węzły bez współrzędnych nie są umieszczane w wymyślonych miejscach. Kolor pokazuje zmierzony odcinek sąsiad → RPT, nie jakość całej trasy. Mapa wymaga dostępu przeglądarki do kafelków OSM i zachowuje atrybucję.

Do cyklicznego monitoringu dodaj RPT w **MeshCore → Konfiguruj → Add Repeater Station**; włącz potrzebną telemetrię oraz sensory sąsiadów. Interwał ustawia meshcore-ha, domyślnie 7200 s, i może go wydłużać polityka ruchu. Dashboard sam nie odpytuje RPT co minutę — odświeża historię HA. Zobacz [śledzenie węzłów upstream](https://github.com/meshcore-dev/meshcore-ha/blob/main/docs/docs/remote-device-tracking.md).

### Komunikaty, odświeżanie i jednostki

Historia komunikatów służy błędom i zdarzeniom technicznym. Zwykłe wysłanie wiadomości albo udany zapis ustawienia nie zaśmieca tej historii. Komunikaty można przeczytać, usuwać i czyścić. **Odśwież panel** przeładowuje kod i style; nie przeładowuje backendu Pythona. Odświeżenie list/historii i zapytanie do RPT to osobne czynności.

SNR jest w **dB**, RSSI w **dBm**. Wyższy SNR zwykle oznacza większy zapas odbioru, ale poprawny odbiór LoRa jest możliwy także przy ujemnym SNR. Kolory są orientacyjne i zależą m.in. od SF. **dBi** to zysk anteny — nie odczyt z wiadomości.

## 7. Archiwum, dane i uprawnienia

Archiwum działa na hoście HA także przy zamkniętym panelu. Nowe dane są zapisywane z krótkim opóźnieniem; nagła utrata zasilania może utracić ostatnie sekundy. Interfejs rozmowy pobiera do 300 wpisów z ostatnich 7 dni; większa retencja dotyczy przechowywania/API. Przeglądarka przechowuje także osobną lokalną kopię.

Nie da się odzyskać wiadomości, których HA nigdy nie odebrał. Starsze wpisy Logbook są odczytywane, gdy są dostępne, ale nie zawsze mają metadane. Wyłączenie archiwum zatrzymuje nowy zapis i nie kasuje od razu poprzednich danych. Administracyjne czyszczenie archiwum HA i czyszczenie lokalnej kopii to oddzielne operacje. Usunięcie wpisu integracji Dashboard usuwa jego archiwum z HA.

Odczyt API wymaga zalogowania. Użytkownik bez uprawnień administratora widzi tylko wiadomości powiązane z dostępnymi dla niego encjami. Operacje radiowe podlegają uprawnieniom meshcore-ha i urządzenia. Bot nie jest dołączony; prywatny projekt może używać [API](API.md). Wiadomości nie są wysyłane przez Dashboard do zewnętrznego serwera archiwum; podkład OSM i pobieranie aktualizacji wymagają połączeń internetowych.

## 8. Aktualizacja i przejście ze starego panelu

Aktualizuj przez Marketplace/HACS, zrestartuj HA i przeładuj przeglądarkę. Przy instalacji ręcznej zastąp katalog komponentu nowym z paczki i zrestartuj HA. **Odśwież panel** pomaga przy zmianach JS/CSS, ale nie zastępuje restartu po zmianie Pythona.

Jeżeli wcześniej kopiowałeś pliki do `www`: najpierw uruchom i sprawdź nowy panel, potem usuń wyłącznie stary wpis **MeshCore** z `panel_custom` oraz starą automatyzację/pakiet archiwum MeshCore. Zachowaj inne pulpity. Po edycji YAML sprawdź konfigurację i zrestartuj HA. Stare pliki `www/meshcore-dashboard` możesz usunąć po potwierdzeniu migracji; instalator nie usuwa ich sam.

## 9. Gdy coś nie działa

| Objaw | Co sprawdzić |
| --- | --- |
| Nie ma repozytorium w wyszukiwarce | Dodaj pełny link repozytorium i typ Integracja; sprawdź połączenie GitHub. |
| Nie ma MeshCore Dashboard przy dodawaniu integracji | Czy pliki zainstalowano we właściwym katalogu, czy MeshCore działa, czy wykonano restart HA? Sprawdź logi HA. |
| Lista companionów jest pusta | Najpierw dodaj wpis MeshCore z działającym radiem; potem sprawdź wybór companionów w opcjach Dashboardu. |
| Brak TX/RX lub wykresu | Włącz Self Diagnostics, dostępność encji i zapis Recorder; poczekaj na co najmniej dwa odczyty liczników. |
| Puste fragmenty wykresu RPT | Sprawdź wiek pomiaru, monitoring i interwał upstream. „Odśwież status” pobiera nowy odczyt; samo odświeżenie wykresu nie odpytuje radia. |
| Wiele RPT ma nieznany stan | Kontakty odkryte nie są automatycznie monitorowane. Dodaj do śledzenia tylko te, które chcesz odpytywać. |
| Brak retransmisji lub ACK | Sprawdź rodzaj wiadomości, zasięg, routing i firmware; brak retransmisji kanałowej nie dowodzi braku odbiorców. |
| Region, RSSI albo bajty są nieznane | Metadane nie zostały udostępnione/skorelowane lub pochodzą ze starego archiwum; panel ich nie wymyśla. |
| Odkrywanie/konsola/TRACE daje błąd | Sprawdź obsługę firmware, hasło/ACL, uprawnienia i limit ruchu MeshCore. |
| Mapa bez tła lub części węzłów | Sprawdź dostęp do OSM i GPS RPT/sąsiadów. Błąd kafelków nie usuwa rzeczywistych punktów GPS. |
| Nie pojawia się nowa ikona | Lokalna marka wymaga HA 2026.3+. Zrestartuj HA i przeładuj frontend; ikony są buforowane. Ikona menu bocznego może pozostać standardowym symbolem radia. |
| Zniknęły lokalne preferencje/odczyty | Inna przeglądarka, adres HA lub wyczyszczona pamięć lokalna mają osobny stan. |

## 10. Kontrola po instalacji i usuwanie

Sprawdź połączenie, listy kanałów/kontaktów i statystyki. Wyślij krótką wiadomość do własnego drugiego radia; dla DM sprawdź ACK. Zamknij panel, odbierz wiadomość i sprawdź archiwum po otwarciu oraz restarcie HA. Sprawdź telefon i konto bez administratora, jeżeli z nich korzystasz. Zmiany kanałów/ustawień wykonuj na świadomie wybranym companionie.

Aby usunąć integrację: usuń **MeshCore Dashboard** w **Urządzenia i usługi** (usuwa panel i archiwum), odinstaluj jej pliki w Marketplace/HACS i zrestartuj HA. Integracja radiowa MeshCore jest osobnym projektem. Preferencje i wiadomości lokalne pozostają w przeglądarce do ich wyczyszczenia.

Kod ma licencję [MIT](../LICENSE). Walidacja opiera się na testach kontraktów i atrapach HA/radia; autor tej aktualizacji nie uruchamiał Twojego HA ani fizycznego radia. Wybrana ikona to **Hex / wariant 6**; [źródła i warianty](branding/README.md).
