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

## 2. kör — Ádám feltevése, futtatás ELŐTT rögzítve
„Eddig egyszer sem érte el, ha most igen, akkor jó eséllyel valódi." Csak vételi keresztek; mennyi ideje volt a gyors a lassú alatt: < 10 nap, 10–30 nap, >= 30 nap. Igaz, ha a >= 30 napos csoport jobb a rövidebbeknél, különbség t >= 2, mindkét félidőben. Külön: ezek közül az ideges piaciak.
```
minden vetel                       n 518 +1576 EUR t+3.4 nyero 26% median -1019 | felek +2694 (206) / +838 (312) | BTC +2800 (78)
< 10 nap alatta                    n 223 +2368 EUR t+2.5 nyero 23% median -714 | felek +4552 (86) / +996 (137) | BTC +5129 (32)
10-30 nap                          n 160 +1166 EUR t+2.4 nyero 30% median -1027 | felek +1309 (59) / +1083 (101) | BTC +2088 (27)
>= 30 nap (mint most)              n 135  +755 EUR t+1.3 nyero 25% median -1029 | felek +1413 (61) / +213 (74) | BTC -113 (19)
  ebbol ideges                     n  12  -383 EUR t-0.9 nyero 17% median -1022 | felek +1165 (3) / -899 (9) | BTC +47 (5)
  ebbol nem ideges                 n 112 +1001 EUR t+1.4 nyero 26% median -1032 | felek +1877 (47) / +367 (65) | BTC -152 (12)
kulonbseg t -1.3
BTC esetek [('2018-04-15', 36, 493, ''), ('2018-07-09', 57, -1044, ''), ('2018-12-22', 58, -626, ''), ('2019-10-27', 38, -562, ''), ('2019-12-23', 38, -294, ''), ('2020-04-05', 39, 3768, 'ideges'), ('2021-06-16', 34, -1025, 'ideges'), ('2021-07-25', 36, 6636, ''), ('2022-02-06', 81, -1139, ''), ('2022-06-08', 59, -494, ''), ('2022-07-16', 36, -232, ''), ('2022-12-09', 30, -1211, ''), ('2023-09-16', 58, -465, ''), ('2024-05-16', 32, -300, 'ideges'), ('2024-07-16', 33, -1184, 'ideges'), ('2025-03-26', 50, -1055, ''), ('2026-01-04', 84, -1347, ''), ('2026-03-05', 42, -1022, 'ideges'), ('2026-07-06', 49, -1035, '')]
utolso keresztek [('2026-08-06', 1), ('2026-08-12', -1), ('2026-08-19', 1), ('2026-10-16', -1)] ar 48937.11
napi 20: 47035 200: 68439 60 napos mely 40832.87
```

Bekerült a laborba 2026-12-26 (Ádám: „nézzük meg a szűrőt a laborba"): ma_cross_4h_calm a szűretlen ma_cross_4h mellett. A robotban nincs. Átnézés 20 olyan kereszt után, amelyet a szűrő kihagyott.
