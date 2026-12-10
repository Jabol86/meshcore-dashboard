# MeshCore Dashboard 1.7.2

## Trasy z listy RPT

W oknie badania trasy można wyszukać RPT po nazwie lub kluczu, dodać hop z listy stacji znanych i odkrytych, zmieniać kolejność i usuwać hopy. Wybór dodaje hash o wybranej szerokości. Docelowy RPT i trasa powrotna są dodawane automatycznie. Wstawienie zapisanej trasy zachowuje obsługiwaną szerokość hashy zamiast skracać je do jednego bajtu.

## Wykres

Nowy układ rezerwuje miejsce na legendę, opis i suwak wewnątrz karty. Linie łączą średnie tempo między odczytami, mają delikatne wypełnienie i pozostawiają rzeczywiste przerwy w danych. Nie jest to pomiar każdego pakietu ani interpolacja ruchu po ostatnim odczycie. Elementy wykresu mają obszar przycięcia.

## Wybór parametrów

Przycisk „Wyświetlane parametry” pozwala wybrać z listy METRICS osobno górny pasek oraz dolną sekcję Przeglądu. Można ukryć wszystkie parametry grupy lub przywrócić domyślne. Wybór jest zapisywany w przeglądarce, osobno dla użytkownika HA i companiona. Dotyczy widoczności, nie zmiany ustawień radia.

## Advert i osoby w okolicy

Opcje companiona zawierają „Ogłoś obecność · osoby”: jeden advert lokalny i 60 sekund nasłuchu, po którym lista kontaktów jest odświeżana. Advert pozwala innym odkryć Twój companion, ale nie wymusza ich odpowiedzi. Wynik nie potwierdza braku osób w okolicy. Osobny przycisk wyszukuje pobliskie węzły obsługujące discovery.

## Sąsiedzi RPT: dwa kroki

1. „Rozpocznij odkrywanie” wysyła do wybranego RPT `discover.neighbors`.
2. Panel odlicza 60 s na zebranie odpowiedzi. Potwierdzenie „OK - Discover sent” z samego RPT jest rozróżniane od przyjęcia polecenia przez companion i rozpoczyna pełne okno 60 s.
3. „Pobierz sąsiadów” odczytuje tabelę i aktualizuje graf. Podczas odliczania przycisk jest zablokowany dla tego RPT. Inne RPT zachowują własny stan.

Brak potwierdzenia lub odpowiedź o nieobsługiwanym poleceniu są pokazywane wprost. Sam upływ 60 sekund nie dowodzi wykonania polecenia na zdalnym RPT. Bez pierwszego kroku można odczytać istniejącą tabelę sąsiadów.

Zachowanie 60 s sprawdzono w [kodzie firmware RPT](https://github.com/meshcore-dev/MeshCore/blob/main/examples/simple_repeater/MyMesh.cpp). Polecenie jest opisane w [dokumentacji CLI](https://github.com/meshcore-dev/MeshCore/blob/main/docs/cli_commands.md). Funkcja wymaga zgodnego firmware i uprawnień RPT.

## Instalacja i aktualizacja

Zainstaluj 1.7.2 w Marketplace/HACS, uruchom HA ponownie i przeładuj przeglądarkę. Pierwsza instalacja: Ustawienia → Marketplace → Dodaj z linku → `https://github.com/Jabol86/meshcore-dashboard`, następnie dodaj integrację w Urządzeniach i usługach.

Paczki: `meshcore_dashboard.zip` dla Marketplace/HACS, `meshcore-dashboard-1.7.2.zip` do instalacji ręcznej, `checksums.txt` z SHA-256. Wymaga działającego meshcore-ha. Bot pozostaje osobnym projektem.

Walidacja: 15 testów Python (w tym 2 testy paczek), 28 testów modelu JS i 27 scenariuszy przeglądarkowych na atrapie HA. Nie wykonano testu fizycznego radia ani pełnego startu HA.
