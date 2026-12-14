# MeshCore Dashboard 1.7.14

- Mniejsze potwierdzenie retransmisji przy prawej krawędzi dymka. Pasek regionu i parametrów odbioru nie rozciąga się przez całą wiadomość.
- Przy parametrach odbioru jest szerokość hasha odebranego pakietu: `1b`, `2b` lub `3b`. Brak danych to `—b`. Nie jest to odczyt aktualnego ustawienia nadajnika.
- Zakładka Kanały przywraca ostatni otwarty kanał dla wybranego companiona. Wybór jest zapamiętany w tej przeglądarce dla użytkownika HA, także po przeładowaniu.
- Lista kanałów i selektor na telefonie pokazują liczbę nieprzeczytanych wiadomości z dostępnego archiwum od ostatniego otwarcia kanału. Własne nadania i kolejne raporty tej samej wiadomości nie zwiększają licznika. Otwarcie kanału w widocznym panelu oznacza go jako przeczytany. Przy pierwszej wizycie powstaje punkt odniesienia; poprzednie archiwum nie jest masowo oznaczane jako nowe.

Zaktualizuj w Marketplace/HACS, zrestartuj HA i przeładuj panel. Odtwarzanie wiadomości z czasu zamknięcia panelu wymaga włączonego archiwum integracji. Historia jest ograniczona jego okresem i limitem. Testy używają atrap HA i Edge; bez fizycznego radia.
