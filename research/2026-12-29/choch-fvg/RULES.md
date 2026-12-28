# Irányváltás (change of character) után limit a fair value gap közepén (leírva a mérés ELŐTT, 2026-12-29 00:45)
Forrás: Craig Percoco élő napja (iYpYWnkUyVI) és az Ict Fx Markhor képsor. A szemre hozott döntései (melyik pár, kihagyás, „momentum fogy") nem mérhetők; csak a kimondott szabály.
Adat: 5 perces gyertya 1 percből. BTCUSDT és ETHUSDT 2020-01 -> 2026-12-21, arany 2009-03 -> 2026-12-18. Vétel leírva, eladás tükrözve.
FORDULÓPONT: csúcs, ha a 3 előző és 3 következő gyertya csúcsánál magasabb (3 gyertyával később ismert). Alj ugyanígy.
JEL: eső szerkezet (a legutóbbi megerősített csúcs alacsonyabb az előzőnél), és egy gyertya először ZÁR e legutóbbi csúcs fölött. A törő gyertyán vagy a következőn fair value gap: a 3. gyertya alja magasabb az 1. csúcsánál.
BELÉPŐ: limit a gap közepén, a gap lezárása utáni gyertyától 24 gyertyáig (2 óra) él. Teljesül, ha az ár a limit ALÁ megy.
STOP: a letört csúcs óta mért legalacsonyabb ár. Ez 1R; legalább 0,5 ATR14. A teljesülés gyertyáján a stop számít, a cél nem.
KISZÁLLÓK: K1 fix 2R; K2 fix 4R; K4 fix 15R; K3 a videó szerint: 2R-nél stop a belépőre, 4R után a stop az utolsó megerősített forduló alá / fölé húzva, legfeljebb 15R. Lejárat 24 óra, záróáron. Egy gyertyán a stop az első. Cellánként egyszerre egy kötés.
NAPI IRÁNY: F = csak az előző napi gyertya irányába (UTC nap; a videó „daily bias"-a); N = mindkét irány.
KONTROLL (C): ugyanilyen limit bármely gapnél, ahol a középső gyertya teste >= 1 ATR14, szerkezettörés nélkül; stop az utolsó 10 gyertya alja.
KÖLTSÉG: kripto oda-vissza 0,08 % (limit be, piaci ki); arany 0,35 $ 3600 $-nál, arányosan. Eredmény R-ben.
CELLÁK: 3 piac x 4 kiszálló x 2 irány x (jel, kontroll) = 48. FŐ PRÓBA: jel + K3, F és N.
ÁTMENT: > +0,05R kötésenként, >= 100 kötés, mindkét félidő +, naponként összevont t >= 3,5, és veri a C kontrollt.

## EREDMÉNY: ELUTASÍTVA (2026-12-29 00:55)
48 cellából 0 ment át. Díjjal a jel mind a 24 cellája negatív: BTC −0,40 … −0,46 R, ETH −0,20 … −0,27 R, arany −0,13 … −0,19 R kötésenként. Fő próba (K3): BTC −0,422 / −0,408; ETH −0,247 / −0,221; arany −0,139 / −0,126 R (F / N).
A szűk stop miatt a díj a kockázat nagy része: BTC-n kötésenként kb. 0,4 R. Díj nélkül (res-dij-nelkul.txt): BTC −0,02 … −0,07; arany −0,00 … −0,06; ETH +0,01 … +0,09 R, a legjobb t = 2,4 (mérce 3,5).
Nyerő arány: 2R célnál 32–34 %, a videó szerinti kezelésnél 15–17 %, 15R célnál 11–13 %.
A szerkezettörés nem ad hozzá: a kontroll (bármely nagy testű gap, törés nélkül) mindhárom piacon jobb, mint a jel. A napi irány (F) sem javít.
Arany 2025-07 óta a K3 F cella +0,133 R: egy kiemelt időszak, nem bizonyíték.
Korlát: a szemre hozott döntések (párválasztás, kihagyott jelek, kézi stophúzás szintekhez) nincsenek benne; SOL helyett ETH; 5 perces gyertyán belül a sorrend nem ismert, ott a stop az első.
