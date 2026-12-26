# BTC 15p: a 20-as és 200-as mozgóátlag kereszteződése, és Valentini mindhárom lépése — futtatás ELŐTT rögzítve, 2026-12-25
Ádám kérdése a képe alapján: „keresztezték egymást, és kilőtt". A két vonal egyszerű átlag, 20 és 200 (a kereszteződések ára egyezik a Binance adattal).
Adat: Binance spot BTCUSDT 15p 2018-01 – ma, a vevői (taker) forgalommal. Költség oda-vissza 0,08 %. Csak lezárt gyertya, belépő a következő nyitón.
K1: felfelé keresztez = vétel, lefelé = eladás, tartás az ellentétes keresztig, stop 3 ATR(14). K2: ugyanaz a belépő, stop 2 ATR, cél 4 ATR, legfeljebb 24 óra. K3: K1, de csak ha a 200-as átlag is az irányba megy (az utolsó 20 gyertyán).
Kiegészítés: az átlagos elmozdulás 24 órával a kereszt után, költség nélkül, ugyanannyi véletlen időponthoz mérve; és mennyit ment már az ár a kereszt előtt (az előző 48 gyertya szélső pontjától).
Valentini (V1 visszatérés, TR trend: a valentini/RULES.md szerint, UTC nap), plusz a 3. lépés: a jelgyertya vevő-eladó különbözete az irányba, a forgalomhoz mérve, az utolsó 1000 gyertya felső 20 %-ában (jel: D).
Átment: > +0,05R, >= 100 kötés, mindkét fél pluszos, t >= 2,5.

## 2. kör — a K3 átvitele, futtatás ELŐTT rögzítve (a BTC eredmény után: +289 €/kötés, t 2,4, a küszöb 2,5 alatt)
Változtatás nélkül hat érmén (ETH, BNB, XRP, LTC, ADA, SOL), költség 0,1 %. Megerősítve: legalább 5/6 pluszos, az együttes átlag > +0,05R és naponként összevont t >= 2,5. BTC-n külön: mi marad a legjobb 10 kötés nélkül, és mennyi a K1/K3 0,15 % költséggel.

## Eredmény
```
2018-01-01 00:00:00+00:00 2026-12-25 16:15:00+00:00 314416 lyuk 30
K1   n 2768   +95 EUR t+1.5 nyero 22% nyer/veszt 4.0 | felek +168/+24 | vetel +175 eladas +15 | tartas 11h | koltseg nelkul +95 | ev 18:+211 19:+216 20:+157 21:+238 22:-60 23:-71 24:+225 25:-77 26:+71
K1 ktg0 n 2768  +191 EUR t+3.1 nyero 24% nyer/veszt 4.2 | felek +235/+150 | vetel +276 eladas +107 | tartas 11h | koltseg nelkul +191 | ev 18:+273 19:+293 20:+235 21:+287 22:+28 23:+104 24:+320 25:+41 26:+191
K2   n 2768  -120 EUR t-4.5 nyero 35% nyer/veszt 1.5 | felek -69/-169 | vetel -132 eladas -108 | tartas 4h | koltseg nelkul -120 | ev 18:-39 19:-122 20:-82 21:+60 22:-174 23:-312 24:+52 25:-285 26:-130
K2 ktg0 n 2768   +25 EUR t+0.9 nyero 36% nyer/veszt 1.9 | felek +31/+19 | vetel +19 eladas +31 | tartas 4h | koltseg nelkul +25 | ev 18:+54 19:-6 20:+35 21:+133 22:-43 23:-50 24:+195 25:-108 26:+51
K3   n  945  +289 EUR t+2.4 nyero 24% nyer/veszt 4.6 | felek +405/+176 | vetel +454 eladas +110 | tartas 10h | koltseg nelkul +289 | ev 18:+542 19:+892 20:+94 21:+533 22:-369 23:-206 24:+734 25:+167 26:+353
K3 ktg0 n  945  +387 EUR t+3.2 nyero 26% nyer/veszt 4.8 | felek +474/+301 | vetel +551 eladas +207 | tartas 10h | koltseg nelkul +387 | ev 18:+606 19:+973 20:+178 21:+585 22:-282 23:-14 24:+823 25:+277 26:+469
24h utan atlag % 0.002 jo irany 48 % | veletlen 0.002 95% [-0.12   0.122]
kereszt elott mar megtett ut %: median 1.87 | kereszt/ev 308
24 oran belul visszakeresztez % 57
utolso keresztek
12-17 04:30 fel ar 45090 elozo szelso 42507 24h mulva 44667
12-18 07:45 le ar 44851 elozo szelso 46281 24h mulva 47064
12-18 08:30 fel ar 44815 elozo szelso 44343 24h mulva 47091
12-18 11:00 le ar 44285 elozo szelso 45947 24h mulva 46996
12-18 18:45 fel ar 45664 elozo szelso 43818 24h mulva 46841
12-20 16:45 le ar 46383 elozo szelso 47442 24h mulva 45185
12-20 21:15 fel ar 46842 elozo szelso 45900 24h mulva 44603
12-20 23:00 le ar 46433 elozo szelso 47442 24h mulva 44983
12-22 21:45 fel ar 47055 elozo szelso 44953 24h mulva 47200
most 2026-12-25 16:15:00+00:00 49434.52 SMA20 49756 SMA200 48496 ATR 269
V1   n  456  -260 EUR t-4.4 nyero 32% nyer/veszt 1.3 | felek -144/-379 | vetel -277 eladas -246 | tartas 0h | koltseg nelkul -260 | ev 18:-381 19:-224 20:-69 21:-32 22:-139 23:-415 24:-478 25:-345 26:-208
V1D  n  249  -180 EUR t-2.1 nyero 36% nyer/veszt 1.3 | felek -95/-250 | vetel -233 eladas -136 | tartas 0h | koltseg nelkul -180 | ev 18:-335 19:-149 20:-282 21:+142 22:-23 23:-135 24:-259 25:-364 26:-154
TR   n  423   -75 EUR t-1.3 nyero 45% nyer/veszt 1.0 | felek -68/-82 | vetel -177 eladas +26 | tartas 0h | koltseg nelkul -75 | ev 18:-151 19:+63 20:-54 21:-131 22:-121 23:-301 24:+150 25:-372 26:+164
TRD  n   33   -59 EUR t-0.3 nyero 45% nyer/veszt 1.0 | felek +192/-637 | vetel -260 eladas +72 | tartas 0h | koltseg nelkul -59 | ev 18:+582 19:+272 20:-914 21:-281 22:+569 23:-238 24:-597 26:-826

BTC ktg0.08% n938 +275 t+2.3 | felek +413/+141 | vetel +465 eladas +69 | top10 nelkul -21 | utolso 2 ev +186 | legnagyobb 39
BTC ktg0.15% n938 +189 t+1.6 | felek +352/+32 | vetel +379 eladas -17 | top10 nelkul -107 | utolso 2 ev +86 | legnagyobb 39
ETH ktg0.10% n977 +234 t+2.1 | felek +420/+71 | vetel +199 eladas +273 | top10 nelkul -8 | utolso 2 ev +159 | legnagyobb 54
ETH ktg0.00% n977 +327 t+2.9 | felek +486/+186 | vetel +293 eladas +363 | top10 nelkul +84 | utolso 2 ev +262 | legnagyobb 54
BNB ktg0.10% n1003 +180 t+1.9 | felek +314/+48 | vetel +351 eladas -3 | top10 nelkul -28 | utolso 2 ev -46 | legnagyobb 39
BNB ktg0.00% n1003 +270 t+2.9 | felek +376/+167 | vetel +441 eladas +87 | top10 nelkul +62 | utolso 2 ev +86 | legnagyobb 39
XRP ktg0.10% n965 +180 t+1.3 | felek +138/+222 | vetel +375 eladas -5 | top10 nelkul -109 | utolso 2 ev +624 | legnagyobb 102
XRP ktg0.00% n965 +260 t+1.9 | felek +209/+311 | vetel +453 eladas +77 | top10 nelkul -30 | utolso 2 ev +709 | legnagyobb 102
LTC ktg0.10% n988 +4 t+0.1 | felek +144/-133 | vetel -53 eladas +62 | top10 nelkul -149 | utolso 2 ev -218 | legnagyobb 25
LTC ktg0.00% n988 +73 t+1.0 | felek +201/-53 | vetel +16 eladas +131 | top10 nelkul -80 | utolso 2 ev -139 | legnagyobb 25
ADA ktg0.10% n969 +40 t+0.5 | felek +75/+5 | vetel -16 eladas +93 | top10 nelkul -133 | utolso 2 ev -61 | legnagyobb 26
ADA ktg0.00% n969 +102 t+1.3 | felek +130/+74 | vetel +46 eladas +156 | top10 nelkul -71 | utolso 2 ev +1 | legnagyobb 26
SOL ktg0.10% n661 +73 t+0.8 | felek +47/+101 | vetel +5 eladas +142 | top10 nelkul -138 | utolso 2 ev +103 | legnagyobb 16
SOL ktg0.00% n661 +129 t+1.3 | felek +93/+169 | vetel +62 eladas +198 | top10 nelkul -82 | utolso 2 ev +177 | legnagyobb 16
hat erme egyutt 5563 121 t naponta 3.4 napi atlag 230
BTC leghosszabb vesztes sor 20 legnagyobb visszaeses EUR 85005
```
```
KLASZTER t (kotesenkent sulyozva) 2.42
{2018: 439.0, 2019: 133.0, 2020: 241.0, 2021: 135.0, 2022: -32.0, 2023: 17.0, 2024: 114.0, 2025: 158.0, 2026: 0.0}
```
Összegzés: K1, K2 és a Valentini-sorok nem mentek át. K3 BTC-n épp a küszöb alatt (t 2,4); a hat érmén a rögzített napi mércével megerősítve, de BTC-n a legjobb 10 kötés nélkül mínuszos, 20 vesztes egymás után, 85 000 € visszaesés 1000 € kockázatnál. Nem kerül be sehova Ádám döntéséig; legfeljebb labor.

## 3. kör — négyórás gyertya (Ádám H4 képe)
BTC-n előzetes szabály nélkül megnézve: minden kereszt, 3 ATR stop, a következő keresztig: 158 kötés, +1770 €, t 2,3, a legjobb 5 nélkül +471; a lassú vonallal szűrve 57 kötés, +1253, t 1,7.
Futtatás ELŐTT rögzítve: ugyanez (minden kereszt) változtatás nélkül hat érmén, 0,1 % költséggel. Megerősítve: legalább 5/6 pluszos, együttes átlag > +0,05R, naponként összevont, kötésenként súlyozott t >= 2,5.

```
ETH 140 1361 t 2.6 felek 1934 906
BNB 170 1413 t 1.5 felek 2903 468
XRP 158 156 t 0.5 felek 31 267
LTC 160 221 t 1.2 felek 715 -125
ADA 148 660 t 1.8 felek 923 448
SOL 116 1317 t 1.7 felek 1881 546
egyutt 892 831 t 3.34 top20 nelkul 85 felek 1402 459 nyero 27
```
Megerősítve a rögzített mércével (6/6, +831 €, t 3,3), de a második fele gyengébb (+459 €), és a legjobb 20 kötés nélkül +85 €. Finanszírozás nincs benne. Ádám döntésére vár.

A 15 perces K3 bekerült a laborba (lib/macross.ts, ma_cross), 2026-12-25, Ádám: „Betehetjük, jó."

## 4. kör — órás (Ádám H1 képe), utólagos megnézés, nem előre rögzített mérce
```
BTC minden 694 398 t 2.5 | lassuval 232 730 t 2.3
ETH minden 691 281 t 2.3 | lassuval 243 43 t 0.3
BNB minden 631 363 t 1.7 | lassuval 200 285 t 1.5
XRP minden 655 439 t 2.0 | lassuval 217 249 t 1.3
LTC minden 775 45 t 0.5 | lassuval 278 161 t 1.1
ADA minden 682 271 t 2.0 | lassuval 239 603 t 1.9
SOL minden 480 321 t 2.1 | lassuval 167 215 t 1.0
hat erme minden 3914 277 t 3.46
hat erme lassuval 1344 258 t 2.68
15m 49391.76 20: 49710 200: 48510 200 20 gyertyaja: 48254
1h 49391.76 20: 49636 200: 46678 200 20 gyertyaja: 46131
4h 49391.76 20: 48012 200: 51225 200 20 gyertyaja: 52479
```

## 5. kör — finanszírozással (vétel 20 %/év, eladás 0)
```
BTC 15min lassuval n 938 atlag 243 t 2.1 2022.06 ota 96 nyero 23 vesztes sor 20 visszaeses 89844 evente 106 tartas nap 0.4
6 erme 15min lassuval n 5563 atlag 104 t 2.1 2022.06 ota 38 nyero 22 vesztes sor 43 visszaeses 149431 evente 625 tartas nap 0.4
BTC 1h minden n 694 atlag 339 t 2.2 2022.06 ota 117 nyero 24 vesztes sor 17 visszaeses 36668 evente 79 tartas nap 2.0
6 erme 1h minden n 3914 atlag 241 t 3.1 2022.06 ota 116 nyero 25 vesztes sor 56 visszaeses 139662 evente 441 tartas nap 1.8
BTC 4h minden n 158 atlag 1614 t 2.2 2022.06 ota 943 nyero 28 vesztes sor 10 visszaeses 8207 evente 18 tartas nap 8.3
6 erme 4h minden n 892 atlag 756 t 3.1 2022.06 ota 380 nyero 27 vesztes sor 22 visszaeses 44716 evente 103 tartas nap 7.2
```
A négyórás (ma_cross_4h) bekerült a laborba 2026-12-25, Ádám kérésére.

## 6. kör — az FTMO valódi díjával (2026-12-26, Ádám kérdése)
Jutalék 0,0325 % oldalanként (a számláján mért 30,20 €/lot ezzel egyezik). A finanszírozás mértéke feltevés, élőben még nem láttuk.
```
20 napos kitores (robot)
  eredeti teszt                                         +1218 EUR  n69 t2.6
  jutalek 0,065 + spread/csuszas 0,03, finansz. 20/0    +1222 EUR  n69 t2.7
  jutalek + spread 0,03, finansz. 30 % mindket irany    +1014 EUR  n69 t2.3
  jutalek + spread 0,10, finansz. 30 % mindket irany     +998 EUR  n69 t2.3
negyoras atlagkereszt (robot + labor)
  eredeti teszt                                         +1613 EUR  n158 t2.1
  jutalek 0,065 + spread/csuszas 0,03, finansz. 20/0    +1610 EUR  n158 t2.1
  jutalek + spread 0,03, finansz. 30 % mindket irany    +1380 EUR  n158 t1.9
  jutalek + spread 0,10, finansz. 30 % mindket irany    +1363 EUR  n158 t1.9
negyedoras, lassu vonallal (labor)
  eredeti teszt                                          +243 EUR  n938 t2.1
  jutalek 0,065 + spread/csuszas 0,03, finansz. 20/0     +225 EUR  n938 t1.9
  jutalek + spread 0,03, finansz. 30 % mindket irany     +169 EUR  n938 t1.5
  jutalek + spread 0,10, finansz. 30 % mindket irany      +84 EUR  n938 t0.7
BTC most 49037.21000000
```
