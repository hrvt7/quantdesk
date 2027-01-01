# FTMO 100k vizsga: mekkora kockázattal megy át a robot öt szabálya?

Leírva a futtatás előtt (2027-01-01 21:2x). Ez nem új kereskedési szabály, hanem kockázatszámítás a meglévő szabályokra.

## Adat
`/home/claude/ideas/reftrades.json` (dec. 22-i hosszú teszt, költséggel, R-ben, nyitási időponttal). Ebből:
arany `flag 1h`, `turtle55 1h`, `day_range 15m`, `orb 15m`, és Nasdaq `orb 15m` (QQQ). A hatodik robot-szabály (`early_range`) nincs a fájlban, kimarad.

## Számolás
- Számla 100 000 $, kockázat kötésenként a KEZDŐ tőke r %-a (0,25 / 0,5 / 0,75 / 1,0), nem nő és nem csökken.
- A kötés eredménye (R × kockázat) a nyitás prágai napjára könyvelődik, a nyitás sorrendjében. (Zárási idő nincs az adatban: közelítés.)
- Csak 8:00–22:00 (Bécs) között nyitott kötés számít.
- Két változat: A) minden jel; B) a terv korlátaival: naponta legfeljebb 3 kötés (az első három), és aznap két bukó után nincs több.
- FTMO: bukás, ha a napon belüli futó eredmény ≤ −5 000 $, vagy az egyenleg ≤ 90 000 $. 1. fázis kész: egyenleg ≥ 110 000 $ és legalább 4 kereskedési nap. 2. fázis: új 100 000 $-ról ≥ 105 000 $, ugyanígy.
- Indulás: minden hétfő 2022-10-03 és 2026-06-29 között. Fut, amíg átmegy, elbukik, vagy elfogy az adat (2026-12-18): ez utóbbi „nem dőlt el".
- Két fél külön is: indulás 2024-10-31-ig, illetve utána.

## Mit olvasok ki
Változatonként és kockázatonként: átment %, elbukott %, nem dőlt el %, az átmenők medián ideje naptári napban (1. fázis; 1.+2. fázis együtt).
Ajánlás előre rögzítve: a legnagyobb kockázat, amelynél a B változat bukási aránya MINDKÉT félben legfeljebb 10 %. Ha nincs ilyen, a legkisebb.

## Korlátok (előre)
Az indulások átfedik egymást, tehát nem függetlenek. A nyitott kötések napközbeni lebegő vesztesége nincs benne (az FTMO a tőkét nézi, nem az egyenleget), ezért a valós bukási arány ennél valamivel nagyobb. 2022–2026 az aranynak erős emelkedő időszaka volt. A dec. 22-i adat a csúszás nélküli változat.

## Kiegészítés (az első futás után, a második előtt írva, 21:3x)
Az első futás szerint a teljes −10 % a szűk keresztmetszet (legnagyobb visszaesés 30,8 R), nem a napi −5 %.
Egy lépcsős változatot nézek meg, mást nem: C) a B korlátai, és a kockázat az egyenleghez igazodik:
egyenleg > 97 000 $: 0,5 %; 94 000–97 000 $: 0,25 %; 94 000 $ alatt: 0,125 %. (Mindig a nap eleji egyenleg dönt.)
Ugyanazok a kimenetek. Ha a bukás mindkét félben ≤ 10 %, ez lesz az ajánlás a sima 0,25 % helyett, mert gyorsabb.

## 2. kiegészítés (21:4x, futtatás előtt)
Az FTMO-robotban (mt5/HRVT_FTMO.mq5) a `day_range` és az `orb` aranyon KI van kapcsolva, mert 2012–2022 között nem kerestek. Az első futás kötéseinek kétharmada ebből a kettőből jött, tehát az túl szép képet ad.
D) Ugyanaz a számolás csak a két bekapcsolt, a fájlban meglévő szabállyal: arany `flag 1h` + `turtle55 1h` (a turtle itt a 100 napos trendszűrő nélkül szerepel, mert a fájl úgy tartalmazza). Rögzített 0,25 / 0,5 / 0,75 / 1,0 % és a C lépcső, a B korlátaival. Ez lesz az irányadó a tervben; az A–C a bővebb készlet felső becslése.
