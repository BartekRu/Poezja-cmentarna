# Ustalenia: zmiany względem instrukcji projektu

Decyzje Tomka zmieniające instrukcję projektu. Najnowsze na górze. Gdy instrukcja i ten plik się różnią, obowiązuje ten plik.

## 2026-12-26

1. **Aneks „Polska recepcja”, transkrypcja:** grafia zmodernizowana; dawne formy, słownictwo i rymy zostają.
2. **Rydzewski:** w aneksie początek Nocy I (1–2 strony).
3. **Przypisy w aneksie:** minimalne, ok. 5–10 na tekst (trudne słowa, nazwy własne, największe odstępstwa od oryginału).

## 2026-10-12

1. **Thomson, „Winter” (nr 21):** fragment „Zima i śmierć”, 145 w.: w. 1–16 (otwarcie), 256–339 (śmierć wieśniaka w śniegu i „Ah little think…”), 743–787 (zakończenie). Numeracja według wyd. 1735. Cały tekst zostaje w repo (`en-calosc-1735.txt`). Wydanie 1735 zamiast redakcji ostatecznej 1744/1746 – propozycja Claude'a (brak wiarygodnej kopii 1746), do akceptacji; różnice redakcji ostatecznej w `zrodlo.md` i przypisach.

## 2026-10-10

1. **Tytuły *Night-Piece*:** „Obraz nocy” (Carter, nr 15; Cunningham, nr 18). Parnell (nr 6) zostaje przy „Nocnym rozmyślaniu o śmierci”, bo w tytule ma „on Death”.

## 2026-10-09

1. **Oryginały poz. 14–43** dostarczył Tomek (paczka z tekstami), Claude je sprawdził i wgrał do `utwory/`. Teksty są surowe; korekta słowo w słowo przy przekładzie.
2. **Fragmenty zostają:** Thomson, „Winter” (nr 21) – ok. 150 w.; Hervey (nr 29) – ok. 8 stron prozy. Wybór fragmentów przy przekładzie. W repo są pełne teksty.
3. **Bourne (nr 30)** zostaje: „On an Open Grave” z wyd. 1772, z przypisem o wątpliwym autorstwie.
4. **Liczby wersów** sprawdzone; różnią się od szacunków w spisie (§3), np. Grainger 256 (nie ~100), Beattie „Triumph” 212, epitafium Masona 16 (ostatnie 4 w. napisał Gray). Poz. 14–43 mają razem ok. 3460 w. zamiast ~3100: tom rośnie o ok. 360 w. Aktualne liczby: `status.md`.
5. **Ilustracje:** folder `ilustracje/`, nazwy według miejsca w książce, opis każdego pliku w `ilustracje/zrodla.md`; zasady w `ilustracje/README.md`. Build wstawia obrazy w miejsce ramek.
6. **Ilustracje wybrane przez Tomka** (stan w `ilustracje/README.md`): rozdz. I – Friedrich, „Opactwo w dębowym lesie”; rozdz. II – Friedrich, „Cmentarz w śniegu”; rozdz. III – Leypold, „Mgła nad rosyjskim cmentarzem”; nr 1–9 – obrazy zamiast rycin z epoki (zastępuje §7.1–7.3 dla tych pozycji).
7. **Bez ilustracji na całą stronę:** obraz stoi zaraz pod wierszem (gdy brak miejsca – na następnej stronie, bez pustych stron); obraz rozdziału pod tytułem rozdziału. Frontispisy (§7.3) odpadają.

## 2026-10-08

1. **Repozytorium jedynym źródłem prawdy.** Pliki książki są tylko w `BartekRu/Poezja-cmentarna`. Dokumenty projektu na claude.ai nie przechowują kopii.
2. **Dwie części zamiast układu en face** (zastępuje „Układ en face” z §2 i §8):
   - **Część pierwsza, polska:** karta utworu, motto, wstęp, przekład, przypisy; bez oryginału.
   - **Część druga, angielska:** oryginały w tej samej kolejności, numeracji utworów i numeracji wersów.
   - Zasada „wers w wers” zostaje, żeby numery wersów i przypisy działały w obu częściach.
3. **Glosy → słownik** (zastępuje „Glosy przy tekście angielskim” z §6.3): na końcu tomu „Słownik dawnej angielszczyzny” z trudnymi i dawnymi słowami ze wszystkich utworów, alfabetycznie, z odsyłaczami `nr utworu.wers`. Źródłem są pliki `utwory/*/slownik.md`; build łączy je i sortuje.
4. **Build w GitHub Actions.** Każdy push na `main` buduje `antologia-robocza.docx` i publikuje go w wydaniu „robocza”. Plik .docx nie jest wersjonowany w repo.
5. **Korekta poz. 6** (Parnell): ogólna akceptacja stylu przekładu i szablonu opracowania.

## Proponowany układ tomu
1. Część pierwsza: Od tłumacza, Wstęp, rozdziały I–IX (przekład z komentarzem), aneks „Polska recepcja”, noty o autorach.
2. Część druga: oryginały, rozdziały I–IX.
3. Słownik dawnej angielszczyzny.
4. Indeks pierwszych wersów (EN i PL), źródła tekstów i ilustracji, kolofon.
