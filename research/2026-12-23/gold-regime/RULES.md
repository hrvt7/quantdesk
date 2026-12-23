Rögzítve 2026-12-23 21:00, a futtatás ELŐTT (Ádám: „melyik stratégia melyik piacon jó, és a rendszer pontosan állapítsa meg, hogy oldalazik-e”).
Szabályok (kötések saját kilépéssel, díjjal): kitörés/trend: flag 1ó, turtle55 1ó, early_range 15p, day_range 15p, orb 15p, turtle55 4ó, macd_cross 4ó. Oldalazásra való: bb_fade, rsi2, vwap_revert (15p, 1ó), bb_fade 4ó.
Piaci állapot a belépéskor, csak lezárt gyertyából, előre rögzített határokkal (nem hangolom):
 M1 ADX(14) 4 órás gyertyán: >= 25 trend, < 20 oldalazás, közte átmenet.
 M2 haladás/rángatás arány: |5 napos elmozdulás| / az órás elmozdulások összege (120 óra); felső / alsó harmad az előző 250 nap értékeihez képest = trend / oldalazás.
 M3 idegesség: utolsó 24 óra átlagos órás mozgása / az utolsó 20 napé: > 1,25 ideges, < 0,8 nyugodt.
 M4 a kötés iránya egyezik-e az 5 napos elmozdulás irányával.
Kérdés 1: jól mér-e az állapot (mennyire marad meg a következő 24 órában). Kérdés 2: szabályonként és csoportonként az átlag állapotonként, 2022-09 → 2026-12 és 2015 → 2022-09.
Szűrő csak akkor lehet, ha egy állapotban a csoport átlaga <= 0, a többi állapothoz mért különbség heti t >= 2,5, 60+ kötés van benne, és a félretett adaton ugyanaz az irány és ott is legalább t >= 1. Csoport = az 5 nyilvános szabály együtt; oldalazó csoport = bb_fade + rsi2 + vwap_revert együtt. 2 csoport × 10 állapot = 20 próba.

EREDMÉNY (2026-12-23 21:40)
1) Az állapot mérhető és tartós (ADX: trend után másnap is trend 80%, oldalazás után 70%), de NEM jelzi előre a következő 24 órát: a haladás/rángatás arány utána minden állapotban 0,21–0,25.
2) A 20 próbából szűrőnek egy sem felel meg. Öt nyilvános szabály 2022-től: trend +0,153R, átmenet +0,070R, oldalazás +0,084R; régi: −0,015 / +0,085 / +0,039R. Oldalazásban sem veszítenek, ezért a szűrő nyerő kötéseket venne el.
   5 napos irány ellen: +0,080R a +0,123R helyett, régi −0,133R a +0,074R helyett (t −2,8). Nem felel meg (az új átlag plusz), de mindkét korszakban azonos irány: az AI megkapja, tájékoztatásul.
3) Oldalazásra való szabályok (bb_fade, rsi2, vwap_revert): MINDEN állapotban mínuszosak, oldalazásban is (haladás-arány szerint −0,036R / −0,064R; ott a legkisebb a veszteség, t 2,3 / 2,4). Oldalazó piacra most nincs jó szabályunk.
Beépítve: lib/elo/state.ts, az AI-kereskedő minden döntésnél látja, és a döntés mellé naplózzuk (data.state).
