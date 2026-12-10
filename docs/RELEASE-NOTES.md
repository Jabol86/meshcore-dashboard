# MeshCore Dashboard 1.7.1

Poprawki codziennej obsługi panelu, wiadomości i widoku sieci.

- Historia powiadomień zawiera awarie i informacje techniczne. Potwierdzenia wysyłki są przy wiadomości; wcześniejsze zwykłe potwierdzenia są pomijane w historii komunikatów.
- Górna belka ma ciągły ruch punktów oraz impulsy TX/RX. Animacja zatrzymuje się w ukrytej karcie i respektuje ograniczenie ruchu w systemie.
- Własna wiadomość pojawia się po przyjęciu przez companion; kopie RX aktualizują ten sam dymek. Końcowy raport zamyka nasłuch. Brak końcowego raportu jest odróżniony od zerowej liczby usłyszanych kopii.
- Archiwum zachowuje ACK, flagi obserwacji i szerokość hashy trasy. Nie odtworzy informacji utraconych przez wcześniejszą wersję archiwum.
- Kanały mają filtr „Tylko ulubione”, obejmujący listę i selektor.
- Wiadomości prywatne i dodawanie odkrytych kontaktów mają filtry nazwy/klucza i rodzaju. Domyślnie pokazują osoby.
- Wykresy pokazują przedziały tempa pakietów, przerywają linię przy niedostępności lub resecie licznika i odświeżają historię co minutę. Nie dopisują fikcyjnych zer po ostatnim odczycie.
- Stany RPT mają objaśnienia. Brak bieżącego pomiaru nie oznacza awarii.
- Odczyt sąsiadów pobiera stronicowaną listę i pokazuje graf z nazwami, SNR w dB, listę pomiarów i czas ostatniego usłyszenia. Może korzystać z Neighbor Entities w meshcore-ha. Link do mapy pojawia się przy dostępnych współrzędnych kontaktu. Graf jest schematem, nie mapą GPS.
- Konsola RPT jest domyślnie ukryta i otwierana przyciskiem. Dymki i okna mają łagodniejsze animacje.

## Aktualizacja

W Marketplace otwórz MeshCore Dashboard i zainstaluj 1.7.1. Uruchom Home Assistant ponownie (zmienił się również backend archiwum), a następnie przeładuj panel w przeglądarce.

Pierwsza instalacja: **Ustawienia → Marketplace → Dodaj z linku** → `https://github.com/Jabol86/meshcore-dashboard`. Następnie dodaj integrację w Urządzeniach i usługach. Wymaga działającego meshcore-ha i przynajmniej jednego companiona.

## Paczki

- `meshcore_dashboard.zip`: automatyczna instalacja Marketplace/HACS, pliki komponentu w głównym katalogu archiwum.
- `meshcore-dashboard-1.7.1.zip`: instalacja ręczna z katalogiem `custom_components/meshcore_dashboard`.
- `checksums.txt`: sumy SHA-256 obu paczek.

Testy obejmują kontrakty Python, model JS i scenariusze przeglądarkowe z atrapą HA na HD, Full HD i telefonach. Fizyczne radio i pełne uruchomienie w docelowym HA wymagają sprawdzenia po instalacji. Bliskość RPT nie gwarantuje usłyszenia retransmisji: panel wyświetla kopie faktycznie zgłoszone przez meshcore-ha. Bot pozostaje osobnym projektem.
