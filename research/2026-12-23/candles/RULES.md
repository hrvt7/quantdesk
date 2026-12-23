Rögzítve 2026-12-23 reggel, a futtatás ELŐTT (Ádám: „Futtasd”). Gyertyaalakzatok önálló jelzésként.

Alap: csak lezárt gyertya, A = ATR(14) az alakzat utolsó gyertyáján. Test = |záró − nyitó|, T = csúcs − mélypont. Az alakzat utolsó gyertyájára T >= 0,8 A.
Előzmény (mind az öt alakzatnál): az alakzat előtti záró legalább 1 A-val lejjebb van a 10 gyertyával korábbinál (vétel); eladásnál tükrözve.
1) Elnyelő: előző gyertya piros, mostani zöld, teste >= 0,5 A és nagyobb az előzőnél, nyitó <= előző záró + 0,05 A, záró >= előző nyitó. Tükrözve eladás.
2) Kalapács (vétel): alsó kanóc >= 2 × test és >= 60% T, felső kanóc <= 15% T.
3) Hullócsillag (eladás): a 2) tükörképe.
4) Doji: test <= 10% T; belépés a KÖVETKEZŐ gyertyán, ha az a doji csúcsa fölött zár (vétel) / mélypontja alatt (eladás).
5) Hajnalcsillag / esthajnalcsillag: 1. gyertya piros, test >= 0,7 A; 2. test <= 0,3 A; 3. zöld, záró az 1. testének fele fölött. Tükrözve.

Változatok: A) önmagában. B) fontos szintnél: az alakzat szélső pontja 0,25 A-n belül van egy megerősített fordulóponttól (5-5 gyertyás, utolsó 100 gyertya) vagy az előző nap (UTC) azonos oldali szélsőértékétől, és a záró a szint jó oldalán van. C) a nagy trend irányába: EMA200 a 20 gyertyával korábbihoz képest.

Belépés: záróár. Stop: az alakzat szélső pontja + 0,1 A. Cél 2R. Legfeljebb 40 gyertya. Egy gyertyán belül a stop van előbb; rés a stopon át: nyitóár. Stop távolság > 0,03%. Alakzatonként, változatonként, piaconként és idősíkonként egyszerre egy kötés.
Belépési idő: 8–22 óra Bécs, BTC bármikor. Díj: lib/costs.ts tradeCost + slipCost (célnál egy, máskor két piaci teljesítés).

Piacok: arany (MT5, 2022-09-től) 15p/1ó/4ó; BTC, ETH (Binance, 2021-től) 15p/1ó/4ó; 10 devizapár (Yahoo, 2024-től) 1ó/4ó; NVDA, V, QQQ (Yahoo) 1ó.

Fő teszt: 5 alakzat × 3 változat, minden piac együtt = 15 próba. A t értéket napra csoportosítva számolom (az egyszerre mozgó piacok miatt).
Elfogadás: átlag > +0,05R, legalább 100 kötés, mindkét időfél +, t >= 2. Mivel 15 próba van, a biztos szint t >= 2,9; 2 és 2,9 között csak „jelölt”.
Piac × idősík bontás: ugyanez a küszöb, de ott sok a próba, ezért összevetem a véletlennel: ugyanannyi kötés, ugyanarra az oldalra, ugyanakkora stoppal (A-ban mérve), véletlen gyertyán, 40 ismétlés. Kérdés: hány cella menne át véletlenül is.

EREDMÉNY (2026-12-23): ELUTASÍTVA. Mind a 15 fő próba negatív díj után (−0,22…−0,58R), a 103 darab 100+ kötéses piac × idősík cellából egy sem ment át.
Díj nélkül (utólagos ellenőrzés, nem elfogadási feltétel): −0,14…+0,005R, a véletlen belépőnél egyik alakzat sem jobb; a kalapács rosszabb (−0,074R, t −3,5).

MÁSODIK KÖR, rögzítve 2026-12-23 07:35, a futtatás ELŐTT (Ádám: „Használjon mindent”). A még nem mért alakzatok, az alakleírás a confluence/conf.mts.txt-ben rögzített forma: harami, csipesz, áttörő vonal/sötét felhő, három katona/varjú, marubozu.
Belépés, stop (az alakzat szélső pontja + 0,1 A), cél 2R, 40 gyertya, díj, változatok (A/B/C), elfogadás: ugyanaz, mint fent. A teljes sor így 10 alakzat × 3 = 30 próba, a biztos szint t >= 3,1.
Az élő laborba az eredménytől függetlenül mind bekerül, mérésre, tizedannyi kockázattal; az 500-as és az Alpaca számlákra nem.

EREDMÉNY, második kör (2026-12-23): mind a 15 próba negatív díj után (−0,06…−0,57R), 114 cellából egy sem ment át. Legkevésbé rossz: három katona/varjú −0,08R (4540 kötés). Díj nélkül −0,12…+0,04R.
Mind a kilenc szabály (tíz alakzat) 2026-12-23-tól a laborban fut, tizedannyi kockázattal; az élő kód a kutatás jeleinek kb. 90%-ával egyezik (eltérő ATR-simítás miatt).
