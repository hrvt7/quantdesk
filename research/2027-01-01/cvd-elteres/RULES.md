# CVD-eltérés Bitcoinon és Ethereumon: a vevők nyomnak, az ár nem megy (leírva a mérés ELŐTT, 2027-01-01 00:58)
Forrás: Ádám képe (dariusfxtrading reel: "Buyers push harder. Price barely moves": emelkedő CVD, álló ár, "hidden seller", utána esés). Előzmény: 2026-12-29/elnyelt-vevok (arany, 11,5 hónap, nem ment át).
Adat: Binance azonnali BTCUSDT és ETHUSDT, 5 perces gyertyák a piaci vételek mennyiségével (data.binance.vision), 2020-01 → 2026-12. Éjjel-nappal.
DELTA = piaci vétel − piaci eladás = 2 × takerBuy − volume. ABLAK W: 12 gyertya (1 óra) vagy 48 (4 óra). EGYENSÚLY = az ablak deltáinak összege / az ablak forgalma (−1 … +1).
ERŐS VEVŐ: az egyensúly ≥ a megelőző 30 nap ablakainak 90. (X90) vagy 97. (X97) százaléka (csak múltbeli adatból). Erős eladó tükrözve (10. / 3. százalék).
AZ ÁR NEM MEGY: F1 = az ablak alatti elmozdulás abszolút értéke ≤ a megelőző 30 nap ablak-elmozdulásai mediánjának negyede ("alig mozdul"); F2 = az ár az ablak alatt a vevők ELLEN ment (erős vevőnél ≤ 0).
JEL: erős vevő + az ár nem megy → ELADÁS a következő gyertya nyitóján; tükrözve VÉTEL. Ugyanaz az oldal egy ablaknyi ideig hallgat utána.
MÉRÉS 1 (számít-e a CVD): elmozdulás a jel irányába 1, 4 és 12 óra múlva, 1 órás ATR14-ben; ALAP: ugyanaz az árfeltétel, de az egyensúly a 30 napos 40. és 60. százaléka között (semleges). A különbség t-je naponként.
MÉRÉS 2 (kötés): stop 1,5 ATR, cél 3 ATR, lejárat 12 óra; gyertyán belül a stop az első. Díj oda-vissza: BTC 0,07 %, ETH 0,20 % (a mostani élő mérés szerint, csökkentett csúszással); díj nélkül is kiírom.
CELLÁK: 2 piac × 2 ablak × 2 erősség × 2 árfeltétel × 2 oldal = 32. ÁTMENT: > +0,05R díjjal, ≥ 100 kötés, mindkét félidő +, napi t ≥ 3,5, és a MÉRÉS 1 különbsége 4 órára t ≥ 3.

# EREDMÉNY (2027-01-01)
0/32 cella ment át (res.txt). Adat: 2020-01-01 → 2026-12-30, piaconként 735 666 gyertya.
MÉRÉS 1: a jel utáni 4 órás elmozdulás és a semleges CVD melletti alap különbsége −0,09 … +0,07 ATR, t −1,8 … +1,4: a CVD-eltérés nem ad pluszt.
MÉRÉS 2: díjjal 31 cella negatív (BTC −0,03 … −0,18R, ETH −0,17 … −0,28R); díj nélkül −0,08 … +0,14R. Egyetlen pluszos: BTC, 4 órás ablak, X97, F2, vétel: +0,047R, 410 kötés, t 0,8.
A reel iránya (erős vevő, álló ár → eladás) díj nélkül is nulla vagy negatív mind a 16 cellában (−0,083 … +0,016R).
Laborba nem kerül.
