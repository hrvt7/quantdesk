# Mi szűri ki a hamis négyórás átlagkeresztet? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám kérdése)
Alap: ma_cross_4h változatlanul (20/200, stop 3 ATR, kilépés a következő keresztnél), BTC + ETH BNB XRP LTC ADA SOL, 2018 – 2026-11, költség 0,115 % (BTC 0,095 %) + vételnél évi 20 %.
Nyolc szűrő, mind a kereszt gyertyájának zárásakor ismert, előre rögzített határral:
F1 nem ideges piac (napi ATR% a 365 napos felső harmad alatt, előző nap) — a többi hat érmén már megerősítve ma
F2 a lassú vonal már a kereszt irányába megy (20 gyertyán)
F3 a kereszt gyertya forgalma >= 1,5 × az előző 20 átlaga
F4 az ár a lassú vonaltól legalább 1 ATR-re a jó oldalon zár
F5 az ár legfeljebb 3 ATR-re van a lassú vonaltól (nem szaladt el)
F6 a 200 napos átlag jó oldalán van az ár
F7 az előző kereszt legalább 60 gyertyája (10 napja) volt (nem oldalazás)
F8 az agresszív vevők/eladók aránya az utolsó 20 gyertyán a kereszt irányába mutat (taker forgalom)
Szűrő akkor jó: az átengedett kötések átlaga jobb a kidobottakénál legalább 5/7 érmén, mindkét félidőben, és a különbség t >= 2,5 (nyolc próba miatt szigorúbb), és legalább a kötések 40 %-a megmarad.

## Eredmény
```
alap 1050 883 nyero 27 %
F1 nem ideges piac              atengedi +1133 (782, 79%, nyero 27%) | kidobja -5 (204, nyero 23%) | kulonbseg t+3.0 | erme 6/7 | felidok [1594, 973] | BTC +2152/+154
F2 lassu vonal is arra megy     atengedi +1148 (378, 36%, nyero 24%) | kidobja +734 (672, nyero 28%) | kulonbseg t+0.8 | erme 4/7 | felidok [1489, -218] | BTC +1076/+1911
F3 nagy forgalom                atengedi +823 (221, 21%, nyero 28%) | kidobja +899 (829, nyero 27%) | kulonbseg t-0.2 | erme 4/7 | felidok [-324, 144] | BTC +2001/+1525
F4 legalabb 1 ATR-rel tul       atengedi +983 (704, 67%, nyero 27%) | kidobja +679 (346, nyero 26%) | kulonbseg t+0.6 | erme 6/7 | felidok [392, 242] | BTC +2072/+639
F5 nem szaladt el (<3 ATR)      atengedi +936 (914, 87%, nyero 27%) | kidobja +527 (136, nyero 26%) | kulonbseg t+0.9 | erme 5/7 | felidok [1423, -274] | BTC +1661/+1289
F6 200 napos atlag jo oldala    atengedi +1250 (487, 48%, nyero 26%) | kidobja +562 (520, nyero 28%) | kulonbseg t+1.4 | erme 5/7 | felidok [2570, -414] | BTC +2250/+1165
F7 10 napja nem volt kereszt    atengedi +650 (574, 55%, nyero 30%) | kidobja +1188 (469, nyero 24%) | kulonbseg t-1.1 | erme 2/7 | felidok [-1462, 22] | BTC +918/+2530
F8 agressziv vevok aranya       atengedi +481 (746, 71%, nyero 27%) | kidobja +1869 (304, nyero 27%) | kulonbseg t-1.9 | erme 1/7 | felidok [-2142, -926] | BTC +675/+3629
most 48960.12 20: 48459 200: 51050 200 20 gyertyaja 52220 taker 0.028
```
Csak az F1 (nem ideges piac) ment át. Nem független próba: a mintát ugyanezen az adaton találtuk ma, a hat érmén ellenőrizve. Beépítés Ádám döntésére vár.
