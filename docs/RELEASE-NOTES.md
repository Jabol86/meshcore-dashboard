# MeshCore Dashboard 1.7.6

## Czytelniejszy wynik trasy

- Hash hopa jest dopasowywany do nazwy znanego RPT. Powtórne przejście przez tę samą stację pozostaje osobnym odcinkiem z własnym pomiarem.
- Przebieg pokazuje symbole stacji i kierunek przejścia, z oznaczeniem drogi tam i powrotu, gdy pochodzi z ręcznej sekwencji panelu. Na telefonie przebieg jest pionowy, na komputerze poziomy.
- Każdy odbiorca ma dokładny SNR, orientacyjną ocenę oraz cztery graficzne słupki. SNR odnosi się do odbioru na tym odcinku; nie jest mocą nadajnika ani zyskiem anteny.
- Podsumowanie pokazuje czas RTT, najmniejszy zmierzony SNR i odbiór ostatniego odcinka w companionie. Po zakończonym badaniu panel przewija okno do wyniku.
- Rozwijane szczegóły zawierają nadawcę, odbiorcę, hash i SNR każdego odcinka. Brak odczytu pozostaje brakiem danych, bez dopisywania zera. Niejednoznaczny hash pokazuje liczbę pasujących RPT zamiast zgadywać nazwę.

## Aktualizacja

Zainstaluj 1.7.6 w Marketplace/HACS, zrestartuj HA i przeładuj przeglądarkę. Paczki: `meshcore_dashboard.zip`, `meshcore-dashboard-1.7.6.zip`, `checksums.txt`. Bot pozostaje oddzielny.

Walidacja: 15 testów Python (w tym 2 testy paczek), 34 testy modelu JS i 42 scenariusze przeglądarkowe na atrapie HA. Nie wykonano testów fizycznego radia ani pełnego startu HA.
