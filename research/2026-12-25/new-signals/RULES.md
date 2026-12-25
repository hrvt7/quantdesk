# Négy még nem mért jel aranyon — SZABÁLYOK, rögzítve 2026-12-25 08:25, a futtatás ELŐTT
Ádám: „Milyen jelek vannak még, amiket nem néz a rendszer?” → „Mehet, csináld.” Sorrend: 1 COT, 2 ék + lapos háromszög, 3 NR7, 4 Supertrend + Ichimoku.

## Közös
Adat: a javított órájú MT5-arany (audit/H1_fixed.csv, 2015-01 → 2026-12). 4 órás gyertya: az órásból, UTC 0/4/8… határral. Nap: New York-i 17 órától 17 óráig.
Időszak: ÚJ = 2022-09-14-től (fő teszt), RÉGI = 2015-01 → 2022-09-13 (félretett ellenőrzés).
Belépés: a jel utáni gyertya NYITÓJÁN (kivéve NR: szinten), csak 8–22 óra között bécsi idő szerint. Szabályonként egyszerre egy kötés.
Egy gyertyán belül a stop van előbb. Rés a stopon át: nyitóár. Stoptávolság > 0,03%.
Díj: spread 0,085 + jutalék 0,07 + éjszakai kamat + csúszás max(0,085; ár × 0,00003), célnál egyszer, máskor kétszer (ugyanaz, mint audit2.py).
A = ATR(14), sima átlag. Fordulópont: 5 gyertya előtte és 5 utána nem magasabb (alacsonyabb); csak a megerősítés után (5 gyertyával később) használható.
Elfogadás (fő cellák: 12): díj után > +0,05R, legalább 100 kötés az ÚJ időszakban, annak mindkét fele +, a RÉGI időszakban is > +0,05R, t >= 2,9 (12 próba miatt). 2 <= t < 2,9: csak „jelölt”.
A pluszos cellákat összevetem a véletlennel: ugyanannyi kötés, ugyanaz az oldal, ugyanakkora stop és cél A-ban, véletlen gyertyán, 200 ismétlés.
Ami átmegy: csak a laborba. A nyilvános számlára, az 500 €-s és az Alpaca számlára nem.

## 1. COT (irányszűrő, nem belépő)
Adat: CFTC, hivatalos, „Disaggregated Futures Only”, COMEX arany (088691), hetente. MM = Managed Money long − short.
A keddi állás pénteken 15:30-kor (New York) jelenik meg; a teszt csak a következő HÉTFŐ 0:00 UTC-től használja.
A) piac: MM 4 heti változása, illetve MM helye az elmúlt 156 hét sávjában (0–100) megmondja-e a KÖVETKEZŐ hét aranyát (hétfő nyitó → péntek záró)? Együttjárás, 2015–2026, két időszakra külön.
B) kötések: a nyilvános számla négy, független programmal újraszámolt szabálya (turtle55 1ó, flag 1ó: 2015-től; orb 15p, day_range 15p: 2022-09-től), csúszással.
 K1: MM 4 heti változása > 0 = vétel mellett, < 0 = eladás mellett.
 K2: MM a 156 hetes sáv felső felében (> 50) = vétel mellett, alsó felében = eladás mellett.
Szűrő csak akkor (ugyanaz, mint gold-macro): az „ellene” csoport átlaga <= 0 az ÚJ időszakban, a két csoport különbsége heti csoportosítású t >= 2,5, mindkét csoportban 60+ kötés, a RÉGI időszakban azonos irány t >= 1. Ha nem: legfeljebb háttéradat az AI-nak.

## 2. Ék és lapos háromszög (1ó és 4ó)
Az utolsó két megerősített csúcs (H1 régebbi, H2 újabb) és mélypont (L1, L2); mind a négy az utolsó 120 gyertyán belül, a legrégebbi és a legújabb között legalább 15 gyertya; a kitörés legfeljebb 40 gyertyával az utolsó fordulópont megerősítése után. Egy alakzat (ugyanaz a négy pont) egy jel.
 a) Emelkedő háromszög: |H2 − H1| <= 0,3 A és L2 >= L1 + 0,5 A. Vétel, ha a záró max(H1,H2) fölé kerül (az előző záró még nem volt fölötte). Stop: L2. Cél: belépő + (max(H1,H2) − L1).
    Ereszkedő háromszög tükrözve (lapos alj, süllyedő csúcsok): eladás.
 b) Emelkedő ék: H2 >= H1 + 0,5 A, L2 >= L1 + 0,5 A, és a mélypontok vonala meredekebb, mint a csúcsoké (összetartanak). Eladás, ha a záró a mélypontok meghosszabbított vonala alá kerül. Stop: az utolsó 10 gyertya csúcsa + 0,1 A. Cél 2R.
    Ereszkedő ék tükrözve: vétel.
 Időkorlát 60 gyertya. Cellák: háromszög 1ó, 4ó; ék 1ó, 4ó (4).

## 3. NR7 / NR4 (napi szűk sáv utáni kitörés)
Ha a tegnapi nap sávja (csúcs − mély) a legkisebb az utolsó 7 (NR7), illetve 4 (NR4) napból: ma vételi megbízás a tegnapi csúcson, eladási a tegnapi mélyponton; amelyiket az ár előbb eléri (órás gyertyán; ha egy gyertya mindkettőt, kimarad). Csak 8–22 óra közti elérés számít, naponta egy kötés. Belépő: a szint (ha a gyertya már túl nyit rajta: a nyitó). Stop: a tegnapi sáv másik vége.
 Kilépés X: cél 2R, különben a nap végén (New York 17 óra előtti utolsó záró). Kilépés Y: csak a nap végén (vagy stop).
 Cellák: NR7-X, NR7-Y, NR4-X, NR4-Y (4).

## 4. Supertrend és Ichimoku (1ó és 4ó)
 Supertrend(10; 3): irányváltáskor belépés az új irányba. Kockázat = belépő és a vonal távolsága. Kilépés: a következő irányváltás zárója (a vonal követő stop, záróáron). Időkorlát nincs. (2 cella)
 Ichimoku(9, 26, 52): vétel, ha a Tenkan a Kijun fölé keresztez ÉS a záró a felhő fölött van (a felhő az adott gyertyán: a 26 gyertyával korábban számolt két span). Stop: Kijun − 0,25 A. Cél 2R. Időkorlát 100 gyertya. Eladás tükrözve. (2 cella)
