# 4 órás BOS + premium + kínálati zóna, 15 perces CHoCH belépő – szabályok a futtatás ELŐTT (2027-01-02)
Forrás: egy Threads-poszt ábrája. Egy nyerő példa, nem adat; a homályos részeket mi rögzítjük.

Adat: /tmp/sf/{BTC,ETH,GOLD}.f64, 5 perces gyertyák (BTC/ETH 2020-01 – 2026-12-30, arany 2012-01 – 2026-12-24). 4 órás és 15 perces gyertya UTC rácson. Eladás leírva, vétel tükrözve.

4 ÓRA
1 BOS: 4 órás záró az utolsó megerősített mélypont (3 gyertya balra, 3 jobbra) alatt, az előző záró még nem.
2 LÖKÉS: H = a letört mélypont és a BOS gyertya közti legmagasabb csúcs. L = a legmélyebb pont a BOS gyertyától a zóna érintéséig (futó).
3 ZÓNA: a H gyertyája vagy az azt megelőző legfeljebb 3 gyertya közül az utolsó emelkedő gyertya mélypontjától H-ig. Ha nincs ilyen, a H gyertyája.
4 PREMIUM: a zóna alja az érintéskor legalább L és H felezőpontján van.
A helyzet a BOS zárásától 60 db 4 órás gyertyáig él; megszűnik, ha 15 perces záró H fölött van, vagy új BOS jön bármelyik irányban.

15 PERC
5 ÉRINTÉS: az első 15 perces gyertya, amelynek csúcsa eléri a zóna alját.
6 CHoCH: az érintés gyertyájától 96 gyertyán belül az első 15 perces záró az utolsó megerősített 15 perces mélypont (3-3 gyertya) alatt, az előző záró még nem. A mélypont a BOS után keletkezett.
7 BELÉPŐ: a CHoCH gyertya zárása. STOP: az érintés előtti 3 gyertyától a belépőig látott legmagasabb csúcs + 0,05 × ATR14 (15 perc). Kihagyva, ha a stoptáv < az ár 0,05 %-a.
Arany: belépő csak 8:00–22:00 (bécsi idő), kripto egész nap. Helyzetenként egy kötés, piaconként és irányonként egyszerre egy nyitva.

KILÉPÉS: fele 3R-nél, fele 5R-nél (mint a posztban), a stop nem mozog. Külön is: mind 3R, mind 5R. Stop és cél egy 5 perces gyertyában: stop. Rés a nyitón. Legfeljebb 10 nap.

VÁLTOZATOK
A FŐ: minden feltétel. B: premium nélkül. C: CHoCH nélkül, limit a zóna alján, stop H + 0,05 × ATR (premiummal). D: zóna nélkül, az első 15 perces CHoCH a BOS irányába a BOS után (mit ad hozzá a zóna).

KÖLTSÉG: BTC/ETH a belépő 0,075 %-a, arany max(0,40 $; 0,013 %). Swap nincs benne, a tartási időt kiírjuk. Érzékenység: dupla költség.

ÍTÉLET: fő cella = A, fele-fele. Átment piaconként, ha átlag > +5 € (100 € kockázatra), n >= 100, mindkét félidő +, t >= 2,5 (napi összegekből). A többi cellának t >= 3,5.
