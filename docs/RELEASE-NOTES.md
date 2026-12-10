# MeshCore Dashboard 1.7.3

- Podpowiedzi RPT rozwijają się podczas wpisywania w polu hopów oraz polu wyszukiwania. Obsługują nazwy, klucze, polskie znaki, wybór myszą i strzałkami / Enter. Wybrana nazwa jest zamieniana na hash o wybranej szerokości. Enter w podpowiedziach nie uruchamia badania trasy.
- Kolejność widocznych parametrów można zmieniać strzałkami osobno dla górnego paska i dolnej sekcji. Wybór i kolejność pozostają zapisywane lokalnie dla użytkownika HA i companiona.
- Graf sąsiadów ma własną wektorową ilustrację stacji radiowej i pokazuje wszystkie otrzymane wpisy. Usunięto powieloną dolną listę kart sąsiadów.
- Jeden przycisk „Mapa” otwiera zbiorczą mapę wybranego RPT i wszystkich jego sąsiadów ze znanymi współrzędnymi. Punktem odniesienia jest wyłącznie GPS wybranego RPT. Nie jest zastępowany GPS companiona, lokalizacją domu ani telefonu. Brak GPS jest opisany, bez umieszczania stacji w wymyślonym miejscu.
- Kolorowe linie na mapie oznaczają tylko zmierzone relacje sąsiad → odbierający RPT, z ostatnim SNR. Kliknięcie stacji pokazuje pomiary, datę i odległość od wybranego RPT. To nie jest jakość całej trasy ani dowód bieżącej dostępności. Liczba stacji bez współrzędnych jest widoczna.
- Górna belka przedstawia gęstszą siatkę punktów. Dekoracyjne sygnały przechodzą między węzłami w różnych kierunkach, a rzeczywiste zdarzenia TX/RX dodają impulsy. Animacja jest ograniczona do ok. 12 klatek/s, zatrzymuje się w ukrytej karcie i respektuje ograniczenie ruchu w systemie.

## Mapa

Podkład OpenStreetMap jest pobierany bezpośrednio przez przeglądarkę dopiero po otwarciu okna mapy; potrzebuje internetu. Atrybucja pozostaje widoczna. Widok obsługuje przesuwanie, przyciski skali, dopasowanie wszystkich sąsiadów i klawiaturę. Nie ma pobierania map offline ani automatycznego odpytywania geolokalizacji użytkownika. Lokalizacje pochodzą z advertów kontaktów MeshCore.

## Aktualizacja

Zainstaluj 1.7.3 w Marketplace/HACS, zrestartuj HA i przeładuj przeglądarkę. Paczki: `meshcore_dashboard.zip` dla Marketplace/HACS, `meshcore-dashboard-1.7.3.zip` do instalacji ręcznej oraz `checksums.txt`. Bot nadal jest oddzielnym projektem.

Walidacja: 15 testów Python (w tym 2 testy paczek), 31 testów JS i 33 scenariusze przeglądarkowe na atrapie HA. Testy mapy przechwytują kafelki lokalnie i nie odpytują publicznego serwera OSM. Nie wykonano testów fizycznego radia ani pełnego startu HA.
