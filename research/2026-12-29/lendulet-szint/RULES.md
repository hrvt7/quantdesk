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
