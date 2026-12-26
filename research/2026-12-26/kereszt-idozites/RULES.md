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
