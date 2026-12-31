# CivisSim — symulator procesu wyborczego i legislacyjnego

🌐 **Opis, zrzuty ekranu i wskazówki dla nauczycieli:** [CivisSim na CappySoft.pl](https://cappysoft.pl/2026/11/17/civissim/)

Aplikacja edukacyjna na tablicę interaktywną: wybory do Sejmu (progi, D'Hondt, Sainte-Laguë,
zmodyfikowana Sainte-Laguë, Hare-Niemeyer, 1 lub 41 okręgów) oraz ścieżka legislacyjna
Sejm → Senat → Prezydent (art. 118–122 Konstytucji RP) z tajnym głosowaniem klubów (Hot-Seat).
Interfejs po polsku i angielsku, motyw jasny i ciemny.

Działa w całości w przeglądarce: poza opcjonalnym pokojem klasy nie wysyła żadnych danych, stan lekcji zapisuje w pliku `.civis`
(JSON + SHA-256) oraz awaryjnie w `localStorage`.

© 2026 CappySoft.pl

## Pokój klasy (dodatek)

Uczniowie dołączają telefonem kodem lub QR, pod losowymi pseudonimami. Pokój otwiera przycisk w zakładce I, II albo III.

- **Wybory w klasie:** każdy telefon dostaje kartę do głosowania z komitetami. Głosy są tajne, a przy mniej niż 5 wynik zostaje ukryty. Jeden głos liczy się jak 10 000 i trafia do tabeli, więc od razu widać progi i podział mandatów. „Cofnij” przywraca poprzednie liczby.
- **Głosowanie w Sejmie:** uczniowie trafiają po równo do klubów i głosują za, przeciw albo wstrzymują się. Mandaty klubu dzielą się proporcjonalnie do głosów jego uczniów (największe reszty), brak głosu to nieobecność. O klubach bez uczniów decyduje osoba prowadząca. Działa przy poprawkach, III czytaniu, stanowisku Senatu i wecie.
- W trakcie widać tylko liczbę oddanych głosów. Zmiana komitetów lub etapu przerywa nieaktualne głosowanie.
- Treść jest szyfrowana, a serwery pośredniczące widzą tylko zaszyfrowane dane. Tylko ten dodatek wymaga internetu. Głosowanie jawne i tajne przy komputerze działają jak dotąd.

Połączenie: [CappyRoom](https://github.com/thecappiestsoft/CappyRoom) (`src/vendor/kapi-room.js`, kopia modułu, nie zmieniać tutaj). Kod w `src/room/`, przeliczanie głosów w `src/core/classVote.ts`. Test w przeglądarce, po `npm run build:all`: `node scripts/room-test.cjs` (Chrome albo Edge).

---

## Publikacja na GitHub Pages

Repozytorium jest gotowe do publikacji: **`index.html` leży w katalogu głównym**, a zbudowana
aplikacja w katalogu `assets/` (commitowany). Do wyboru są dwa sposoby:

**A. Najprościej – bez budowania (Deploy from branch)**

1. Wgraj zawartość tego folderu do repozytorium (np. `civis-sim`) na gałąź `main`.
2. *Settings → Pages → Build and deployment → Source: „Deploy from a branch”*, gałąź `main`, folder `/ (root)`.
3. Po chwili aplikacja będzie pod adresem `https://<użytkownik>.github.io/<repozytorium>/`.

Po każdej zmianie w `src/` trzeba uruchomić `npm run build` i zacommitować także katalog `assets/`.

**B. Zalecane dla zespołu – automatycznie (GitHub Actions)**

1. *Settings → Pages → Source: „GitHub Actions”*.
2. Każdy push do `main` uruchamia `.github/workflows/pages.yml`: testy → sprawdzenie tłumaczeń →
   build → publikacja. Nie trzeba commitować `assets/` ręcznie (choć nie przeszkadza).

Wszystkie ścieżki w `index.html` i CSS są względne, więc aplikacja działa zarówno w domenie głównej,
jak i w podkatalogu repozytorium.

Wersja jednoplikowa do pracy bez internetu (np. z pendrive’a): `dist-standalone/civis-sim.html`
– otwiera się dwuklikiem.

## Praca deweloperska

Wymagania: Node.js 20+.

```bash
npm install
npm run dev               # http://localhost:5173 – przebudowa przy każdej zmianie w src/ (odśwież stronę)
npm run build             # src/ → assets/app.js, assets/app.css, assets/fonts/ (dla GitHub Pages)
npm run build:standalone  # dist-standalone/civis-sim.html – jeden plik, działa offline
npm run build:all         # oba powyższe
npm test                  # testy jednostkowe logiki (src/core)
npm run typecheck         # sprawdzenie typów TypeScript
npm run check:i18n        # czy każdy klucz t('...') istnieje w PL i EN
```

Budowanie używa wyłącznie **esbuild** (konfiguracja w `scripts/esbuild.config.mjs`) – bez rozbudowanego
łańcucha narzędzi. **Kod edytuje się tylko w `src/`**; pliki w `assets/` są generowane.

> `index.html` otwarty bezpośrednio z dysku (file://) nie załaduje modułów JS – do podglądu lokalnego
> użyj `npm run dev` albo pliku `dist-standalone/civis-sim.html`.

## Struktura katalogów

```
civis-sim/
├── index.html                  # strona startowa (GitHub Pages) – ładuje assets/app.js i assets/app.css
├── assets/                     # ZBUDOWANA aplikacja (generowana: npm run build) – nie edytować ręcznie
│   ├── app.js · app.css (+ .map)
│   └── fonts/                  # fonty wyodrębnione przez build
├── dist-standalone/            # civis-sim.html – wersja jednoplikowa offline
├── examples/                   # przykładowy plik sesji .civis
├── .github/workflows/pages.yml # automatyczne wdrożenie na GitHub Pages
├── .nojekyll                   # GitHub Pages serwuje pliki bez przetwarzania przez Jekyll
├── package.json · tsconfig.json
├── scripts/
│   ├── esbuild.config.mjs      # wspólna konfiguracja buildu
│   ├── build.mjs               # build dla GitHub Pages
│   ├── dev.mjs                 # serwer deweloperski z automatyczną przebudową
│   ├── build-standalone.mjs    # build jednoplikowy
│   └── check-i18n.mjs          # walidator kluczy tłumaczeń
├── tests/core.test.ts          # testy silnika wyborczego, ścieżki legislacyjnej, koalicji, sum kontrolnych, sali
├── src-tauri/                  # opcjonalna wersja desktopowa (Tauri v2) – szkielet
└── src/                        # ← TU EDYTUJESZ KOD
    ├── main.tsx                # punkt wejścia: providery + przywrócenie autozapisu
    ├── App.tsx                 # zakładki, skróty klawiszowe, autozapis
    ├── core/                   # CZYSTA logika – zero importów z UI/store
    │   ├── types.ts            # typy domenowe + DomainError
    │   ├── electoralEngine.ts  # progi, D'Hondt, Sainte-Laguë (+mod.), Hare-Niemeyer, okręgi
    │   ├── legislativeFsm.ts   # maszyna stanów ścieżki legislacyjnej
    │   ├── coalitionCalc.ts    # większości: zwykła, bezwzględna, 3/5; kalkulator koalicji
    │   ├── checksum.ts         # kanoniczny JSON + SHA-256 (Web Crypto)
    │   ├── hemicycle.ts        # geometria sali (współrzędne biegunowe)
    │   └── random.ts           # deterministyczne „losowanie”
    ├── data/                   # scenariusze (JSON): okręgi, projekty ustaw, komitety demonstracyjne
    ├── store/                  # stan + akcje (Undo/Redo), plik .civis, autozapis
    ├── i18n/                   # useI18n(), słowniki locales/pl.ts i locales/en.ts
    ├── theme/                  # motyw jasny/ciemny
    ├── styles/                 # tokens.css (kolory, fonty), base, layout, components, electoral, parliament, hotseat
    ├── assets/fonts/           # fonty źródłowe (licencja SIL OFL)
    ├── types/                  # deklaracje importów CSS i fontów
    └── ui/
        ├── common/             # Card, Segmented, NumberInput, Toast, ikony SVG…
        ├── layout/             # Header (zakładki, PL|EN, jasno|ciemno), Footer
        ├── electoral/          # I. Wybory: karta do głosowania, ordynacja, protokół, arkusz obliczeń
        ├── parliament/         # II. Sejm i ustawa: porządek obrad, sala, pulpit marszałka, kluby
        │   └── stages/         # panel każdego etapu legislacyjnego w osobnym pliku
        ├── hotseat/            # kurtyna prywatności i tajne głosowanie klubów
        ├── session/            # III. Protokół sesji: plik .civis, opis lekcji, lista uczniów
        └── about/              # „O programie”: opis, autozapis, skróty klawiszowe
```

### Wygląd – jeden system dla wszystkich części

Cała aplikacja (I. Wybory, II. Sejm i ustawa, III. Protokół sesji) korzysta z jednego zestawu tokenów
(`src/styles/tokens.css`, motyw jasny i ciemny): papierowe arkusze z tuszowym obramowaniem, nagłówki
szeryfowe (IBM Plex Serif), liczby krojem maszynowym (IBM Plex Mono), jeden akcent – czerwień – oraz
czarne „instrumenty” (winieta u góry, tablica wyników w sali). Elementy tematyczne: karta do głosowania,
owalne pola ordynacji, pieczątki protokołu, sala z tablicą wyników i pulpit marszałka z licznikami −/+.
Fonty (licencja SIL OFL) są wbudowane w `src/assets/fonts` – działają offline.

### Zasady architektury

- **`core/` jest czysty** – nie importuje Reacta ani store'u; każdą funkcję da się przetestować w Node.
- **Obliczenia na liczbach całkowitych** – porównania ilorazów przez mnożenie na krzyż (`BigInt`),
  dzielniki pomnożone ×10 (1,4 → 14). Ułamki dziesiętne służą wyłącznie do wyświetlania.
- **Jednokierunkowy przepływ danych** – komponenty czytają stan przez `useSim(selector)`,
  a zmieniają go wyłącznie przez `actions.*` z `store/simStore.ts`. Każda akcja trafia do historii Undo/Redo.
- **Wynik wyborów jest pochodny** – `useElection()` przelicza go z komitetów i ordynacji (memo).
- **Tryb „Co jeśli?”** – zmiana metody lub okręgów automatycznie zapisuje migawkę poprzedniego wyniku → kolumna Δ.

### Jak…

- **dodać tekst w UI** – dopisz klucz w `src/i18n/locales/pl.ts` i `en.ts` (TypeScript pilnuje zgodności
  struktury), użyj `t('sekcja.klucz', { param })`, uruchom `npm run check:i18n`.
- **dodać metodę podziału mandatów** – rozszerz `AllocationMethod` w `core/types.ts`, dodaj dzielnik
  w `divisorX10()` (`electoralEngine.ts`), nazwę i opis w `methods`/`methodHints` w słownikach.
- **dodać projekt ustawy** – dopisz obiekt do `src/data/bills_presets.json` (tytuł, opis, podpowiedzi poprawek w PL i EN).
- **zmienić kolory** – `src/styles/tokens.css` (osobne zestawy dla `light` i `dark`).
- **podpiąć natywne okna dialogowe Tauri** – podmień `saveTextFile` / `openTextFile` w `store/persistence.ts`.

## Plik sesji `.civis`

JSON (UTF-8): `meta` (wersja schematu, data, opis klasy, `integritySha256`), `config`, `committees`,
`legislativeSession`, `electoral.snapshot`, `students`. Suma SHA-256 liczona jest z kanonicznego JSON-a
(posortowane klucze) z pominięciem pola `integritySha256`. Przy niezgodności aplikacja ostrzega przed wczytaniem.

## Skróty klawiszowe

| Skrót | Działanie |
|---|---|
| `Ctrl+Z` | Cofnij |
| `Ctrl+Y` / `Ctrl+Shift+Z` | Ponów |
| `Alt+1…3` | Zakładki I. Wybory / II. Sejm i ustawa / III. Protokół sesji |
| `Esc` | Przerwanie głosowania Hot-Seat |

## Program na Windows, macOS i Linux

Gotowe wersje, które działają bez internetu i przeglądarki, są w [wydaniach](https://github.com/thecappiestsoft/CivisSim/releases/latest). Nie mają płatnego podpisu, więc przy pierwszym uruchomieniu system pokaże ostrzeżenie.

Buduje je GitHub Actions z folderu [`desktop/`](desktop): podnieś wersję w `desktop/package.json`, scal zmianę i dodaj tag z tym samym numerem, np. `v1.0.1`. Paczki trafią do szkicu wydania.

## Dostępność

Stan dostępności (WCAG 2.2 AA) opisuje [DOSTEPNOSC.md](DOSTEPNOSC.md).
