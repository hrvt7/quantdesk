# Bitcoin-stratégia keresése — SZABÁLYOK, rögzítve 2026-12-25 08:55, a futtatás ELŐTT
Ádám: „Dolgozzunk ki egy biztató stratégiát bitcoinra is.” Előzmény: 78 cella × 2 ablak, 0 ment át (2026-12-24/btc-stream); a rövid távú szabályokat a díj viszi el. Ezért most csak lassú szabályok, szokásos paraméterekkel, hangolás nélkül.

Adat: Binance nyilvános archívum, BTCUSDT 1 óra, 2017-08-17 → 2026-12-24, 4 órás és napi (UTC) gyertyává összevonva.
 LÁTATLAN: 2017-08 → 2019-12 (egyik eddigi BTC-tesztünk sem használta). LÁTOTT: 2020-01 → 2026-12.
 Szélesség: ETH, BNB, LTC, XRP, SOL, ADA ugyanazzal a szabállyal (a kezdetüktől 2026-11-ig).
Belépés: a jel utáni gyertya nyitóján, bármely órában. Szabályonként egy kötés. Gyertyán belül a stop előbb; rés a stopon át: nyitó.
Díj: oda-vissza max(12,05 $; az ár 0,08%-a), csúszás 0,01% teljesítésenként (célnál egy, máskor kettő), vételnél évi 20% tartási díj, naptári naponként. (Ez az IC Markets és az FTMO közül a drágábbhoz igazodik; az FTMO bitcoin-kamatát nem ismerem.)
Stoptávolság > 0,3%. A = ATR(14), sima. „200 nap”: a tegnapi napi záró a 200 napos átlag fölött / alatt.

Cellák (6):
 1. Zászló 4ó: a labor szabálya (lökés 8 gyertya alatt >= 3A, 4–12 gyertyás pihenő, magassága <= a lökés fele, kitörés záróval; stop a zászló túloldala, cél a lökés hossza, 40 gyertya), mindkét irány.
 2. Zászló 4ó, csak a 200 nap irányába.
 3. Supertrend(10;3) 4ó, csak vétel, 200 nap fölött; kilépés irányváltáskor, záróáron.
 4. 20 napos csúcs kitörése 4ó gyertyán (120 gyertya), csak vétel, 200 nap fölött; stop 3A, kilépés, ha a záró a 10 napos (60 gyertyás) mélypont alá kerül.
 5. Mint a 4., és tükrözve eladás is a 200 nap alatt.
 6. Tegnapi sáv kitörése 4ó záróval (naponta az első), a 200 nap irányába; stop 2A, cél 2R, 96 gyertya.
Elfogadás: BTC teljes időszak > +0,05R, >= 100 kötés, mindkét fele +, LÁTATLAN rész +, t >= 2,6 (6 próba); a hat másik coin együtt > +0,05R és legalább 4 külön is +. 2 <= t < 2,6 vagy pontosan egy feltétel hiányzik: „jelölt”, legfeljebb laborba.
A pluszosakat összevetem véletlen belépővel (ugyanaz az oldal, tartási idő és stop, 200 ismétlés), mert egy emelkedő piacon a vétel magától is hoz; és megnézem évenként, külön az eső 2018, 2022, 2026-ot.
Nyilvános számlára, 500 €-ra, Alpacára, FTMO-ra nem kerül automatikusan.

## EREDMÉNY (2026-12-25) — egy „jelölt”: 5. cella (20 napos kitörés oda-vissza, 200 nap irányába)
BTC +1,218R, t 2,65, 69 kötés; felek +1,527 / +0,919; LÁTATLAN +1,658 (12), LÁTOTT +1,126 (57); vétel +1,488 (37), eladás +0,907 (32); hat coin együtt +0,757 (446, t 2,95), ötből-hatból 5 pluszos (LTC −0,03). Véletlen közép +0,276, 95% +0,919, 2%-ban jobb.
Egy feltétel hiányzik: 69 kötés a 100 helyett → „jelölt”, legfeljebb laborba. A többi öt cella nem ment át (result.txt).
Utólagos próbák (rob.txt): 18 szomszédos beállítás, 4 másik átlag, 3 másik kilépés, 3 eltolt gyertyahatár, 2–3× díj: mind pluszos. Második, külön írt program: 69 kötés, +1,218R.
Gyenge pontok: a haszon kevés nagy kötésből jön (legjobb 5 nélkül +0,33R, legjobb 10 nélkül −0,09R); 10 vesztes egymás után; legnagyobb visszaesés 9,5R; 924 nap új csúcs nélkül; évente kb. 8 kötés. Az utolsó kötés (eladás, 2026-11-13) az adat végén még nyitva volt, +6,4R-rel számolva; nélküle az átlag +1,14R.

## A laborban (2026-12-25, Ádám: „Igen”)
lib/btcbreak.ts, csak labor, tizedannyi kockázat, a következő új jeltől (a november 13-i eladásba utólag nem szállunk be). Az élő kód = teszt: 69-ből 69 kötés egyezik (belépő, irány, kilépés). Áttekintés 20 lezárt kötésnél, és évente; a szabályon addig nem változtatunk.

## FTMO-robot (2026-12-25, Ádám: „Bitcoinra is tudjon kötni”)
mt5/HRVT_Btc.mqh az FTMO próbaszámlán, 0,25% kockázat. A robot kódja óránkénti gyertyákon ugyanazt a 69 belépőt adja, mint a teszt; két kötésnél a tartás 2–3 gyertyával több, mert a teszt a tőzsde kiesett gyertyáit nem számolja; az utolsó az adat végén nyitott. A megbízáskezelés nincs kipróbálva.
