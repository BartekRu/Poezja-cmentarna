# Poezja cmentarna

Dwujęzyczna antologia angielskiej poezji cmentarnej XVIII wieku (Graveyard School) z prekursorami. Część pierwsza: polski przekład roboczy z komentarzem. Część druga: oryginały angielskie w tej samej numeracji. Na końcu słownik dawnej angielszczyzny. Egzemplarz prywatny, nie do sprzedaży.

Decyzje zmieniające instrukcję projektu: [`ustalenia.md`](ustalenia.md).

Przekład roboczy: Claude (Anthropic); redakcja: Tomek.

## Struktura

```
wprowadzenie/   Od tłumacza, Wstęp (markdown; początek części pierwszej)
utwory/NN-autor-tytul/
  karta.md      karta utworu (autor, lata, tytuły, rok, rozdział, żywa pagina, ilustracja)
  en.txt        tekst angielski; pusta linia = nowy akapit wierszowy
  pl.txt        przekład wers w wers; ta sama liczba wersów i akapitów co en.txt
                proza (karta: `forma: proza`, np. nr 29): akapit = jeden wiersz pliku; `@86` = numer akapitu,
                `[…]` = opuszczenie, wiersze `> ` = cytat wierszem; EN i PL muszą mieć tę samą budowę akapitów
  motto.md      motto: oryginał, przekład, źródło
  wstep.md      wstęp (markdown)
  slownik.md    hasła do słownika dawnej angielszczyzny: `wers | hasło | znaczenie`
  przypisy.md   przypisy: `wers | treść`
  zrodlo.md     wydanie bazowe, zasady edycji, bibliografia
dodatki/        elementy całego tomu
  aneks/        aneks „Polska recepcja”: 00-wstep.md (wstęp i przegląd przekładów) oraz katalogi NN-*/
                z plikami karta.md (`utwor` = numer oryginału w tomie, `zrodlo` = krótki opis pod tekstem),
                wstep.md, tekst.txt (jak pl.txt), przypisy.md, zrodlo.md
  noty-o-autorach.md  noty: `## Nazwisko, Imię (lata)`, akapit, wiersz z numerami utworów
  propozycje-tytul-kolofon.md  warianty do wyboru (nie wchodzi do buildu)
  bibliografia.md, kolofon.md  jeśli są w repo, build dołącza je na końcu tomu (po źródłach)
rozdzialy.md    rozdziały: `nr | tytuł | ilustracja otwierająca`
glosariusz.md   stałe odpowiedniki EN → PL
status.md       postęp prac i otwarte sprawy
ustalenia.md    decyzje zmieniające instrukcję projektu
ilustracje/     obrazy (rozdzial-I.jpg, 09-blair.jpg …) i zrodla.md; zasady w ilustracje/README.md
materialy/      surowe teksty źródłowe przed opracowaniem (nie trafiają do buildu)
build/          skrypt budujący wersję roboczą .docx
.github/        GitHub Action: build przy każdym pushu
```

## Wersja robocza (Word)

Każdy push na `main` buduje plik automatycznie. Najnowsza wersja do pobrania:
https://github.com/BartekRu/poezja-cmentarna/releases/download/robocza/antologia-robocza.docx

Lokalnie: `npm install`, potem `npm run build` (wynik w `wyjscie/`, poza repo). Build przerywa się, jeśli `en.txt` i `pl.txt` mają różny podział na akapity. Pliku .docx nie edytuj ręcznie: źródłem prawdy są pliki tekstowe.

Wersja na czytnik (EPUB): `npm run epub` → `wyjscie/antologia-robocza.epub` (wymaga pandoc ≥ 3 i Pillow; fonty EB Garamond osadzane, jeśli są w `EPUB_FONTS` lub `~/.fonts/static`; data eksportu: zmienna `EKSPORT`).

Indeks pierwszych wersów (angielski i polski) build składa sam z `en.txt`, `pl.txt` i tekstów aneksu; nie ma pliku źródłowego. Hasło dostaje początek utworu i każda część po nagłówku `# `, proza trafia do indeksu z pierwszymi słowami. Kolejność końca tomu: słownik, indeks, źródła tekstów i ilustracji, bibliografia, kolofon.

Docelowy skład do druku (A5, Typst) powstanie później.

## Korekta

Uwagi do przekładu najlepiej podawać po numerach wersów, np. `06, w. 23: …`. Fragmenty niepewne są w plikach oznaczone `[do weryfikacji]`, a w Wordzie wyróżnione na żółto.
