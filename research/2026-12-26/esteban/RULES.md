# estebangoldfx, 13 arany kötés képernyőképről (2026-12-01…18): az árak és a záróidők nagyjából egyeznek a Binance XAUUSDT perces adataival (eltérés −3,5…−11,8 $, a perp más áron jár). Minden zárás 9:30–11:03 New York. Belépő szabály nem ismert, 13 kötés kevés: nincs teszt.

# 2. kör: visszafejtett szabály az öt novemberi grafikonból — futtatás ELŐTT rögzítve, 2026-12-26
A képekről: 1 perces grafikon, belépő 9:00–10:00 New York közt egy erős, szintet áttörő gyertyán; stop a gyertya mögött (1,8–4 $); cél kb. 5x a stop; a felét kb. 3x-nál kiveszi, utána a stop a belépőn („parcial + BE").
Leírás: szint = az utolsó 90 perc utolsó megerősített csúcsa/mélypontja (5-5 gyertya). Jel 9:00–10:30: az első perces záró a szinten túl, a test >= a gyertya 60 %-a és >= 1x ATR14 (1p). Belépő a következő nyitón. Stop a gyertya túlsó vége + 0,1 ATR. Napi egy kötés, zárás 12:00.
 A = csak ez. B = csak a 8:30 óta tartó elmozdulás irányába. C = csak ha az előző 60 percben előbb az ellenkező oldali korábbi szélsőt (az azt megelőző 60 percét) kiszúrta.
 Kilépés: T = teljes 5x; F = fele 3x-nál, a maradék stopja a belépőre, 5x.
Adat: XAUUSDT perces 2025-12-11…2026-12-18. Költség két szinten: FTMO 0,49 $, IC-szerű 0,20 $. Kockázat >= 1 $.
Kontroll: ellenkező irány ugyanolyan stoppal. Átment: > +0,05R, >= 100 kötés, mindkét fél pluszos, t >= 2,5, jobb a kontrollnál. Egy év adat: legfeljebb laborra elég.
Egyezés: a 22 ismert kötés napján ugyanaz-e az irány, és a belépő 10 percen belül van-e.

## Eredmény, 2. kör
```
AT FTMO n253   -79 EUR t-0.6 nyero 20% | felek -58/-99 | dij nelkul +31 | ellenkezo irany -58 | median stop 4.9$
AT IC   n253   -14 EUR t-0.1 nyero 20% | felek +4/-31 | dij nelkul +31 | ellenkezo irany +7 | median stop 4.9$
AF FTMO n253  -105 EUR t-0.9 nyero 25% | felek -124/-88 | dij nelkul +4 | ellenkezo irany -24 | median stop 4.9$
AF IC   n253   -40 EUR t-0.4 nyero 25% | felek -62/-20 | dij nelkul +4 | ellenkezo irany +41 | median stop 4.9$
BT FTMO n235    -5 EUR t-0.0 nyero 21% | felek -128/+116 | dij nelkul +101 | ellenkezo irany -149 | median stop 4.9$
BT IC   n235   +58 EUR t+0.4 nyero 21% | felek -71/+185 | dij nelkul +101 | ellenkezo irany -86 | median stop 4.9$
BF FTMO n235    +5 EUR t+0.0 nyero 28% | felek -134/+144 | dij nelkul +112 | ellenkezo irany -146 | median stop 4.9$
BF IC   n235   +68 EUR t+0.6 nyero 28% | felek -77/+212 | dij nelkul +112 | ellenkezo irany -83 | median stop 4.9$
CT FTMO n178   -60 EUR t-0.4 nyero 21% | felek +161/-285 | dij nelkul +44 | ellenkezo irany -219 | median stop 4.9$
CT IC   n178    +1 EUR t+0.0 nyero 21% | felek +215/-217 | dij nelkul +44 | ellenkezo irany -158 | median stop 4.9$
CF FTMO n178  -113 EUR t-0.8 nyero 26% | felek +26/-254 | dij nelkul -9 | ellenkezo irany -143 | median stop 4.9$
CF IC   n178   -51 EUR t-0.4 nyero 26% | felek +80/-186 | dij nelkul -9 | ellenkezo irany -82 | median stop 4.9$
A 9 / 19 11-09:mas 09:36 11-10:egyezik 09:27 11-11:egyezik 09:32 11-12:mas 09:15 11-13:nincs 11-23:egyezik 09:16 11-24:egyezik 10:05 11-25:nincs 11-27:mas 09:50 12-01:egyezik 09:00 12-02:egyezik 10:26 12-03:mas 09:00 12-04:mas 10:23 12-07:nincs 12-08:mas 09:15 12-09:egyezik 09:30 12-11:mas 09:13 12-14:egyezik 09:17 12-15:mas 09:01 12-16:egyezik 09:14 12-17:mas 09:45 12-18:mas 09:32
B 11 / 18 11-09:mas 09:36 11-10:egyezik 09:27 11-11:egyezik 09:32 11-12:egyezik 09:47 11-13:nincs 11-23:egyezik 09:16 11-24:egyezik 10:05 11-25:nincs 11-27:egyezik 10:09 12-01:egyezik 09:00 12-02:egyezik 10:26 12-03:mas 09:00 12-04:nincs 12-07:nincs 12-08:mas 09:15 12-09:egyezik 09:30 12-11:mas 09:13 12-14:egyezik 09:17 12-15:mas 09:01 12-16:egyezik 09:14 12-17:mas 09:45 12-18:mas 09:32
C 3 / 14 11-09:mas 09:36 11-10:egyezik 09:27 11-11:nincs 11-12:mas 09:15 11-13:nincs 11-23:egyezik 09:16 11-24:nincs 11-25:nincs 11-27:mas 09:50 12-01:mas 09:54 12-02:nincs 12-03:mas 09:00 12-04:mas 10:23 12-07:nincs 12-08:mas 09:15 12-09:nincs 12-11:mas 10:26 12-14:nincs 12-15:mas 09:01 12-16:mas 09:31 12-17:egyezik 09:04 12-18:mas 10:22
```
Egyik sem ment át (t legfeljebb 0,6). A legjobb leírás (B) is csak 18 napból 11-en adta az ő irányát: a szemre hozott döntését nem fogtuk meg.

# 3. kör: az október végi videó képkockái alapján — futtatás ELŐTT rögzítve, 2026-12-26
Látszik: nagy esés; visszapattanás az esés kiinduló zónájáig; a visszapattanás közben kialakult kis mélypont áttörésekor, a gyertya KÖZBEN ad el (3936,98), stop 2,45 $, cél ~10 $ (4,1x), kb. 2,3–2,6x-nál a felét zárja, stop a belépő alá.
Szabály (eladás; vétel tükrözve): az utolsó 120 percben csúcs P0 -> mélypont P1, az esés >= 6x ATR14 (1p). P1 után a visszapattanás az esés 30–85 %-át visszaveszi. M = P1 után kialakult, P1-nél magasabb utolsó megerősített (3-3) mélypont. Eladás stop-megbízással M-nél, 9:00–10:30 New York, naponta az első. Stop 1,2x ATR (>= 1 $). Zárás 12:00.
Kilépés: T = teljes 5x; F = fele 2,5x-nál, a maradék stopja a belépőn, cél 4x.
Gyertyán belüli sorrend a belépő percben: JÓ = csak akkor stop, ha a záró túl van rajta; ROSSZ = ha a gyertya bármikor elérte. Az igazság a kettő között.
Átmenet és költség mint a 2. körben (4 cella).

## Eredmény, 3. kör
```
T JO    FTMO n215  -109 EUR t-0.7 nyero 19% | felek -160/-59 | dij nelkul +52 | ellenkezo -388 | median stop 3.2$
T JO    IC   n215   -14 EUR t-0.1 nyero 19% | felek -70/+42 | dij nelkul +52 | ellenkezo -292 | median stop 3.2$
T ROSSZ FTMO n215  -440 EUR t-3.4 nyero 13% | felek -544/-337 | dij nelkul -278 | ellenkezo -388 | median stop 3.2$
T ROSSZ IC   n215  -344 EUR t-2.6 nyero 13% | felek -453/-236 | dij nelkul -278 | ellenkezo -292 | median stop 3.2$
F JO    FTMO n215  -145 EUR t-1.3 nyero 28% | felek -219/-73 | dij nelkul +16 | ellenkezo -247 | median stop 3.2$
F JO    IC   n215   -50 EUR t-0.4 nyero 28% | felek -128/+28 | dij nelkul +16 | ellenkezo -152 | median stop 3.2$
F ROSSZ FTMO n215  -479 EUR t-4.8 nyero 20% | felek -569/-390 | dij nelkul -318 | ellenkezo -247 | median stop 3.2$
F ROSSZ IC   n215  -384 EUR t-3.8 nyero 20% | felek -479/-289 | dij nelkul -318 | ellenkezo -152 | median stop 3.2$
egyezes 15 / 20 10-30 nincs | 11-09 egyezik 09:14 4129.7 | 11-10 egyezik 09:27 4057.7 | 11-11 egyezik 10:00 4021.0 | 11-12 egyezik 09:31 3908.2 | 11-13 mas 10:00 3897.8 | 11-23 egyezik 10:16 3674.7 | 11-24 egyezik 09:53 3632.7 | 11-25 egyezik 09:16 3487.9 | 11-27 egyezik 10:07 3636.8 | 12-01 egyezik 10:03 3640.4 | 12-02 mas 09:30 3654.9 | 12-03 mas 10:00 3766.9 | 12-04 nincs | 12-07 nincs | 12-08 mas 10:04 3793.7 | 12-09 egyezik 09:46 3794.0 | 12-11 mas 09:16 3728.0 | 12-14 egyezik 09:17 3706.4 | 12-15 egyezik 09:41 3687.8 | 12-16 egyezik 09:00 3647.7 | 12-17 egyezik 09:28 3674.2 | 12-18 egyezik 09:32 3642.2
okt 30: 3936.98 kornyeke [Timestamp('2026-10-30 09:07:00'), Timestamp('2026-10-30 09:08:00'), Timestamp('2026-10-30 09:11:00')] 3965.47 3902.0
```
Irányegyezés 15/20 (előtte 11/18), november 9-én a belépő perce is ugyanaz (9:14). De a szabály egy év alatt nem pluszos: a legjobb sor IC-díjjal −14 EUR. ELUTASÍTVA.
