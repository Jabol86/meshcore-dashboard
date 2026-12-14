# MeshCore Dashboard 1.7.12

- **Przegląd → Opcje companiona → Hashe ścieżki companiona**: odczyt bieżącej szerokości, wybór 1/2/3 bajtów i jawny zapis na wybranym companionie. Po zapisie panel ponownie odczytuje ustawienie, aby je potwierdzić. Brak obsługi firmware nie jest zastępowany domyślną wartością.
- Większe, kolorowe nazwy nadawców oddzielone od treści; wyraźniejsze granice dymków przy zachowaniu obecnego motywu.
- Czytelny opis „Nadano · odebrane retransmisje: 1”. Liczba nie oznacza ACK ani liczby różnych repeaterów.
- Region przy wiadomości kanałowej: region wybrany podczas nadania lub zakres rozpoznany w odebranych pakietach. Brak informacji i nierozpoznany region są oznaczane osobno. Region nie określa lokalizacji nadawcy ani gwarantowanego zakresu pierwotnego nadania.
- Archiwum HA zachowuje nazwy regionów i metadane zakresu także przy zamkniętym panelu. Starszych zapisów pozbawionych tych danych nie da się uzupełnić automatycznie.

Pobierz aktualizację w Marketplace/HACS, zrestartuj Home Assistant i przeładuj panel. Zmiany sprawdzono na atrapach HA i w Edge; bez testu fizycznego radia.
