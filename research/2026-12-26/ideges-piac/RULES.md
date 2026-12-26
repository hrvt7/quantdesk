# Melyik szabályunk keresett ideges piacon? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „Nézzük meg.")
A szabályok változatlanok, semmit nem hangolunk. Csak a kötéseket bontjuk szét a belépés ELŐTTI nap állapota szerint.
Mérce: a bitcoin napi 14-es ATR-je az ár százalékában, az előző 365 nap eloszlásához mérve: NYUGODT alsó harmad, KÖZEPES, IDEGES felső harmad.
„MINT MOST": ideges ÉS az ár a 200 napos átlag alatt ÉS 30 nap alatt legalább 15 %-ot esett.
Szabályok: 20 napos kitörés; négyórás, órás átlagkereszt (minden kereszt); negyedórás kereszt a lassú vonallal; zászló és zászló+200; supertrend; tízérmés visszapattanás.
Költség: 0,065 % jutalék + 0,03 % spread/csúszás, vételnél évi 20 % finanszírozás; a visszapattanásnál 1 %.
Következtetés csak akkor: egy szabály ideges piacon legalább 30 kötéssel, t >= 2, és mindkét félidőben pluszos. A „mint most" sor tájékoztató, kevés kötéssel.

## Eredmény
```
mai allapot (11.30-ig tarolt adat utan elo):
 ATR % 4.73 percentilis 365 nap 0.83 200 napos 68503 30 nap % -17.5

20 napos kitores (robot) 64
  nyugodt    n  33  +1753 EUR t+2.2 nyero 42% | 2022.06 elott +2741 (15) utan +929 (18) | vetel +1842 (18) eladas +1645 (15)
  kozepes    n  24  +1290 EUR t+2.0 nyero 50% | 2022.06 elott +742 (11) utan +1753 (13) | vetel +1696 (14) eladas +721 (10)
  IDEGES     n   7   -555 EUR t-1.8 nyero 14% | 2022.06 elott +41 (2) utan -793 (5) | vetel -371 (5) eladas -1015 (2)

zaszlo 132
  nyugodt    n  55   +127 EUR t+0.6 nyero 42% | 2022.06 elott -2 (23) utan +219 (32) | vetel +249 (34) eladas -70 (21)
  kozepes    n  45   +463 EUR t+1.9 nyero 49% | 2022.06 elott +45 (19) utan +769 (26) | vetel +249 (27) eladas +785 (18)
  IDEGES     n  32    -15 EUR t-0.1 nyero 34% | 2022.06 elott +268 (13) utan -208 (19) | vetel -238 (17) eladas +238 (15)
  MINT MOST  n   6   -265 EUR t-0.4 nyero 17% | 2022.06 elott +774 (2) utan -784 (4) | vetel -1042 (3) eladas +513 (3)

zaszlo + 200 nap 88
  nyugodt    n  35    -33 EUR t-0.1 nyero 37% | 2022.06 elott -143 (12) utan +24 (23) | vetel +92 (24) eladas -306 (11)
  kozepes    n  32   +584 EUR t+2.0 nyero 53% | 2022.06 elott +248 (14) utan +845 (18) | vetel +314 (20) eladas +1034 (12)
  IDEGES     n  21   +270 EUR t+0.9 nyero 43% | 2022.06 elott +518 (9) utan +84 (12) | vetel +208 (11) eladas +339 (10)
  MINT MOST  n   3   +513 EUR t+0.5 nyero 33% | 2022.06 elott +774 (2) utan -8 (1) | vetel +nan (0) eladas +513 (3)

supertrend vetel 106
  nyugodt    n  43   +791 EUR t+1.1 nyero 30% | 2022.06 elott +2952 (14) utan -252 (29) | vetel +791 (43) eladas +nan (0)
  kozepes    n  29    +94 EUR t+0.4 nyero 38% | 2022.06 elott -440 (12) utan +471 (17) | vetel +94 (29) eladas +nan (0)
  IDEGES     n  34   +764 EUR t+1.4 nyero 35% | 2022.06 elott +1480 (16) utan +128 (18) | vetel +764 (34) eladas +nan (0)

tegnapi sav + 200 nap 469
  nyugodt    n 182    -31 EUR t-0.3 nyero 36% | 2022.06 elott +12 (67) utan -56 (115) | vetel -96 (112) eladas +73 (70)
  kozepes    n 155    -39 EUR t-0.3 nyero 34% | 2022.06 elott -175 (68) utan +68 (87) | vetel -55 (87) eladas -18 (68)
  IDEGES     n 132    -45 EUR t-0.4 nyero 36% | 2022.06 elott +2 (66) utan -92 (66) | vetel +86 (81) eladas -252 (51)
  MINT MOST  n  25   -253 EUR t-1.0 nyero 32% | 2022.06 elott -536 (12) utan +9 (13) | vetel +nan (0) eladas -253 (25)

negyoras atlagkereszt (robot) 148
  nyugodt    n  70  +3107 EUR t+1.9 nyero 26% | 2022.06 elott +6857 (25) utan +1024 (45) | vetel +5504 (35) eladas +710 (35)
  kozepes    n  46   +698 EUR t+1.3 nyero 30% | 2022.06 elott -96 (24) utan +1565 (22) | vetel +653 (25) eladas +752 (21)
  IDEGES     n  32   +154 EUR t+0.4 nyero 25% | 2022.06 elott +436 (15) utan -95 (17) | vetel +725 (14) eladas -290 (18)
  MINT MOST  n   1  +3768 EUR t+nan nyero 100% | 2022.06 elott +3768 (1) utan +nan (0) | vetel +3768 (1) eladas +nan (0)

oras atlagkereszt 653
  nyugodt    n 260   +802 EUR t+2.3 nyero 23% | 2022.06 elott +1169 (106) utan +549 (154) | vetel +1290 (122) eladas +370 (138)
  kozepes    n 199   +119 EUR t+0.7 nyero 24% | 2022.06 elott +382 (76) utan -43 (123) | vetel +369 (99) eladas -129 (100)
  IDEGES     n 194   -116 EUR t-0.5 nyero 23% | 2022.06 elott +165 (100) utan -416 (94) | vetel +86 (105) eladas -356 (89)
  MINT MOST  n  51   -541 EUR t-5.6 nyero 22% | 2022.06 elott -622 (32) utan -405 (19) | vetel -394 (30) eladas -752 (21)

negyedoras kereszt (labor) 868
  nyugodt    n 353   +303 EUR t+1.3 nyero 22% | 2022.06 elott +365 (139) utan +263 (214) | vetel +459 (190) eladas +122 (163)
  kozepes    n 244   +354 EUR t+1.5 nyero 25% | 2022.06 elott +674 (112) utan +83 (132) | vetel +702 (135) eladas -77 (109)
  IDEGES     n 271   -101 EUR t-1.0 nyero 24% | 2022.06 elott +28 (134) utan -228 (137) | vetel -167 (128) eladas -43 (143)
  MINT MOST  n  62    -26 EUR t-0.1 nyero 32% | 2022.06 elott +24 (36) utan -93 (26) | vetel -96 (28) eladas +32 (34)

tiz erme visszapattanas (robot) 334
  nyugodt    n  70     -7 EUR t-0.3 nyero 51% | 2022.06 elott -8 (44) utan -6 (26) | vetel -7 (70) eladas +nan (0)
  kozepes    n 102    +94 EUR t+4.0 nyero 76% | 2022.06 elott +105 (69) utan +72 (33) | vetel +94 (102) eladas +nan (0)
  IDEGES     n 162   +111 EUR t+6.0 nyero 72% | 2022.06 elott +84 (98) utan +151 (64) | vetel +111 (162) eladas +nan (0)
  MINT MOST  n  32   +126 EUR t+3.5 nyero 72% | 2022.06 elott +96 (22) utan +192 (10) | vetel +126 (32) eladas +nan (0)
```

## 2. kör — futtatás ELŐTT rögzítve
Feltevés a BTC-ből: a négyórás átlagkereszt ideges piacon (a saját ATR-je a 365 napos felső harmadban, a belépés előtti nap) nem keres. Próba változtatás nélkül hat érmén. Megerősítve: a nem ideges kötések átlaga legalább 5/6 érmén jobb az idegesnél, és a különbség együtt t >= 2. A visszapattanás t-je hullámonként összevonva is.
```
ETH nem ideges 1621 107 | ideges -351 27
BNB nem ideges 1876 128 | ideges -419 30
XRP nem ideges 288 110 | ideges -319 36
LTC nem ideges 189 119 | ideges 44 33
ADA nem ideges 491 110 | ideges 1125 29
SOL nem ideges 1246 92 | ideges -382 17
egyutt nem ideges 956 666 t 3.0 | ideges -35 172 t -0.1 | kulonbseg t 2.5
2022.06 elott nem ideges 1739 ideges 452
utan nem ideges 551 ideges -377
visszapattanas hullam nyugodt 30 3.19 % t 2.7
visszapattanas hullam kozepes 25 3.26 % t 2.6
visszapattanas hullam ideges 38 5.3 % t 4.2
```
