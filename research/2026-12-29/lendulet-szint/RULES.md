# Órás lendület: hol a szint, ahol már nem zaj (2026-12-29, Ádám kérésére, a futás ELŐTT írva)
Kérdés: a mostani határ (16 óra alatt 4,8 átlagos órás gyertya, ma kb. 62 $) helyett van-e korábbi vagy másik szint, ahol a folytatásnak előnye van.
- Adat: arany 1 perces 2009–2026 (/tmp/goldm1.csv), órás gyertyák, hétvége nélkül. 2011 és 2013 hiányos.
- Mozgás: az utolsó 2, 4, 8, 16, 24 lezárt óra záróárának változása. Határ dollárban mai mozgásra átszámolva (ATR14 = 12,9 $): 20, 30, 40, 50, 62, 80, 100 $.
- Belépő: az óra zárásán, 8–20 óra között (Bécs), a mozgás irányába. Egyszerre egy kötés. Az átlépés állapot, nem esemény, mint a mostani szabálynál.
- Kilépés: stop 2 ATR, cél 4 ATR, legfeljebb 48 kereskedési óra. Egy órán belül a stop számít előbb.
- Költség: az ár 0,02 %-a kötésenként (felár és jutalék), éjszakai díj nélkül.
- Összevetés: ugyanilyen kötés minden órában, szűrő nélkül (az arany magától is emelkedett, a vételeket ehhez kell mérni).
- 70 cella. Elfogadás: legalább 100 kötés, átlag > +0,05R, mindkét időfélben (2009–2017, 2018–2026) plusz, t ≥ 3, a szomszéd határok is pluszosak, ÉS a szűrő nélküli kötésnél legalább 0,05R-rel jobb. Különben elvetve.

## Eredmény (res.txt)
Egyik cella sem felel meg (t ≥ 3 egyiknél sincs). 30–40 $-nál a folytatás a szűrő nélküli kötéshez képest alig jobb, eladásnál mínuszos.
Legközelebb: vétel 16 óra / 80 $ (208 kötés, +0,28R, t 2,84, mindkét félben plusz), vétel 8 óra / 62 $ (224, +0,27R, t 2,87). Eladás: csak 2 óra / 62 $ (53 kötés, +0,49R, t 2,53), kevés a kötés.
Utólag kiválasztott cellák 70-ből: laborba való jelöltek, nem szabályok.

## Második kérdés (a futás előtt írva): akkora esések, mint a mai (5 órán belül 50 $, 10 órán belül 75 $)
Esés = az utolsó 5, illetve 10 óra legmagasabb ára mínusz az óra zárása, az ár százalékában (50 $ = 1,4 %, 75 $ = 2,1 %). Az első ilyen óra számít, utána 48 óra szünet. Bármely napszak. Tükrözve emelkedésre is.
Mérjük: záróár 1, 4, 12, 24, 48 óra múlva; meddig megy tovább, mielőtt az esés harmadát visszaadja; ugyanaz a kötés (stop 2 ATR, cél 4 ATR, 48 óra). Leíró mérés, szabályt nem ad.

Eredmény (res-napi.txt): 10 óra alatt legalább 2,1 % esés 153-szor volt (2026-ban 34-szer). Utána 4 órával 37 %, 48 órával 46 % állt lejjebb; a kötés -0,01R. Esésnél nincs folytatás, sehol.
Emelkedésnél 5 óra / 1,4 %: 310 eset, +0,22R, t 2,89; 10 óra / 1,5 %: 410 eset, +0,20R, t 2,99; mindkét félben plusz. Az elfogadási határt (t ≥ 3) épp nem éri el, jelölt.

## JAVÍTÁS (2026-12-29 este)
Az első futás hibás volt: a /tmp/goldm1.csv New York-i helyi idő, UTC-nek olvastam, így a 8–20 órás szűrő és a hétvége kb. 5–6 órát csúszott. A fenti két "Eredmény" bekezdés számai érvénytelenek, a res.txt és a res-napi.txt már a javított futás (/tmp/goldutc.csv).
Javítva: továbbra sem felel meg semmi. 16 óra / 80 $: vétel +0,15R (276, t 1,76), eladás +0,22R (178, t 2,09). Vétel 8 óra / 62 $: +0,26R (223, t 2,71). 5 óra / 1,4 % emelkedés: +0,11R (t 1,51), már nem jelölt. 10 óra / 2,1 % esés után 4 órával 41 %, 48 órával 53 % állt lejjebb, kötés +0,04R. Az "esésnél nem működik, csak emelkedésnél" állítás visszavonva.
