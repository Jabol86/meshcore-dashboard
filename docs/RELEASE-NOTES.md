# MeshCore Dashboard 1.7.13

- Region i RSSI/SNR/hopy są w jednym rzędzie pod wiadomością. Dłuższy region ma pełny opis w podpowiedzi.
- Zamiast zdania o liczbie retransmisji: `0 ●` podczas nasłuchu, zielona liczba i `✓` po odebraniu retransmisji. To nie jest ACK wszystkich odbiorców. Nieobserwowalny lub brakujący wynik pozostaje oznaczony jako brak danych, bez fikcyjnego zera.
- Po zakończeniu nasłuchu bez retransmisji pojawia się przycisk `↻` do ręcznego ponowienia. Zachowuje treść (także cytat), kanał i wybór regionu z oryginalnego nadania. Nie zmienia szkicu. Każda próba ma osobny send_id. Stare wiadomości bez zapisanego regionu i zmienione kanały nie są ponawiane na podstawie bieżących preferencji.
- Zapis ustawień hashy companiona pokazuje animowany stan oczekiwania, a po sprawdzeniu odczytu zielone „✓ Zapisano i potwierdzono”. Błąd ma czerwony komunikat. Udane zapisy nie zaśmiecają historii powiadomień technicznych.

Zaktualizuj w Marketplace/HACS, zrestartuj HA i przeładuj panel. Testy używają atrap HA i Edge; bez fizycznego radia.
