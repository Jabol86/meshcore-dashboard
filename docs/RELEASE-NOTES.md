# MeshCore Dashboard 1.7.15

Licznik długości wiadomości staje się czerwony i pokazuje „za długa” po przekroczeniu limitu. Skrócenie treści przywraca zwykły kolor. Liczymy bajty UTF-8 całej wysyłanej wiadomości, włącznie z cytatem.

Dla DM limit wynosi 160 B. Dla kanału jest to 160 B minus nazwa radia i separator `: ` — zgodnie z bieżącym meshcore-ha. Nazwę pobieramy lokalnym odczytem SELF_INFO; to nie wysyła pakietu przez mesh. Gdy nie znamy nazwy, nie pokazujemy zgadywanego limitu kanału i oznaczamy na czerwono dopiero przekroczenie pewnej górnej granicy 160 B. Usługa meshcore-ha nadal ostatecznie sprawdza długość przed nadaniem.

Zaktualizuj integrację w Marketplace/HACS i przeładuj panel po restarcie HA.
