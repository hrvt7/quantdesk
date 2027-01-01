# Bukósorozat: mennyi fér bele? (2027-01-01)
Kérdés: a nyerési arányból számolt határ tartja-e magát a valódi kötéssorokon. Határ: a leghosszabb bukósorozat, amelyik 100 egymás utáni kötésben még legalább 5% eséllyel előfordul.
Adat: a lib/btref.ts mögötti 131 069 kötés (mind az 508 cella egyezik a táblával). Eredmény: 921 valódi, 100 kötéses szakaszból 39-ben (4,2%) volt hosszabb a sorozat. A határ használható. Cellánként kevés a szakasz, egy-egy cellára külön nem bizonyíték.
Ahol a nyerési arányt nem mértük, ott nem írunk számot.

## Hét aranyszabály pótlása (2027-01-01, Ádám: „Igen”)
A saját hosszú tesztjükből, díjak után, nyerő = pluszos kötés:
| szabály | kötés | nyerő | forrás |
|---|---|---|---|
| stairs 1h | 526 | 31% | 2026-12-24/own-rule/result.txt, A X2 |
| second_chance 1h | 593 | 31% | ugyanott, E X2 |
| trend_pause 4h | 142 | 39% | 2026-12-25/gold-trend-pause, 100 A újrafuttatva (a fájlban csak 2022 óta volt: 48%, 54 kötés) |
| nr7 15m | 286 | 49% | 2026-12-25/new-signals, NR7-X újrafuttatva (a fájlban csak 2022 óta: 55%, 101 kötés) |
| floor_break 1m | 185 | 31% | 2026-12-28/padlo-gyertyak/res3.txt, MIND+REGGEL, cél 4 |
| two_shift_early 15m | 614 | 39% | 2026-12-31/korai-fordulo/res.txt, K4 2R |
| ema_chase 1h | 215 | 52% | 2026-12-30/ema-20-50-balra/res.txt, M60 4ATR 3R CHASE |
Az újrafuttatás kötésszáma és átlaga egyezik a leírttal (142 / +0,371 és 286 / +0,119, +0,050).
