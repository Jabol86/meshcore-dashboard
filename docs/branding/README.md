# Hex — ikona / icon

## Polski

Właściciel wybrał **wariant 6** z [planszy propozycji](icon-concepts.png): trzy połączone heksagony i zielony sygnał radiowy. Plansza jest materiałem koncepcyjnym wygenerowanym narzędziem graficznym; pliki SVG są czystą, edytowalną implementacją wybranego znaku.

- Źródła: [jasne tło](hex-light.svg), [ciemne tło](hex-dark.svg).
- Paczka HA zawiera `brand/icon.png`, `brand/icon@2x.png`, `brand/dark_icon.png`, `brand/dark_icon@2x.png`, 256/512 px z przezroczystością. Logo w HA korzysta z mechanizmu zastępowania ikoną, jeśli osobne logo nie istnieje.
- Lokalna marka integracji jest obsługiwana od HA 2026.3. Własny znak jest także w nagłówku panelu. Symbol menu bocznego pozostaje standardową ikoną radia.
- Odtworzenie PNG: `node tools/render-brand-icons.cjs` po zainstalowaniu Playwright. To renderowanie wektorów w docelowej rozdzielczości, bez powiększania bitmapy.

## English

The owner selected **concept 6** from the [concept sheet](icon-concepts.png): three connected hexagons and a green radio signal. The sheet is image-generated concept artwork; the SVG files are a clean, editable implementation of the chosen mark.

- Sources: [light background](hex-light.svg), [dark background](hex-dark.svg).
- HA package: transparent 256/512px `brand/icon.png`, `icon@2x.png`, `dark_icon.png`, `dark_icon@2x.png`. HA falls back to the icon when a separate logo is absent.
- Local integration branding requires HA 2026.3+. The mark also appears in the panel header. The sidebar keeps its standard radio icon.
- Rebuild: `node tools/render-brand-icons.cjs` with Playwright installed. SVGs are rendered directly at their target sizes.

[Home Assistant branding requirements](https://contributors.home-assistant.io/core/integrations/brands/). MIT, © 2026 Jabol86.
