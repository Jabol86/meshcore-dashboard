# MeshCore Dashboard 1.7.7

## Region nadawania na kanale

- W zakładce **Kanały** wybierz kanał i wpisz nazwę w polu **Region**, np. `pl-mz`, jeśli tak nazywa się region skonfigurowany w sieci.
- Panel zapamiętuje region w przeglądarce osobno dla każdego użytkownika HA, companiona i kanału. Wyczyść pole, aby użyć domyślnego ustawienia radia.
- Jeśli companion odrzuci region, meshcore-ha może nadać wiadomość poza nim. Panel pokazuje tę informację przy polu.

## Aktualizacja

Pobierz wersję 1.7.7 w Marketplace lub HACS, zrestartuj Home Assistant i przeładuj przeglądarkę.

Publikacja wymaga przejścia testów kontraktów Python, modelu JavaScript i struktury paczek ZIP. Test na docelowym radiu pozostaje do wykonania.
