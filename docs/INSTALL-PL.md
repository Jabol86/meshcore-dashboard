# Instalacja i sprawdzenie MeshCore Dashboard 1.7.15

1. `meshcore-ha` musi już działać z companionem. Dla kilku urządzeń dodaj kilka wpisów integracji MeshCore: USB, Bluetooth albo TCP dla Wi-Fi.
2. Wbudowany Marketplace: **Ustawienia → Marketplace → Dodaj z linku** → `https://github.com/Jabol86/meshcore-dashboard`. Połącz GitHub, jeżeli pojawi się taki krok. Repozytorium trzeba dodać linkiem — nie jest jeszcze w domyślnym katalogu. W starszym HA z HACS: trzy kropki → **Niestandardowe repozytoria**, ten sam adres, typ **Integracja**.
3. Pobierz MeshCore Dashboard i zrestartuj HA.
4. Ustawienia → Urządzenia i usługi → Dodaj integrację → **MeshCore Dashboard**.
5. Wybierz widoczne companiony lub zostaw puste dla wszystkich obecnych i przyszłych. Ustaw retencję i limit archiwum. Zakończ konfigurację.
6. Otwórz MeshCore w menu. Adres nowego panelu: `/meshcore-dashboard`.

Nie dodawaj nowego `panel_custom`, zasobu Lovelace ani pakietu historii YAML.

## Paczka do pobrania

[Wydanie 1.7.15](https://github.com/Jabol86/meshcore-dashboard/releases/tag/1.7.15) zawiera paczkę Marketplace `meshcore_dashboard.zip` oraz paczkę ręczną `meshcore-dashboard-1.7.15.zip`. Do instalacji ręcznej skopiuj katalog `custom_components/meshcore_dashboard` z drugiej paczki do `/config/custom_components/`, uruchom HA ponownie i dodaj integrację. Plik `checksums.txt` zawiera sumy SHA-256.

## Przejście ze starej wersji

Najpierw sprawdź nowy panel. Następnie usuń stary wpis MeshCore z `panel_custom` i wyłącz stary pakiet/automatyzację archiwum. Pozostałe pulpity zachowaj. Po zmianie YAML sprawdź konfigurację i zrestartuj HA. Stare pliki WWW możesz zachować na czas próby. Nowa integracja nie usuwa ich automatycznie.

## Próba na docelowym HA

- Potwierdź nazwy i stany companionów; wybierz co najmniej dwa różne urządzenia, jeżeli je masz.
- Sprawdź listy kanałów i kontaktów oraz liczniki radia. Statystyki mogą wymagać Self Diagnostics w meshcore-ha.
- Wyślij krótką wiadomość do własnego drugiego radia i sprawdź odbiór oraz ACK dla DM.
- W zakładce **Kanały** wybierz kanał, rozwiń **Region** i wybierz gotowy region albo **Własny region…**, aby wpisać nazwę. Aby wrócić do ustawienia radia, wybierz **Domyślny radia**.
- Zamknij panel, odbierz nową wiadomość, otwórz go ponownie i sprawdź archiwum. Powtórz po restarcie HA.
- Sprawdź wpisy RPT i pojedyncze zapytanie do własnego RPT. Operacje wymagają odpowiednich uprawnień i zgodnego firmware.
- Dodanie/usunięcie kanału testuj na świadomie wybranym slocie. Zastąpienie istniejącego slotu wymaga potwierdzenia.
- Sprawdź telefon i komputer oraz konto użytkownika bez uprawnień administratora.

Wydanie zostało sprawdzone testami kontraktów i atrapą API. Test fizycznych połączeń oraz uruchomienia w Twoim HA pozostaje etapem instalacji.

## Prywatny bot

Bot nie jest częścią tej integracji: nie ma zakładki, kodu odpowiedzi ani jego ustawień. Osobny prywatny projekt może korzystać ze zdarzenia `meshcore_dashboard_message`, usług `meshcore.send_message` / `meshcore.send_channel_message` i API historii opisanego w [API.md](API.md). Jego kod, hasła i listy odbiorców przechowuj poza tym publicznym repozytorium.
