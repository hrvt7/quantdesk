# Számít-e a kamat, az infláció és a dollár az aranykötéseinknél? Rögzítve a mérés ELŐTT, 2026-12-24 (Ádám: „ilyen hírekre figyelhetnénk … az AI elemző az adatokkal együtt döntsön”).
Kötések: az öt nyilvános aranyszabály visszatesztje (gold-regime/regime.mts), új 2022-09 → 2026-12 és régi 2015 → 2022-09, díjjal.
Adat (FRED, hivatalos): DFII10 = infláció feletti tízéves kamat, DTWEXBGS = széles dollárindex, T10YIE = várt infláció, DGS2 = kétéves hozam. Belépéskor csak a LEGALÁBB 2 naptári nappal korábbi érték számít (a dollárindexnél 7 nap, mert hetente jelenik meg).
Kérdés A (piac): mozog-e az arany az infláció feletti kamattal ellentétesen? Napi változások együttjárása ugyanazon a napon, ÉS következő napon (csak az utóbbi használható).
Kérdés B (kötések): a kötés iránya megegyezik-e azzal, amit a makró mond:
 K1 infláció feletti kamat 20 napos változása: esik = vétel mellett, nő = eladás mellett.  K2 ugyanez 5 nap.
 K3 dollárindex 20 napos változása: esik = vétel mellett.  K4 várt infláció 20 napos változása: nő = vétel mellett.  K5 kétéves hozam 20 napos: esik = vétel mellett.
 K6 = K1 és K3 egyszerre mellette / egyszerre ellene.
Szűrő csak akkor: az „ellene” csoport átlaga <= 0 az új időszakban, különbség heti t >= 2,5, 60+ kötés, a régi időszakban azonos irány t >= 1. Ha nem: az AI megkapja tájékoztatásul, azzal a mondattal, hogy mit mértünk, és hogy önmagában nem ok a kihagyásra.

EREDMÉNY (2026-12-24 14:20)
A) Aznap együtt mozognak: infl. feletti kamat −0,42 (2015–22) / −0,28 (2022–26), dollár −0,33 / −0,40, kétéves hozam −0,32 / −0,33. MÁSNAP már semmi: −0,11…+0,06. A 20 napos változás sem mondta meg a következő 20 nap aranyát (−0,19…+0,09, a várt inflációnál −0,21 / +0,02, nem tartós).
B) Szűrőnek egy sem felel meg. K1 mellette +0,090R / ellene +0,145R (t −0,8); K3 +0,150 / +0,073 (t 1,2), régi −0,004 / +0,050; K6 +0,106 / +0,089 (t 0,2). Egyik „ellene” csoport sem veszteséges az új időszakban.
Következtetés: a hír azonnal benne van az árban. Az ai2k elemző megkapja a hivatalos számokat (US Treasury, New York Fed, BLS; dollár: euró árfolyam) háttérnek (lib/macronow.ts), a méréssel együtt; önmagában nem ok kihagyásra vagy felezésre. Minden döntés mellé naplózzuk (data.macro), 40 lezárt kötésnél megnézzük.
