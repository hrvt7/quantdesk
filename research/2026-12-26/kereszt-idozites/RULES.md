# Átlagkereszt: belépés a kereszt ELŐTT vagy késői fordulással — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám ötlete, „Persze.")
Bitcoin 2018-01–2026-11, 15 perc és 4 óra; ellenőrzésnek hat érme. 20-as és 200-as egyszerű átlag. Belépés a jel utáni nyitón, stop 3 ATR14 (a jel gyertyáján), nincs cél.
Kilépés: az ellentétes kereszt utáni nyitó, vagy a stop. Egyszerre egy kötés változatonként. Költség 0,095 % oda-vissza, vételnél évi 20 % finanszírozás.
„A lassú vele megy": L20 = a lassú a 20 gyertyával korábbihoz képest az irányba mozdult (a labor szabálya); VEG = a lassú utolsó gyertyája is az irányba lép (amit Ádám a képen néz).
- A minden kereszt; B kereszt + L20 (a labor 15 perces szabálya); C kereszt + VEG.
- D KÉSŐI L20: B, de ha a keresztnél még nem áll L20, az első gyertyán, ahol igen, a kereszt utáni 3 gyertyán belül; csak ha a záró legfeljebb 1 ATR-rel ment el a kereszt zárójától az irányba. D10: 10 gyertyán belül. E, E10: ugyanez VEG-gel.
- F KORAI: a két vonal még nem keresztezte egymást, a rés az utolsó 3 gyertya átlagos fogyásával legfeljebb 3 gyertya alatt elfogyna, és a rés legfeljebb 1 ATR; keresztenként az első ilyen gyertya. Ha 10 gyertyán belül nincs kereszt: kilépés a következő nyitón.
- G = F, csak ha a belépéskor L20 áll. H = F, de a kereszt gyertyáján megnézi az L20-at, és ha nem áll, kilép (Ádám: „megnézné, hogy a kereszteződéskor hogyan állt").
Külön: a késői belépők önmagukban (D–B többlet), és a korai belépők közül hány után nem jött kereszt, azok átlaga; ugyanazon kereszteknél a korai és a pontos belépő ára közti különbség.
Elfogadás: jobb átlag ÉS jobb összeg, mint a mostani szabály (15p: B, 4ó: A), >= 100 kötés (4ó: 60), mindkét fél pluszos, t >= 3 (16 cella), és a hat érmén is jobb.

## Eredmény: egyik változat sem felel meg
```
adat 2018-01-01 00:00:00+00:00 2026-11-30 23:45:00+00:00

===== 15min
A minden kereszt           n 2747    +45 EUR t+0.7 ossz   +123e nyero 22% | felek +139/-46 | 2022.06 ota -35 | vetel +105 eladas -16 | top10 nelkul -75 | sor 37 visszaeses 128e
B kereszt+L20 (labor 15p)  n  939   +224 EUR t+1.9 ossz   +210e nyero 23% | felek +378/+74 | 2022.06 ota +73 | vetel +386 eladas +48 | top10 nelkul -67 | sor 20 visszaeses 94e
C kereszt+VEG              n 1378   +200 EUR t+2.1 ossz   +276e nyero 23% | felek +344/+59 | 2022.06 ota +56 | vetel +323 eladas +75 | top10 nelkul -15 | sor 20 visszaeses 88e
D kesoi L20, 3             n 1050   +302 EUR t+2.6 ossz   +317e nyero 24% | felek +454/+154 | 2022.06 ota +151 | vetel +497 eladas +97 | top10 nelkul +27 | sor 23 visszaeses 69e
      ebbol a kesoiek: n111 +967 EUR t+2.1, eladas +466
D10 kesoi L20, 10          n 1255   +216 EUR t+2.2 ossz   +271e nyero 23% | felek +362/+73 | 2022.06 ota +68 | vetel +343 eladas +84 | top10 nelkul -14 | sor 26 visszaeses 101e
      ebbol a kesoiek: n316 +194 EUR t+1.1, eladas +184
E kesoi VEG, 3             n 1528   +173 EUR t+2.0 ossz   +264e nyero 24% | felek +317/+32 | 2022.06 ota +29 | vetel +279 eladas +66 | top10 nelkul -22 | sor 20 visszaeses 93e
      ebbol a kesoiek: n150 -77 EUR t-0.5, eladas -7
E10 kesoi VEG, 10          n 1657   +154 EUR t+1.9 ossz   +256e nyero 23% | felek +292/+19 | 2022.06 ota +15 | vetel +258 eladas +50 | top10 nelkul -25 | sor 22 visszaeses 99e
      ebbol a kesoiek: n279 -72 EUR t-0.6, eladas -71
F korai                    n 1763     -5 EUR t-0.1 ossz     -8e nyero 22% | felek +39/-46 | 2022.06 ota -21 | vetel +121 eladas -121 | top10 nelkul -152 | sor 19 visszaeses 175e
      kereszt nelkul maradt: n139 (8%) -774 EUR | kereszt lett: n1624 +61 EUR
G korai+L20                n  770   +220 EUR t+1.6 ossz   +169e nyero 22% | felek +259/+184 | 2022.06 ota +178 | vetel +454 eladas -34 | top10 nelkul -132 | sor 24 visszaeses 81e
      kereszt nelkul maradt: n92 (12%) -680 EUR | kereszt lett: n678 +342 EUR
H korai+ellenorzes         n 2177    +28 EUR t+0.5 ossz    +60e nyero 31% | felek +101/-42 | 2022.06 ota -41 | vetel +155 eladas -98 | top10 nelkul -117 | sor 22 visszaeses 128e
      kereszt nelkul maradt: n216 (10%) -711 EUR | kereszt lett: n1961 +109 EUR
  ugyanaz a kereszt: n1624 a korai belepo ara atlag +0.18 ATR-rel jobb (median +0.03); korai +61 pontos -1 EUR
  hat erme egyutt
  A minden kereszt           n 15846    +55 EUR t naponta +4.7 2022.06 ota +0 pluszos erme 5/6
  B kereszt+L20 (labor 15p)  n  5568   +107 EUR t naponta +3.1 2022.06 ota +41 pluszos erme 5/6
  C kereszt+VEG              n  7780    +93 EUR t naponta +4.3 2022.06 ota -18 pluszos erme 5/6
  D kesoi L20, 3             n  6203    +99 EUR t naponta +3.4 2022.06 ota +18 pluszos erme 6/6
  D10 kesoi L20, 10          n  7182    +93 EUR t naponta +3.9 2022.06 ota -4 pluszos erme 5/6
  E kesoi VEG, 3             n  8609    +83 EUR t naponta +4.2 2022.06 ota -28 pluszos erme 6/6
  E10 kesoi VEG, 10          n  9311    +83 EUR t naponta +4.8 2022.06 ota -28 pluszos erme 6/6
  F korai                    n 10056   +120 EUR t naponta +4.5 2022.06 ota +37 pluszos erme 5/6
  G korai+L20                n  4578   +156 EUR t naponta +2.6 2022.06 ota +91 pluszos erme 5/6
  H korai+ellenorzes         n 12379    +16 EUR t naponta +1.7 2022.06 ota -22 pluszos erme 5/6

===== 4h
A minden kereszt           n  157  +1574 EUR t+2.1 ossz   +247e nyero 28% | felek +2372/+862 | 2022.06 ota +862 | vetel +2753 eladas +379 | top10 nelkul -71 | sor 10 visszaeses 8e
B kereszt+L20 (labor 15p)  n   57  +1076 EUR t+1.5 ossz    +61e nyero 25% | felek +165/+1840 | 2022.06 ota +1984 | vetel +2285 eladas -267 | top10 nelkul -722 | sor 10 visszaeses 8e
C kereszt+VEG              n   78  +1193 EUR t+2.1 ossz    +93e nyero 28% | felek +1361/+1057 | 2022.06 ota +1180 | vetel +2082 eladas +209 | top10 nelkul -399 | sor 8 visszaeses 10e
D kesoi L20, 3             n   59  +1000 EUR t+1.5 ossz    +59e nyero 24% | felek +165/+1657 | 2022.06 ota +1798 | vetel +2168 eladas -294 | top10 nelkul -741 | sor 10 visszaeses 9e
      ebbol a kesoiek: n2 -1182 EUR t-7.0, eladas -1014
D10 kesoi L20, 10          n   69  +1463 EUR t+2.1 ossz   +101e nyero 28% | felek +1046/+1803 | 2022.06 ota +1922 | vetel +2390 eladas +451 | top10 nelkul -499 | sor 7 visszaeses 8e
      ebbol a kesoiek: n12 +3301 EUR t+1.4, eladas +3683
E kesoi VEG, 3             n   88  +1033 EUR t+2.0 ossz    +91e nyero 27% | felek +1011/+1051 | 2022.06 ota +1051 | vetel +1817 eladas +212 | top10 nelkul -376 | sor 9 visszaeses 11e
      ebbol a kesoiek: n10 -221 EUR t-0.5, eladas +228
E10 kesoi VEG, 10          n   97  +1982 EUR t+2.1 ossz   +192e nyero 31% | felek +2790/+1338 | 2022.06 ota +1338 | vetel +3493 eladas +306 | top10 nelkul -167 | sor 9 visszaeses 7e
      ebbol a kesoiek: n19 +5218 EUR t+1.2, eladas +704
F korai                    n   94   +252 EUR t+0.7 ossz    +24e nyero 26% | felek -256/+699 | 2022.06 ota +699 | vetel +829 eladas -214 | top10 nelkul -587 | sor 18 visszaeses 17e
      kereszt nelkul maradt: n8 (9%) -683 EUR | kereszt lett: n86 +339 EUR
G korai+L20                n   43  +1297 EUR t+1.5 ossz    +56e nyero 23% | felek +46/+2492 | 2022.06 ota +2492 | vetel +2575 eladas -41 | top10 nelkul -788 | sor 8 visszaeses 8e
      kereszt nelkul maradt: n5 (12%) -696 EUR | kereszt lett: n38 +1560 EUR
H korai+ellenorzes         n  119   +441 EUR t+1.4 ossz    +52e nyero 32% | felek -69/+909 | 2022.06 ota +909 | vetel +984 eladas -76 | top10 nelkul -316 | sor 8 visszaeses 8e
      kereszt nelkul maradt: n13 (11%) -749 EUR | kereszt lett: n106 +587 EUR
  ugyanaz a kereszt: n86 a korai belepo ara atlag +0.26 ATR-rel jobb (median +0.01); korai +339 pontos +277 EUR
  hat erme egyutt
  A minden kereszt           n   886   +725 EUR t naponta +2.5 2022.06 ota +322 pluszos erme 6/6
  B kereszt+L20 (labor 15p)  n   321  +1165 EUR t naponta +1.9 2022.06 ota +57 pluszos erme 5/6
  C kereszt+VEG              n   423   +997 EUR t naponta +2.0 2022.06 ota +246 pluszos erme 6/6
  D kesoi L20, 3             n   346  +1182 EUR t naponta +2.0 2022.06 ota +202 pluszos erme 6/6
  D10 kesoi L20, 10          n   396  +1120 EUR t naponta +2.1 2022.06 ota +216 pluszos erme 6/6
  E kesoi VEG, 3             n   484   +916 EUR t naponta +2.2 2022.06 ota +256 pluszos erme 6/6
  E10 kesoi VEG, 10          n   522   +969 EUR t naponta +2.5 2022.06 ota +325 pluszos erme 6/6
  F korai                    n   555  +1030 EUR t naponta +3.1 2022.06 ota +400 pluszos erme 5/6
  G korai+L20                n   261  +1092 EUR t naponta +1.7 2022.06 ota -48 pluszos erme 5/6
  H korai+ellenorzes         n   689   +585 EUR t naponta +2.5 2022.06 ota +69 pluszos erme 5/6
```
15 perc: a legjobb a D (késői L20, 3 gyertyán belül) +302 a +224 helyett, de t 2,6 < 3, a többlet 111 kötésből jön, és a hat érmén nem jobb (+99 a +107 helyett). VEG szerinti késői belépők: −77 (150 kötés), érmék nélküli haszon. Korai belépés −5; 8 %-ban nem jött kereszt, ott −774. 4 óra: egyik sem jobb a mostaninál összegben.

# Honnan nincs visszaút? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „mi az átlagos távolság, ahonnan már nem fordult vissza")
Leíró számolás, nem új belépő. Rés = |20-as − 200-as átlag| ATR14-ben. Közeledés: a rés D alá ér, miután D+1 ATR fölött járt. KERESZT, ha összeérnek, mielőtt a rés újra D+1 ATR lenne; különben VISSZAFORDULT.
D: 0,1 0,25 0,5 0,75 1 1,5 2 3. Mérjük: a kereszt aránya, hány gyertya múlva jött, mennyit ment még az ár az irányba a keresztig (illetve a visszafordulásig), és külön a meredek (a rés 3 gyertya alatt elfogyna) közeledések aránya.

```

 15min
D  0.1 ATR n 1344 kereszt 96% (felek 96/96) meredek 96% (n1324) lassu 90% | kereszt median 1 gyertya mulva, ar addig atlag +0.12 median +0.03 ATR | visszafordult: -3.11 ATR | mind -0.009 ATR t-0.3
D 0.25 ATR n 2022 kereszt 94% (felek 94/95) meredek 96% (n1834) lassu 81% | kereszt median 2 gyertya mulva, ar addig atlag +0.18 median +0.04 ATR | visszafordult: -3.47 ATR | mind -0.021 ATR t-0.6
D  0.5 ATR n 2067 kereszt 91% (felek 90/92) meredek 97% (n1201) lassu 82% | kereszt median 3 gyertya mulva, ar addig atlag +0.36 median +0.17 ATR | visszafordult: -4.28 ATR | mind -0.056 ATR t-1.2
D 0.75 ATR n 2050 kereszt 88% (felek 87/88) meredek 98% (n459) lassu 85% | kereszt median 5 gyertya mulva, ar addig atlag +0.54 median +0.26 ATR | visszafordult: -4.33 ATR | mind -0.062 ATR t-1.1
D    1 ATR n 2028 kereszt 84% (felek 84/85) meredek 98% (n127) lassu 84% | kereszt median 6 gyertya mulva, ar addig atlag +0.74 median +0.41 ATR | visszafordult: -4.43 ATR | mind -0.062 ATR t-0.9
D  1.5 ATR n 2054 kereszt 78% (felek 78/78) meredek 100% (n4) lassu 78% | kereszt median 10 gyertya mulva, ar addig atlag +1.10 median +0.76 ATR | visszafordult: -4.66 ATR | mind -0.170 ATR t-2.0
D    2 ATR n 2033 kereszt 73% (felek 74/72) meredek nan% (n0) lassu 73% | kereszt median 13 gyertya mulva, ar addig atlag +1.50 median +1.12 ATR | visszafordult: -4.38 ATR | mind -0.084 ATR t-0.9
D    3 ATR n 2021 kereszt 65% (felek 69/61) meredek nan% (n0) lassu 65% | kereszt median 24 gyertya mulva, ar addig atlag +2.13 median +1.81 ATR | visszafordult: -4.26 ATR | mind -0.107 ATR t-1.0

 4h
D  0.1 ATR n   78 kereszt 96% (felek 95/97) meredek 96% (n78) lassu nan% | kereszt median 1 gyertya mulva, ar addig atlag +0.16 median +0.04 ATR | visszafordult: -1.23 ATR | mind +0.107 ATR t+1.0
D 0.25 ATR n  117 kereszt 95% (felek 93/97) meredek 96% (n110) lassu 71% | kereszt median 1 gyertya mulva, ar addig atlag +0.17 median -0.02 ATR | visszafordult: -2.94 ATR | mind +0.007 ATR t+0.1
D  0.5 ATR n  123 kereszt 91% (felek 90/92) meredek 97% (n79) lassu 80% | kereszt median 3 gyertya mulva, ar addig atlag +0.18 median +0.02 ATR | visszafordult: -3.35 ATR | mind -0.136 ATR t-0.9
D 0.75 ATR n  124 kereszt 88% (felek 89/87) meredek 95% (n44) lassu 84% | kereszt median 4 gyertya mulva, ar addig atlag +0.38 median +0.18 ATR | visszafordult: -4.17 ATR | mind -0.173 ATR t-0.8
D    1 ATR n  127 kereszt 84% (felek 84/84) meredek 100% (n14) lassu 82% | kereszt median 6 gyertya mulva, ar addig atlag +0.43 median +0.15 ATR | visszafordult: -3.69 ATR | mind -0.221 ATR t-0.9
D  1.5 ATR n  125 kereszt 80% (felek 79/81) meredek 100% (n1) lassu 80% | kereszt median 8 gyertya mulva, ar addig atlag +0.66 median +0.21 ATR | visszafordult: -4.76 ATR | mind -0.426 ATR t-1.3
D    2 ATR n  125 kereszt 74% (felek 76/71) meredek nan% (n0) lassu 74% | kereszt median 11 gyertya mulva, ar addig atlag +0.92 median +0.58 ATR | visszafordult: -4.59 ATR | mind -0.534 ATR t-1.4
D    3 ATR n  146 kereszt 59% (felek 58/60) meredek nan% (n0) lassu 59% | kereszt median 15 gyertya mulva, ar addig atlag +1.61 median +0.94 ATR | visszafordult: -3.25 ATR | mind -0.390 ATR t-1.2
most 49053.66 ATR15 120.32214285714456 res -169.88594999999623
```
Olyan távolság, ahonnan soha nem fordult vissza, nincs: 0,1 ATR-nél is 4 % visszafordult. 0,5 ATR + meredek: 97 %, de az ár a keresztig medián 0,17 ATR-t ment, a visszafordulók átlag 4,3 ATR-t ellene. A kettő együtt nulla (minden D-nél, díj előtt).

# Miről ismerhető fel a nagy nyerő? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „írd le" = mérd le)
Kötések: minden 20/200-as kereszt (A) és a labor 15 perces szabálya (B), 15 perc és 4 óra (csak A); bitcoin, ellenőrzésnek hat érme. Nagy nyerő: >= 5x kockázat. Csak a kereszt zárójáig ismert adat:
1 elozo mozgás: |záró − 20 gyertyával korábbi| / ATR; 2 oldalazás: az utolsó 100 gyertya teljes sávja / ATR; 3 gyertya az előző kereszt óta; 4 keresztek száma az utolsó 1000 gyertyában; 5 gyors vonal meredeksége (3 gyertya, irányban) / ATR;
6 lassú vonal lejtése (20 gyertya, irányban) / ATR; 7 az ár távolsága a lassútól irányban / ATR; 8 ATR14 / ATR200; 9 napi ATR % rangja egy éven; 10 a 200 napos átlag irányába köt-e; 11 a 14 napos napi mozgás irányába köt-e (ATR-ben).
Harmadokra vágva (határok csak a 2022.06 előtti bitcoinból), alsó és felső harmad összevetve. Jónak számít: |t| >= 3 a két harmad különbségére, ugyanaz az előjel mindkét félben, és a hat érméből legalább ötön; és a jobbik harmad 2022.06 óta is pluszos.

```

===== 15min B labor: BTC n939 atlag +224; nagy nyero 46 (4.9%) osszesen +569e, a tobbi -359e | hat erme n5568 +107
1 elozo mozgas               also  +616 (n274, nagy 7%) felso  -133 (n378, nagy 3%) t-2.5 | kulonbseg elott/ota -905/-524 | jobbik ota +354 | ermek also +98 felso +114 t+0.2 egyezo 4/6
2 elozo 100 gyertya sav      also  +638 (n313, nagy 6%) felso   +75 (n345, nagy 5%) t-1.9 | kulonbseg elott/ota +159/-1177 | jobbik ota +917 | ermek also +138 felso +62 t-0.9 egyezo 4/6
3 elozo kereszt ota          also  +609 (n291, nagy 8%) felso  +197 (n308, nagy 4%) t-1.3 | kulonbseg elott/ota -624/-165 | jobbik ota +310 | ermek also +30 felso +115 t+0.9 egyezo 3/6
4 keresztek szama            also   +36 (n396, nagy 3%) felso  +573 (n300, nagy 8%) t+1.7 | kulonbseg elott/ota +994/+117 | jobbik ota +265 | ermek also +107 felso +50 t-0.7 egyezo 2/6
5 gyors meredekseg           also  +762 (n263, nagy 7%) felso   -51 (n370, nagy 4%) t-2.4 | kulonbseg elott/ota -837/-732 | jobbik ota +631 | ermek also +9 felso +115 t+1.1 egyezo 2/6
6 lassu lejtes               also  +197 (n301, nagy 4%) felso   -61 (n291, nagy 4%) t-1.0 | kulonbseg elott/ota -284/-236 | jobbik ota +118 | ermek also +240 felso +25 t-1.9 egyezo 5/6
7 tavolsag a lassutol        also  +198 (n297, nagy 4%) felso   +16 (n353, nagy 5%) t-0.7 | kulonbseg elott/ota -280/-72 | jobbik ota +72 | ermek also +41 felso +133 t+0.9 egyezo 3/6
8 ATR rovid/hosszu           also  +180 (n301, nagy 6%) felso  +175 (n374, nagy 4%) t-0.0 | kulonbseg elott/ota -500/+476 | jobbik ota -249 | ermek also +72 felso +77 t+0.1 egyezo 2/6
9 napi ATR rang              also  +310 (n326, nagy 6%) felso  -130 (n263, nagy 3%) t-1.7 | kulonbseg elott/ota -220/-629 | jobbik ota +354 | ermek also +308 felso -31 t-3.1 egyezo 5/6
10 200 napos iranyba         also   +32 (n445, nagy 4%) felso  +308 (n446, nagy 5%) t+1.2 | kulonbseg elott/ota +35/+450 | jobbik ota +313 | ermek also +85 felso +101 t+0.2 egyezo 2/6
11 kethetes mozgas iranyba   also   +62 (n292, nagy 4%) felso  +115 (n289, nagy 4%) t+0.2 | kulonbseg elott/ota -16/+127 | jobbik ota +175 | ermek also +105 felso +58 t-0.4 egyezo 3/6

===== 15min A minden: BTC n2747 atlag +45; nagy nyero 123 (4.5%) osszesen +1391e, a tobbi -1269e | hat erme n15846 +55
1 elozo mozgas               also   +50 (n835, nagy 4%) felso   -28 (n1021, nagy 4%) t-0.5 | kulonbseg elott/ota -99/-19 | jobbik ota -86 | ermek also +5 felso +65 t+1.0 egyezo 3/6
2 elozo 100 gyertya sav      also  +181 (n847, nagy 4%) felso   -95 (n1073, nagy 4%) t-1.9 | kulonbseg elott/ota -27/-508 | jobbik ota +336 | ermek also +74 felso -19 t-1.8 egyezo 5/6
3 elozo kereszt ota          also  +120 (n939, nagy 5%) felso   -13 (n875, nagy 5%) t-0.9 | kulonbseg elott/ota -150/-128 | jobbik ota +32 | ermek also +65 felso -80 t-2.5 egyezo 5/6
4 keresztek szama            also   -31 (n976, nagy 4%) felso  +371 (n735, nagy 7%) t+2.3 | kulonbseg elott/ota +482/+344 | jobbik ota +271 | ermek also -16 felso +80 t+1.6 egyezo 4/6
5 gyors meredekseg           also  +195 (n813, nagy 5%) felso   +29 (n1012, nagy 4%) t-1.0 | kulonbseg elott/ota -49/-259 | jobbik ota +198 | ermek also -12 felso +109 t+1.9 egyezo 3/6
6 lassu lejtes               also  -143 (n931, nagy 4%) felso  +231 (n911, nagy 5%) t+2.5 | kulonbseg elott/ota +493/+261 | jobbik ota +75 | ermek also -110 felso +111 t+4.0 egyezo 6/6
7 tavolsag a lassutol        also   -65 (n865, nagy 3%) felso   +87 (n989, nagy 5%) t+1.0 | kulonbseg elott/ota +383/-61 | jobbik ota -13 | ermek also -38 felso +76 t+2.0 egyezo 6/6
8 ATR rovid/hosszu           also   +27 (n953, nagy 6%) felso   -15 (n988, nagy 3%) t-0.3 | kulonbseg elott/ota -150/+56 | jobbik ota -131 | ermek also +17 felso +54 t+0.6 egyezo 2/6
9 napi ATR rang              also  +162 (n932, nagy 5%) felso  -111 (n773, nagy 3%) t-1.8 | kulonbseg elott/ota -94/-432 | jobbik ota +186 | ermek also +208 felso -82 t-4.5 egyezo 6/6
10 200 napos iranyba         also   -43 (n1332, nagy 4%) felso  +110 (n1273, nagy 5%) t+1.2 | kulonbseg elott/ota +152/+152 | jobbik ota +43 | ermek also +1 felso +99 t+1.9 egyezo 6/6
11 kethetes mozgas iranyba   also   -76 (n861, nagy 3%) felso  +149 (n843, nagy 5%) t+1.5 | kulonbseg elott/ota +300/+144 | jobbik ota +44 | ermek also -42 felso +175 t+3.4 egyezo 6/6

===== 4h A minden: BTC n157 atlag +1574; nagy nyero 13 (8.3%) osszesen +276e, a tobbi -29e | hat erme n886 +725
1 elozo mozgas               also  +543 (n46, nagy 4%) felso +2754 (n59, nagy 12%) t+1.1 | kulonbseg elott/ota +4294/+959 | jobbik ota +773 | ermek also +342 felso +1081 t+1.2 egyezo 4/6
2 elozo 100 gyertya sav      also  +773 (n60, nagy 3%) felso +3985 (n37, nagy 14%) t+1.1 | kulonbseg elott/ota +2876/+2626 | jobbik ota +2729 | ermek also +1015 felso +236 t-1.7 egyezo 1/6
3 elozo kereszt ota          also +3241 (n50, nagy 10%) felso  +771 (n52, nagy 10%) t-1.1 | kulonbseg elott/ota -2105/-2744 | jobbik ota +2378 | ermek also +589 felso +461 t-0.3 egyezo 2/6
4 keresztek szama            also  +309 (n65, nagy 9%) felso +5507 (n33, nagy 12%) t+1.6 | kulonbseg elott/ota +6684/+2360 | jobbik ota +2328 | ermek also +436 felso +781 t+0.7 egyezo 5/6
5 gyors meredekseg           also +1118 (n44, nagy 7%) felso  +911 (n54, nagy 9%) t-0.2 | kulonbseg elott/ota +56/-371 | jobbik ota +936 | ermek also +215 felso +532 t+1.0 egyezo 2/6
6 lassu lejtes               also +2779 (n46, nagy 9%) felso +1076 (n57, nagy 9%) t-0.7 | kulonbseg elott/ota -5431/+2261 | jobbik ota -277 | ermek also -27 felso +1108 t+2.0 egyezo 0/6
7 tavolsag a lassutol        also  +911 (n52, nagy 6%) felso +2798 (n65, nagy 12%) t+1.0 | kulonbseg elott/ota +5249/-215 | jobbik ota +699 | ermek also +626 felso +755 t+0.2 egyezo 5/6
8 ATR rovid/hosszu           also +3695 (n43, nagy 14%) felso  +446 (n74, nagy 1%) t-1.3 | kulonbseg elott/ota -3562/-1872 | jobbik ota +1770 | ermek also +988 felso +661 t-0.4 egyezo 1/6
9 napi ATR rang              also +3519 (n55, nagy 13%) felso  +103 (n38, nagy 3%) t-1.6 | kulonbseg elott/ota -7327/-901 | jobbik ota +806 | ermek also +1344 felso -86 t-3.2 egyezo 6/6
10 200 napos iranyba         also +1087 (n79, nagy 6%) felso +2251 (n71, nagy 11%) t+0.7 | kulonbseg elott/ota +3810/-902 | jobbik ota +395 | ermek also +416 felso +1078 t+1.3 egyezo 4/6
11 kethetes mozgas iranyba   also +2733 (n54, nagy 9%) felso   +82 (n52, nagy 2%) t-1.3 | kulonbseg elott/ota -4227/-1291 | jobbik ota +1384 | ermek also +817 felso +704 t-0.2 egyezo 2/6
```
Egyik jel sem felel meg (bitcoinon mind |t| < 3). Mindhárom táblában és az érméken is egy irányba mutat: a napi ATR rangja (nyugodt piac jobb; érmék t -3,1, -4,5, -3,2; bitcoin -1,6…-1,8). A lassú vonal lejtése a minden-kereszt táblában igaz, a labor szabályában már benne van.

# Hosszú kanóc a keresztnél — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „a keresztet, magát a gyertyát még pluszban megvizsgáljuk")
Hosszú kanóc: a gyertya sávja >= 1 ATR14, és az egyik kanóc a sáv legalább fele. MELLETTE = a kanóc a kötéssel szemben áll (eladásnál felső: visszalökték), ELLENE = a kötés irányába mutat (eladásnál alsó).
Hol: a) magán a kereszt gyertyáján, b) az utolsó 10 gyertya közül a legutóbbi hosszú kanócos. Ugyanazok a kötések, mint a nagy nyerős mérésben, három táblában, bitcoin és hat érme. Mérce ugyanaz (|t| >= 3, két fél, 5/6 érme, >= 30 kötés).
Külön a nyugalomszűrővel (napi ATR rang <= 2/3) együtt, és a nyugalomszűrő önmagában a 15 perces szabályon.

```

===== 15min B labor
[mind] BTC  +224 (n939, nagy 5%, ota +73) | ermek  +107 (n5568, nagy 5%, ota +41)
  a kereszt gyertyajan   MELLETTE  BTC   +84 (n27, nagy 4%, ota -954) t-0.4 | ermek  -120 (n227, nagy 5%, ota -92) t-1.8 jobb 2/6
  a kereszt gyertyajan   ELLENE    BTC  -281 (n67, nagy 3%, ota -471) t-2.1 | ermek  +122 (n415, nagy 6%, ota +21) t+0.1 jobb 3/6
  a kereszt gyertyajan   nincs     BTC  +268 (n845, nagy 5%, ota +145) t+1.9 | ermek  +116 (n4926, nagy 5%, ota +49) t+0.8 jobb 5/6
  utolso 10 gyertya      MELLETTE  BTC  +266 (n221, nagy 4%, ota +134) t+0.2 | ermek  +175 (n1442, nagy 6%, ota +96) t+0.8 jobb 4/6
  utolso 10 gyertya      ELLENE    BTC   +11 (n374, nagy 5%, ota -202) t-1.6 | ermek   +95 (n2232, nagy 5%, ota +32) t-0.2 jobb 3/6
  utolso 10 gyertya      nincs     BTC  +427 (n344, nagy 6%, ota +343) t+1.2 | ermek   +68 (n1894, nagy 5%, ota +14) t-0.7 jobb 1/6
[nyugodt] BTC  +324 (n597, nagy 5%, ota +195) | ermek  +158 (n3614, nagy 5%, ota +119) | ideges BTC  -105 (n272, nagy 3%, ota -234) ermek   -37 (n1498, nagy 4%, ota -158)
  a kereszt gyertyajan   MELLETTE  BTC  -302 (n16, nagy 6%, ota -960) t-1.3 | ermek   -80 (n144, nagy 6%, ota -173) t-1.4 jobb 1/6
  a kereszt gyertyajan   ELLENE    BTC  -325 (n40, nagy 2%, ota -470) t-2.0 | ermek   +72 (n272, nagy 6%, ota +49) t-0.6 jobb 4/6
  a kereszt gyertyajan   nincs     BTC  +391 (n541, nagy 6%, ota +281) t+2.3 | ermek  +176 (n3198, nagy 5%, ota +137) t+1.2 jobb 4/6
  utolso 10 gyertya      MELLETTE  BTC   +85 (n136, nagy 3%, ota +43) t-0.9 | ermek  +248 (n920, nagy 6%, ota +206) t+0.8 jobb 4/6
  utolso 10 gyertya      ELLENE    BTC    -8 (n239, nagy 4%, ota -109) t-1.8 | ermek  +166 (n1449, nagy 5%, ota +103) t+0.1 jobb 4/6
  utolso 10 gyertya      nincs     BTC  +829 (n222, nagy 9%, ota +586) t+2.1 | ermek   +82 (n1245, nagy 5%, ota +81) t-1.1 jobb 2/6

===== 15min A minden
[mind] BTC   +45 (n2747, nagy 4%, ota -35) | ermek   +55 (n15846, nagy 4%, ota +0)
  a kereszt gyertyajan   MELLETTE  BTC  -344 (n102, nagy 2%, ota -622) t-2.5 | ermek  +135 (n625, nagy 5%, ota +228) t+0.5 jobb 4/6
  a kereszt gyertyajan   ELLENE    BTC   +82 (n196, nagy 5%, ota -245) t+0.2 | ermek   +66 (n1113, nagy 5%, ota +57) t+0.1 jobb 2/6
  a kereszt gyertyajan   nincs     BTC   +58 (n2449, nagy 5%, ota +3) t+0.7 | ermek   +51 (n14108, nagy 4%, ota -14) t-0.5 jobb 3/6
  utolso 10 gyertya      MELLETTE  BTC   +22 (n616, nagy 4%, ota -175) t-0.2 | ermek  +173 (n3916, nagy 5%, ota +72) t+2.2 jobb 5/6
  utolso 10 gyertya      ELLENE    BTC   +77 (n1120, nagy 5%, ota -29) t+0.5 | ermek   +51 (n6237, nagy 4%, ota +5) t-0.1 jobb 3/6
  utolso 10 gyertya      nincs     BTC   +22 (n1011, nagy 4%, ota +39) t-0.3 | ermek   -22 (n5693, nagy 4%, ota -48) t-2.5 jobb 0/6
[nyugodt] BTC  +108 (n1738, nagy 5%, ota +53) | ermek  +105 (n10385, nagy 5%, ota +68) | ideges BTC  -125 (n807, nagy 3%, ota -249) ermek   -85 (n4165, nagy 3%, ota -179)
  a kereszt gyertyajan   MELLETTE  BTC  -562 (n59, nagy 2%, ota -683) t-3.7 | ermek  +165 (n395, nagy 5%, ota +254) t+0.2 jobb 3/6
  a kereszt gyertyajan   ELLENE    BTC  +294 (n126, nagy 6%, ota -152) t+0.6 | ermek  +115 (n758, nagy 6%, ota +88) t+0.1 jobb 2/6
  a kereszt gyertyajan   nincs     BTC  +118 (n1553, nagy 5%, ota +96) t+0.4 | ermek  +102 (n9232, nagy 5%, ota +59) t-0.2 jobb 5/6
  utolso 10 gyertya      MELLETTE  BTC   -39 (n386, nagy 4%, ota -206) t-0.9 | ermek  +245 (n2517, nagy 5%, ota +177) t+1.8 jobb 3/6
  utolso 10 gyertya      ELLENE    BTC  +144 (n734, nagy 5%, ota +101) t+0.4 | ermek  +109 (n4192, nagy 5%, ota +57) t+0.1 jobb 4/6
  utolso 10 gyertya      nincs     BTC  +157 (n618, nagy 6%, ota +158) t+0.4 | ermek    +5 (n3676, nagy 4%, ota +15) t-2.4 jobb 1/6

===== 4h A minden
[mind] BTC +1574 (n157, nagy 8%, ota +862) | ermek  +725 (n886, nagy 6%, ota +322)
  a kereszt gyertyajan   MELLETTE  BTC   -44 (n7, nagy 0%, ota +1149) t-1.5 | ermek +1574 (n30, nagy 17%, ota +821) t+0.8 jobb 3/6
  a kereszt gyertyajan   ELLENE    BTC +1303 (n6, nagy 0%, ota +2466) t-0.2 | ermek  +553 (n48, nagy 8%, ota +650) t-0.4 jobb 3/6
  a kereszt gyertyajan   nincs     BTC +1663 (n144, nagy 9%, ota +766) t+1.1 | ermek  +704 (n808, nagy 5%, ota +286) t-0.4 jobb 3/6
  utolso 10 gyertya      MELLETTE  BTC +3189 (n39, nagy 8%, ota -287) t+0.8 | ermek +1650 (n198, nagy 10%, ota +652) t+1.4 jobb 2/6
  utolso 10 gyertya      ELLENE    BTC  +736 (n64, nagy 8%, ota +889) t-1.1 | ermek  +554 (n392, nagy 6%, ota +257) t-0.7 jobb 3/6
  utolso 10 gyertya      nincs     BTC +1399 (n54, nagy 9%, ota +1564) t-0.2 | ermek  +333 (n296, nagy 4%, ota +220) t-1.3 jobb 2/6
[nyugodt] BTC +2107 (n115, nagy 10%, ota +1108) | ermek  +922 (n661, nagy 7%, ota +492) | ideges BTC  +154 (n32, nagy 3%, ota -95) ermek   -54 (n171, nagy 1%, ota -414)
  a kereszt gyertyajan   MELLETTE  BTC   -44 (n7, nagy 0%, ota +1149) t-1.7 | ermek +1753 (n23, nagy 17%, ota +998) t+0.6 jobb 3/6
  a kereszt gyertyajan   ELLENE    BTC +1035 (n4, nagy 0%, ota +1723) t-0.8 | ermek  +668 (n39, nagy 10%, ota +703) t-0.5 jobb 3/6
  a kereszt gyertyajan   nincs     BTC +2293 (n104, nagy 12%, ota +1075) t+1.5 | ermek  +906 (n599, nagy 7%, ota +461) t-0.2 jobb 3/6
  utolso 10 gyertya      MELLETTE  BTC +3715 (n33, nagy 9%, ota -287) t+0.7 | ermek +2197 (n144, nagy 12%, ota +868) t+1.4 jobb 2/6
  utolso 10 gyertya      ELLENE    BTC  +891 (n43, nagy 9%, ota +1223) t-1.1 | ermek  +687 (n293, nagy 7%, ota +418) t-0.7 jobb 3/6
  utolso 10 gyertya      nincs     BTC +2088 (n39, nagy 13%, ota +2156) t-0.0 | ermek  +408 (n224, nagy 5%, ota +377) t-1.4 jobb 2/6
```
A kanóc nem felel meg: a 15 perces kereszt gyertyáján a „mellette" kanóc bitcoinon rosszabb (−344, t −2,5), az érméken kicsit jobb (+135), vagyis az irány sem egyezik. A nyugalomszűrő a 15 perces szabályon: BTC +324 / −105, érmék +158 / −37; a laborba betéve (ma_cross_calm).

# Visszateszt a lassú vonalra a kereszt után — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: mi lesz, ha a kereszt után egy vagy négy órán belül visszaér)
15 perces 20/200-as kereszt, bitcoin 2018–2026.11, ellenőrzésnek hat érme. Az ár a kereszt gyertyájának zárójakor a lassú vonal kereszt felőli oldalán van. ÉRINTÉS: az első későbbi gyertya, amely eléri a lassú vonalat (visszakereszt előtt).
Idő: 1–5 gyertya (kb. egy óra), 6–16 (négy óráig), 17–. Külön: a lassú vonal a kereszttel szemben megy-e (mint most), és az érintő gyertya a vonal innenső vagy túlsó oldalán zárt-e.
Kimenet az érintő gyertya zárójától: melyik jön előbb, 2 ATR a kereszt irányába vagy 2 ATR ellene; a változás 4, 16 és 32 gyertya múlva a kereszt irányában (ATR). Leíró számolás; ami nem tér el 50 %-tól legalább 3 szórással, az pénzfeldobás.

## Kiegészítés — futtatás ELŐTT: visszazárás a lassú vonal túloldalára (Ádám: „10 gyertyán belül… vagy 5-ön belül visszafordul, kilaposodik, és egy gyertya vissza fölé tud zárni")
Az első gyertya a kereszt után 1–5, 6–10 gyertyán belül, amely a lassú vonal kereszttel ellentétes oldalán zár. KILAPOSODOTT: a gyors vonal utolsó lépése a kereszt irányában legfeljebb negyede a keresztkori lépésnek, vagy már visszafordult. Kimenet a kereszttel SZEMBEN: 2 ATR előbb arra vagy vissza; 4/16/32 gyertya; hány gyertyán belül jött a visszakereszt.

```

== BTC kereszt 2497 visszaert valaha 99% 5 gyertyan belul 29% 16-on belul 48%
1-5 gyertya  mind           n  728 kereszt iranyaba elobb 47% (z-1.5) | 4/16/32 gyertya mulva -0.00/-0.21/-0.14 ATR, 16 utan jo iranyban 48%
   lassu szemben (mint most)      n  497 kereszt iranyaba elobb 45% (z-2.0) | 4/16/32 gyertya mulva -0.10/-0.45/-0.50 ATR, 16 utan jo iranyban 45%
    es innen zart                 n  254 kereszt iranyaba elobb 44% (z-1.9) | 4/16/32 gyertya mulva -0.24/-0.62/-0.75 ATR, 16 utan jo iranyban 44%
    es tul zart                   n  243 kereszt iranyaba elobb 47% (z-1.0) | 4/16/32 gyertya mulva +0.05/-0.28/-0.23 ATR, 16 utan jo iranyban 46%
    lefele kereszt, lassu emelk.  n  254 kereszt iranyaba elobb 49% (z-0.4) | 4/16/32 gyertya mulva -0.06/-0.45/-0.21 ATR, 16 utan jo iranyban 46%
     ebbol innen zart             n  126 kereszt iranyaba elobb 46% (z-0.9) | 4/16/32 gyertya mulva -0.22/-0.63/-0.63 ATR, 16 utan jo iranyban 41%
     ebbol tul zart               n  128 kereszt iranyaba elobb 52% (z+0.4) | 4/16/32 gyertya mulva +0.08/-0.28/+0.19 ATR, 16 utan jo iranyban 50%
   lassu vele megy                n  231 kereszt iranyaba elobb 51% (z+0.3) | 4/16/32 gyertya mulva +0.20/+0.30/+0.62 ATR, 16 utan jo iranyban 53%
6-16 gyertya  mind           n  477 kereszt iranyaba elobb 52% (z+1.1) | 4/16/32 gyertya mulva -0.01/+0.05/+0.02 ATR, 16 utan jo iranyban 53%
   lassu szemben (mint most)      n  287 kereszt iranyaba elobb 52% (z+0.8) | 4/16/32 gyertya mulva -0.02/+0.11/-0.02 ATR, 16 utan jo iranyban 51%
    es innen zart                 n  162 kereszt iranyaba elobb 53% (z+0.8) | 4/16/32 gyertya mulva +0.13/+0.33/+0.07 ATR, 16 utan jo iranyban 55%
    es tul zart                   n  125 kereszt iranyaba elobb 51% (z+0.3) | 4/16/32 gyertya mulva -0.21/-0.17/-0.13 ATR, 16 utan jo iranyban 46%
    lefele kereszt, lassu emelk.  n  143 kereszt iranyaba elobb 48% (z-0.6) | 4/16/32 gyertya mulva -0.06/+0.05/-0.07 ATR, 16 utan jo iranyban 49%
     ebbol innen zart             n   77 kereszt iranyaba elobb 49% (z-0.1) | 4/16/32 gyertya mulva -0.05/+0.04/-0.28 ATR, 16 utan jo iranyban 56%
     ebbol tul zart               n   66 kereszt iranyaba elobb 45% (z-0.7) | 4/16/32 gyertya mulva -0.06/+0.06/+0.18 ATR, 16 utan jo iranyban 41%
   lassu vele megy                n  190 kereszt iranyaba elobb 53% (z+0.7) | 4/16/32 gyertya mulva +0.02/-0.04/+0.08 ATR, 16 utan jo iranyban 55%
17-9999 gyertya  mind           n 1259 kereszt iranyaba elobb 52% (z+1.6) | 4/16/32 gyertya mulva -0.01/+0.12/+0.20 ATR, 16 utan jo iranyban 56%
   lassu szemben (mint most)      n  828 kereszt iranyaba elobb 51% (z+0.6) | 4/16/32 gyertya mulva -0.09/-0.01/+0.01 ATR, 16 utan jo iranyban 55%
    es innen zart                 n  451 kereszt iranyaba elobb 51% (z+0.5) | 4/16/32 gyertya mulva -0.09/-0.07/-0.18 ATR, 16 utan jo iranyban 56%
    es tul zart                   n  377 kereszt iranyaba elobb 51% (z+0.3) | 4/16/32 gyertya mulva -0.09/+0.06/+0.23 ATR, 16 utan jo iranyban 55%
    lefele kereszt, lassu emelk.  n  420 kereszt iranyaba elobb 52% (z+0.9) | 4/16/32 gyertya mulva -0.11/-0.12/-0.25 ATR, 16 utan jo iranyban 55%
     ebbol innen zart             n  223 kereszt iranyaba elobb 54% (z+1.1) | 4/16/32 gyertya mulva -0.12/-0.10/-0.56 ATR, 16 utan jo iranyban 57%
     ebbol tul zart               n  197 kereszt iranyaba elobb 50% (z+0.1) | 4/16/32 gyertya mulva -0.09/-0.14/+0.09 ATR, 16 utan jo iranyban 52%
   lassu vele megy                n  431 kereszt iranyaba elobb 55% (z+2.0) | 4/16/32 gyertya mulva +0.15/+0.38/+0.57 ATR, 16 utan jo iranyban 59%

== hat erme kereszt 14399 visszaert valaha 99% 5 gyertyan belul 28% 16-on belul 49%
1-5 gyertya  mind           n 4082 kereszt iranyaba elobb 50% (z+0.3) | 4/16/32 gyertya mulva +0.04/+0.13/+0.08 ATR, 16 utan jo iranyban 51%
   lassu szemben (mint most)      n 2628 kereszt iranyaba elobb 49% (z-1.2) | 4/16/32 gyertya mulva +0.02/+0.08/+0.00 ATR, 16 utan jo iranyban 50%
    es innen zart                 n 1398 kereszt iranyaba elobb 49% (z-0.4) | 4/16/32 gyertya mulva +0.01/-0.05/-0.18 ATR, 16 utan jo iranyban 48%
    es tul zart                   n 1230 kereszt iranyaba elobb 48% (z-1.4) | 4/16/32 gyertya mulva +0.02/+0.24/+0.22 ATR, 16 utan jo iranyban 52%
    lefele kereszt, lassu emelk.  n 1317 kereszt iranyaba elobb 50% (z-0.1) | 4/16/32 gyertya mulva +0.02/-0.07/-0.19 ATR, 16 utan jo iranyban 49%
     ebbol innen zart             n  673 kereszt iranyaba elobb 49% (z-0.3) | 4/16/32 gyertya mulva +0.00/-0.15/-0.32 ATR, 16 utan jo iranyban 47%
     ebbol tul zart               n  644 kereszt iranyaba elobb 50% (z+0.1) | 4/16/32 gyertya mulva +0.04/+0.01/-0.05 ATR, 16 utan jo iranyban 52%
   lassu vele megy                n 1454 kereszt iranyaba elobb 53% (z+2.0) | 4/16/32 gyertya mulva +0.08/+0.20/+0.22 ATR, 16 utan jo iranyban 52%
6-16 gyertya  mind           n 2983 kereszt iranyaba elobb 49% (z-0.6) | 4/16/32 gyertya mulva +0.05/+0.02/-0.04 ATR, 16 utan jo iranyban 51%
   lassu szemben (mint most)      n 1773 kereszt iranyaba elobb 49% (z-1.0) | 4/16/32 gyertya mulva +0.03/-0.03/-0.08 ATR, 16 utan jo iranyban 50%
    es innen zart                 n  958 kereszt iranyaba elobb 46% (z-2.3) | 4/16/32 gyertya mulva +0.02/-0.15/-0.23 ATR, 16 utan jo iranyban 48%
    es tul zart                   n  815 kereszt iranyaba elobb 52% (z+1.1) | 4/16/32 gyertya mulva +0.03/+0.11/+0.11 ATR, 16 utan jo iranyban 53%
    lefele kereszt, lassu emelk.  n  884 kereszt iranyaba elobb 51% (z+0.9) | 4/16/32 gyertya mulva +0.01/-0.03/-0.27 ATR, 16 utan jo iranyban 53%
     ebbol innen zart             n  463 kereszt iranyaba elobb 49% (z-0.4) | 4/16/32 gyertya mulva -0.00/-0.16/-0.54 ATR, 16 utan jo iranyban 52%
     ebbol tul zart               n  421 kereszt iranyaba elobb 54% (z+1.7) | 4/16/32 gyertya mulva +0.02/+0.10/+0.03 ATR, 16 utan jo iranyban 55%
   lassu vele megy                n 1210 kereszt iranyaba elobb 50% (z+0.3) | 4/16/32 gyertya mulva +0.07/+0.09/+0.02 ATR, 16 utan jo iranyban 51%
17-9999 gyertya  mind           n 7125 kereszt iranyaba elobb 52% (z+2.6) | 4/16/32 gyertya mulva +0.03/+0.11/+0.19 ATR, 16 utan jo iranyban 54%
   lassu szemben (mint most)      n 4733 kereszt iranyaba elobb 52% (z+2.6) | 4/16/32 gyertya mulva +0.02/+0.08/+0.10 ATR, 16 utan jo iranyban 54%
    es innen zart                 n 2612 kereszt iranyaba elobb 52% (z+2.0) | 4/16/32 gyertya mulva +0.08/+0.11/+0.13 ATR, 16 utan jo iranyban 54%
    es tul zart                   n 2121 kereszt iranyaba elobb 52% (z+1.6) | 4/16/32 gyertya mulva -0.06/+0.05/+0.07 ATR, 16 utan jo iranyban 55%
    lefele kereszt, lassu emelk.  n 2409 kereszt iranyaba elobb 52% (z+1.5) | 4/16/32 gyertya mulva -0.02/+0.05/+0.01 ATR, 16 utan jo iranyban 53%
     ebbol innen zart             n 1280 kereszt iranyaba elobb 52% (z+1.5) | 4/16/32 gyertya mulva +0.09/+0.13/+0.04 ATR, 16 utan jo iranyban 53%
     ebbol tul zart               n 1129 kereszt iranyaba elobb 51% (z+0.7) | 4/16/32 gyertya mulva -0.14/-0.04/-0.03 ATR, 16 utan jo iranyban 53%
   lassu vele megy                n 2392 kereszt iranyaba elobb 51% (z+0.9) | 4/16/32 gyertya mulva +0.05/+0.16/+0.36 ATR, 16 utan jo iranyban 54%


== BTC
1-5 mind                                 n  511 vissza (kereszttel szemben) elobb 52% (z+0.8) | 4/16/32: -0.04/+0.16/-0.05 ATR | visszakereszt 16 gyertyan belul 55%, median 15
1-5 kilaposodott                         n  260 vissza (kereszttel szemben) elobb 51% (z+0.4) | 4/16/32: -0.04/+0.27/-0.16 ATR | visszakereszt 16 gyertyan belul 61%, median 13
1-5 meg meredek                          n  251 vissza (kereszttel szemben) elobb 52% (z+0.7) | 4/16/32: -0.05/+0.04/+0.06 ATR | visszakereszt 16 gyertyan belul 49%, median 18
1-5 kilap. + lassu szemben (mint most)   n  186 vissza (kereszttel szemben) elobb 54% (z+1.2) | 4/16/32: +0.05/+0.58/+0.43 ATR | visszakereszt 16 gyertyan belul 58%, median 14
1-5   ebbol lefele kereszt               n   86 vissza (kereszttel szemben) elobb 51% (z+0.2) | 4/16/32: +0.20/+1.22/+0.83 ATR | visszakereszt 16 gyertyan belul 64%, median 14
1-5 minden lefele kereszt, lassu emelk.  n  183 vissza (kereszttel szemben) elobb 49% (z-0.2) | 4/16/32: -0.03/+0.46/+0.14 ATR | visszakereszt 16 gyertyan belul 50%, median 16
6-10 mind                                 n  257 vissza (kereszttel szemben) elobb 48% (z-0.7) | 4/16/32: +0.12/+0.21/+0.13 ATR | visszakereszt 16 gyertyan belul 52%, median 16
6-10 kilaposodott                         n  209 vissza (kereszttel szemben) elobb 47% (z-0.8) | 4/16/32: +0.16/+0.12/-0.06 ATR | visszakereszt 16 gyertyan belul 52%, median 16
6-10 meg meredek                          n   48 vissza (kereszttel szemben) elobb 50% (z+0.0) | 4/16/32: -0.05/+0.59/+0.98 ATR | visszakereszt 16 gyertyan belul 50%, median 16
6-10 kilap. + lassu szemben (mint most)   n  139 vissza (kereszttel szemben) elobb 50% (z+0.1) | 4/16/32: +0.16/+0.25/+0.37 ATR | visszakereszt 16 gyertyan belul 49%, median 18
6-10   ebbol lefele kereszt               n   78 vissza (kereszttel szemben) elobb 50% (z+0.0) | 4/16/32: +0.06/+0.08/+0.03 ATR | visszakereszt 16 gyertyan belul 55%, median 16
6-10 minden lefele kereszt, lassu emelk.  n   91 vissza (kereszttel szemben) elobb 49% (z-0.1) | 4/16/32: +0.06/+0.12/+0.09 ATR | visszakereszt 16 gyertyan belul 54%, median 16
1-10 mind                                 n  768 vissza (kereszttel szemben) elobb 50% (z+0.2) | 4/16/32: +0.01/+0.17/+0.01 ATR | visszakereszt 16 gyertyan belul 54%, median 15
1-10 kilaposodott                         n  469 vissza (kereszttel szemben) elobb 49% (z-0.2) | 4/16/32: +0.05/+0.20/-0.12 ATR | visszakereszt 16 gyertyan belul 57%, median 14
1-10 meg meredek                          n  299 vissza (kereszttel szemben) elobb 52% (z+0.6) | 4/16/32: -0.05/+0.13/+0.21 ATR | visszakereszt 16 gyertyan belul 49%, median 18
1-10 kilap. + lassu szemben (mint most)   n  325 vissza (kereszttel szemben) elobb 53% (z+0.9) | 4/16/32: +0.10/+0.44/+0.41 ATR | visszakereszt 16 gyertyan belul 54%, median 15
1-10   ebbol lefele kereszt               n  164 vissza (kereszttel szemben) elobb 51% (z+0.2) | 4/16/32: +0.13/+0.68/+0.45 ATR | visszakereszt 16 gyertyan belul 60%, median 14
1-10 minden lefele kereszt, lassu emelk.  n  274 vissza (kereszttel szemben) elobb 49% (z-0.2) | 4/16/32: -0.00/+0.35/+0.12 ATR | visszakereszt 16 gyertyan belul 51%, median 16

== hat erme
1-5 mind                                 n 2735 vissza (kereszttel szemben) elobb 50% (z+0.1) | 4/16/32: -0.04/-0.10/-0.07 ATR | visszakereszt 16 gyertyan belul 55%, median 14
1-5 kilaposodott                         n 1360 vissza (kereszttel szemben) elobb 52% (z+1.1) | 4/16/32: -0.02/+0.02/+0.09 ATR | visszakereszt 16 gyertyan belul 60%, median 12
1-5 meg meredek                          n 1375 vissza (kereszttel szemben) elobb 49% (z-1.0) | 4/16/32: -0.05/-0.22/-0.22 ATR | visszakereszt 16 gyertyan belul 51%, median 16
1-5 kilap. + lassu szemben (mint most)   n  912 vissza (kereszttel szemben) elobb 54% (z+2.4) | 4/16/32: -0.00/+0.15/+0.28 ATR | visszakereszt 16 gyertyan belul 55%, median 14
1-5   ebbol lefele kereszt               n  453 vissza (kereszttel szemben) elobb 52% (z+1.0) | 4/16/32: -0.01/+0.12/+0.18 ATR | visszakereszt 16 gyertyan belul 56%, median 14
1-5 minden lefele kereszt, lassu emelk.  n  892 vissza (kereszttel szemben) elobb 51% (z+0.5) | 4/16/32: -0.04/+0.09/+0.19 ATR | visszakereszt 16 gyertyan belul 50%, median 17
6-10 mind                                 n 1566 vissza (kereszttel szemben) elobb 50% (z+0.0) | 4/16/32: -0.07/-0.05/-0.01 ATR | visszakereszt 16 gyertyan belul 52%, median 16
6-10 kilaposodott                         n 1272 vissza (kereszttel szemben) elobb 50% (z+0.3) | 4/16/32: -0.06/-0.01/-0.05 ATR | visszakereszt 16 gyertyan belul 53%, median 16
6-10 meg meredek                          n  294 vissza (kereszttel szemben) elobb 48% (z-0.7) | 4/16/32: -0.12/-0.22/+0.13 ATR | visszakereszt 16 gyertyan belul 49%, median 17
6-10 kilap. + lassu szemben (mint most)   n  778 vissza (kereszttel szemben) elobb 50% (z+0.2) | 4/16/32: -0.09/-0.07/-0.05 ATR | visszakereszt 16 gyertyan belul 46%, median 18
6-10   ebbol lefele kereszt               n  380 vissza (kereszttel szemben) elobb 49% (z-0.5) | 4/16/32: -0.04/+0.00/+0.13 ATR | visszakereszt 16 gyertyan belul 47%, median 18
6-10 minden lefele kereszt, lassu emelk.  n  470 vissza (kereszttel szemben) elobb 49% (z-0.5) | 4/16/32: -0.04/+0.00/+0.16 ATR | visszakereszt 16 gyertyan belul 47%, median 18
1-10 mind                                 n 4301 vissza (kereszttel szemben) elobb 50% (z+0.1) | 4/16/32: -0.05/-0.08/-0.05 ATR | visszakereszt 16 gyertyan belul 54%, median 15
1-10 kilaposodott                         n 2632 vissza (kereszttel szemben) elobb 51% (z+1.1) | 4/16/32: -0.04/+0.01/+0.03 ATR | visszakereszt 16 gyertyan belul 57%, median 14
1-10 meg meredek                          n 1669 vissza (kereszttel szemben) elobb 49% (z-1.2) | 4/16/32: -0.07/-0.22/-0.16 ATR | visszakereszt 16 gyertyan belul 51%, median 16
1-10 kilap. + lassu szemben (mint most)   n 1690 vissza (kereszttel szemben) elobb 52% (z+1.9) | 4/16/32: -0.04/+0.05/+0.13 ATR | visszakereszt 16 gyertyan belul 51%, median 16
1-10   ebbol lefele kereszt               n  833 vissza (kereszttel szemben) elobb 51% (z+0.4) | 4/16/32: -0.02/+0.06/+0.16 ATR | visszakereszt 16 gyertyan belul 52%, median 16
1-10 minden lefele kereszt, lassu emelk.  n 1362 vissza (kereszttel szemben) elobb 50% (z+0.1) | 4/16/32: -0.04/+0.06/+0.18 ATR | visszakereszt 16 gyertyan belul 49%, median 17
```
