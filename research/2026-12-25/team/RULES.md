# A szabályok csapatként — rögzítve 2026-12-25 10:05, a futtatás ELŐTT (Ádám: „mind a hármat csináljuk meg”)
Kötések: az FTMO-robot öt aranyszabálya (zászló 1ó, Teknős 1ó, korai sáv, napi sáv, NY-nyitás 15p), javított óra, minden díj, belépő a következő gyertya nyitóján, 8–22 óra Bécs. 2022-09-14 → 2026-12-22. TANULÓ: 2024-10-31-ig, ELLENŐRZŐ: utána. RÉGI (csak zászló, Teknős): 2015–2022.
0) Visszapörgetés (Ádám kérdése, nem próba): robot 80 000 €-n, 600 € kockázat, egyszerre egy arany-kötés, napi fék (−3 kockázat vagy 3 bukó egymás után), indul 2026-01-01, vége 2026-06-30; mellé 2025 és minden más félév.
1) Piacváltó: trend = goldpause 100 napos szabálya (tegnapi adat). a) csak a trend irányába; b) kimarad, ha nincs trend; c) kimarad, ha a 20 napos mozgás hatékonysága (|elmozdulás| / napi mozgások összege) az előző 250 nap közepe alatt van. Szűrő csak akkor: a kihagyott csoport átlaga <= 0 az új időszakban, a különbség heti t >= 2,5, a RÉGIBEN azonos irány.
2) Kockázat elosztása: W0 egyforma 0,75%; W1 a TANULÓ rész átlag/szórás² arányában (0,25–1,25% közé szorítva, ugyanaz az átlagos kockázat); W2 Teknős nélkül; W3 = W0 + kiváró aranyszabály 0,375% + BTC 20 napos 0,25%. Vizsga: órás egyenleg a legrosszabb ponttal, 10% majd 5% cél, 10% teljes, 3% és 5% napi határ (bécsi éjfél), minden héten indul egy. Mérce: átmenési arány az ELLENŐRZŐ részben indulóknál, és az egész időszakban. W1 csak akkor jobb, ha az ELLENŐRZŐ részben legalább 5 ponttal több megy át mindkét napi határnál.
3) Idősáv (bécsi belépési óra): 8–11, 11–14, 14–17, 17–22. A TANULÓ részben veszteséges sávot kihagyjuk; segít, ha az ELLENŐRZŐ részben is <= 0 és a RÉGIBEN is.
4) Stop a szokásos visszaesés mögött (Ádám ötlete): szabályonként a TANULÓ rész nyerő kötéseinek legrosszabb pontja; a stop a 90. százalékukhoz kerül (a mostani stop arányában), a cél ára marad, a méret úgy nő, hogy a kockázat 1000 € maradjon. Segít, ha az ELLENŐRZŐ részben a különbség > 0, páros t >= 2.

## EREDMÉNY (2026-12-25); teljes kimenet: result.txt
0) 2026-01-01 → 06-30: 119 kötés, 45% nyerő, +15 250 € (600 €/kötés), legmélyebb pont −604 €, legnagyobb visszaesés 4807 €. Nyolc félévből 6 pluszos; 2023 első fele −2738 €, 2024 első fele −1021 €, menet közben −9095 € (a vizsga március 1-jén elbukott volna). A szabályokat részben ezen az adaton választottuk.
1) Piacváltó: a) trend irányába +173 € (1198) / ellene +24 € (845), heti t 2,2; RÉGI +121 / −40 (t 1,6). Nem felel meg (a kihagyott csoport nem veszteséges, t < 2,5), de „jelölt”; a Teknősnél a legnagyobb a különbség: +180 / −92. b), c) nem.
2) Kockázat: W1, W2, W3 egyik sem jobb az egyformánál (0,75%: 82% átmenés napi 3%-nál; W1 72%, W2 74%, W3 68%). A szabályok heti eredménye alig függ össze (−0,09…+0,12). A méret számít: 0,5% → 98%, közép 349 nap; 0,75% → 82%, 168 nap; 1% → 42%.
3) Idősáv: nincs olyan sáv, amelyik mindhárom részben veszteséges. A 14–17 óra a leggyengébb (−11 / +130 / −12 €), nem a legjobb.
4) Stop a nyerők visszaesése mögött: összesen −3 € (989 kötés, t −0,1). Csak a korai sávnál segít: +280 → +355 € (t 4,0).
Az élő szabályok nem változtak.

## Beépítve (2026-12-25, Ádám igenjével)
Labor: turtle55_trend, az eredeti Teknős mellett, tizedkockázat; áttekintés 40 lezárt kötésnél, az eredetivel összevetve. FTMO-robot 1.20: InpTurtleTrend. A robot trendjelzése 9582 / 9582 időpontban egyezik a teszttel. A nyilvános számla nem változott.
