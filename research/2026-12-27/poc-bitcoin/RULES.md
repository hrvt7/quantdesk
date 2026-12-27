# POC-visszateszt bitcoinon, VALÓDI tőzsdei forgalommal (futtatás ELŐTT rögzítve, 2026-12-27, 19:05)
Forrás: „Trade with Insiders / Nolan" videó, Ádám öt képe (15 perces, Oanda). Vétel leírva, eladás tükrözve; ATR14 a doboz végén.
Adat: Binance USDⓈ-M 5 perces gyertyák forgalommal, 2020-01 -> 2026-11; BTC (fő), és ETH, BNB, XRP, LTC, ADA, SOL, LINK, DOGE, AVAX. Idősík 5p, 15p (FŐ, a képen ez), 1ó.
1 DOBOZ: 36 gyertya, magasság <= 5 ATR, a zárók >= 60 %-a a középső 70 %-ban. (Mint ../../2026-12-26/poc-amd.)
2 KISZÚRÁS: 18 gyertyán belül >= 1 ATR-rel a doboz alja alá, legalább 1 záró alatta.
3 VISSZA: 36 gyertyán belül záró a POC fölött; közben nem zár a kiszúrással szembeni oldalon túl.
4 VISSZATESZT + REAKCIÓ: 24 gyertyán belül az ár eléri a POC-ot; az első gyertya, ami ezután zöld és a POC fölött zár: vétel a következő nyitón. Ha közben a doboz alja alatt zár, elmarad.
5 STOP: a visszateszt mélye − 0,05 ATR. CÉL 6R (a képen kb. 6,4R). Legfeljebb 200 gyertya. Stop előbb. Díj BTC 0,07 %, többi 0,1 %; kockázat >= 3x díj; piaconként egyszerre egy kötés.
POC: a doboz 5 perces gyertyáinak forgalma 40 ársávban, a gyertya tartományán egyenletesen szétosztva.
FŐ PRÓBA: BTC 15p, 6R. TÁJÉKOZTATÓ: cél 3R; cél a visszateszt előtti csúcs (>= 1R); 5p, 1ó; a kilenc másik érme; csak ha a doboz előtti 36 gyertya >= 4 ATR esés volt (a képen nagy esés van előtte).
KONTROLL: POC helyett a doboz közepe; véletlen ár a dobozban (20x); időtömeg forgalom helyett; a kiszúrás irányába kötve ugyanott.
ÁTMENT: > +0,05R, >= 100 kötés, mindkét félidő +, heti csoportos t >= 2,5 (fő) / 3 (a többi), és jobb a doboz közepénél és a véletlen ár 95 %-ánál.

## EREDMÉNY: ELUTASÍTVA (res.txt, €/1000 € kockázat)
FŐ: BTC 15p, 6R: 775 kötés, 17,4 % nyerő, díj nélkül +89, díjjal −80 (t −0,9), felek −41 / −119, 2025-től −247 (186). 3R −144, visszateszt előtti csúcsig −283. 5p −178 (1403), 1ó −79 (220).
Kilenc érme: 15p −65 (7026), 5p −205, 1ó +102 (1862, t 1,4, felek +197 / +7, 2025-től −29).
Kontroll: BTC 15p doboz közepe −236, véletlen ár −179 (95 %: −97), időtömeg forgalom helyett −39, tehát a valódi forgalom nem ad többet. Kilenc érmén a doboz közepe ugyanolyan (−77; 1ó +110).
A szoros stop miatt a díj kötésenként kb. 170 € BTC 15p-n: ez viszi el a kis előnyt.
Utólag feltűnő, nem bizonyított: BTC 1ó csak vétel +363 (110 kötés, t 1,4).
