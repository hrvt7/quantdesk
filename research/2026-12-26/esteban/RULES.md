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
