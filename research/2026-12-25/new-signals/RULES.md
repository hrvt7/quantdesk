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

## EREDMÉNY (2026-12-25 08:40) — egyik sem ment át
R-ben, díj és csúszás után; ÚJ = 2022-09-14 → 2026-12-22, RÉGI = 2015 → 2022-09. Teljes kimenet: result.txt.
| cella | ÚJ kötés | ÚJ átlag | t | RÉGI kötés | RÉGI átlag | véletlen jobb |
|---|---|---|---|---|---|---|
| háromszög 1ó | 44 | −0,043 | −0,3 | 75 | −0,170 | – |
| háromszög 4ó | 8 | +0,444 | 1,2 | 13 | −0,437 | – (kevés) |
| ék 1ó | 137 | −0,090 | −0,8 | 253 | −0,070 | – |
| ék 4ó | 35 | −0,006 | 0,0 | 66 | −0,034 | – |
| NR7-X | 101 | +0,119 | 1,5 | 185 | +0,050 | 2% |
| NR7-Y | 101 | +0,109 | 1,4 | 185 | +0,034 | 6% |
| NR4-X | 159 | +0,074 | 1,2 | 327 | −0,015 | 6% |
| NR4-Y | 159 | +0,068 | 1,1 | 327 | −0,029 | 6% |
| Supertrend 1ó | 537 | +0,053 | 0,9 | 1055 | +0,002 | 20% |
| Supertrend 4ó | 127 | +0,172 | 1,4 | 249 | +0,032 | 16% |
| Ichimoku 1ó | 243 | +0,138 | 1,5 | 441 | −0,055 | 4% |
| Ichimoku 4ó | 67 | +0,122 | 0,7 | 96 | −0,081 | 18% |
- Supertrend: csak a vételi oldal hoz (1ó +0,193 / eladás −0,089; 4ó +0,413 / −0,105): ez az arany 2022 utáni emelkedése, nem a jel tudása.
- NR7: az egyetlen, ami mindkét időszakban, mindkét félidőben és mindkét oldalon pluszos, és a véletlent 98%-ban veri; de t 1,5 és a régi átlag épp a határon (+0,050) → NEM bizonyított. Laborba csak Ádám igenjével.
- COT A) a következő hét aranyát nem mondja meg: együttjárás −0,07…+0,02; amikor a nagy alapok növelték a vételt, a következő hét inkább gyengébb volt (ÚJ +0,14% vs +0,62%, t −1,4; RÉGI t −0,5).
- COT B) szűrőnek nem felel meg: K1 ÚJ mellette +0,073 (879) / ellene +0,131 (860), heti t −0,8; K2 ÚJ +0,142 (956) / +0,053 (783), t +1,3, RÉGI fordítva (+0,002 / +0,078, t −0,8). Egyik „ellene” csoport sem veszteséges.
Ellenőrzés: a négy nyilvános szabály ugyanebben a futásban: flag 148 / +0,267, turtle55 476 / +0,069, orb 541 / +0,091, day_range 574 / +0,096 (az audit: 146 / +0,285, 471 / +0,074, 541 / +0,091, 574 / +0,096).

Eltérések és pontosítások a leírthoz képest (a futás közben derültek ki, a szabályon nem változtatnak):
- Az órás fájl (H1_fixed.csv) 2025 júniusában véget ér. Az első futás ezért csonka volt; a hiányzó részt a 15 perces fájlból képzett órás gyertyákkal pótoltam (az átfedő 16 288 gyertyán a kettő eltérése 0). A fenti számok a teljes sorból vannak.
- NR: a megbízás 8:00-kor (Bécs) kerül ki, és csak akkor, ha az ár akkor a tegnapi sávon belül van. 12 óránál rövidebb (ünnepi) nap nem számít. A belépő gyertyán belül célt nem számolok.
- Supertrend ATR-je 10 gyertyás sima átlag (a szokásos Wilder-simítás helyett).
- Véletlen összevetés: ugyanaz az oldal, stoptávolság és cél A-ban, ugyanannyi gyertya; a napvégi és irányváltós kilépést időkorlát helyettesíti (közelítés).
- COT: kormányzati leállás idején (2019 eleje, 2025 ősze) a jelentések késve jelentek meg; a teszt ilyenkor is a szokásos késéssel számol, vagyis ott kicsit kedvezőbb a valóságnál. Az eredményen ez nem változtat (így sem ment át).

## NR7 a laborban (2026-12-25, Ádám: „Tedd be az NR7-et is”)
lib/nr7.ts, csak labor, csak arany, tizedannyi kockázat. Az élő kód = teszt: 286-ból 286 jel egyezik (nap, óra, irány). Eltérés: az élő percre nézi, melyik szintet érinti előbb; a teszt kihagyta azt az órát, amelyikben mindkettő megvolt.
Felülvizsgálat 40 lezárt kötésnél; a mai szabályon addig nem változtatunk.

## Supertrend emelkedő piacon (UTÓLAGOS vizsgálat, nem előre rögzített; Ádám kérdése)
Csak vételek. A 2015–2026 közti öt legerősebb évben (2017, 2019, 2020, 2024, 2025) és 2023-ban mindkét idősíkon plusz. 200 napos átlag fölött: 1ó ÚJ +0,250R (216, t 2,4), RÉGI +0,062R (269, t 0,6); 4ó ÚJ +0,502R (53, t 2,1), RÉGI −0,026R (61).
Véletlenszerű vétel, ugyanannyi ideig tartva: 1ó +0,148R (valódi +0,193R; a véletlen 32%-ban jobb), 4ó +0,325R (valódi +0,413R; 35%). Vagyis a haszon nagy része az emelkedésé. Kimenet: result-supertrend.txt.
