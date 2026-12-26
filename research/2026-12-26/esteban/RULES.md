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

# 4. kör: második videó (okt. 29. előtti poszt, „10:24 és még nincs belépő") — futtatás ELŐTT rögzítve, 2026-12-26
Látszik: kitörés felfelé, visszahúzódás a letört szint zónájába, vétel ~4037-en, amikor újra elindul; stop 2,51 $ (376,50 $ / 1,5 lot); +958 $-nál (6,4 $ = 2,5x) 0,51 lotot zár, 0,99 marad. Kimondja: a cél 60 %-ánál részt vesz ki -> cél ~4,2x.
Egyetlen új feltétel a 3. körhöz (Z): a lökés átlépte a lökés kezdete előtti 60 perc szélső árát, és a visszahúzódás visszaért ehhez a szinthez (0,5 ATR-en belül). Belépő 9:00–11:00.
Kilépés: T teljes 5x; F ugyanaz mint előbb. Átmenet mint előbb. Ez a 4. próba ugyanazon az egy éven, ezért t >= 3 kell.
Kiegészítés (az eredmény ismeretében, de új paraméter nélkül): a belépő perctől kötésenkénti (aggTrades) XAUUSDT adattal játsszuk le a Z jeleit, így a JÓ/ROSSZ feltevés helyett a valódi sorrend dönt. Belépő: az első kötés a szinten túl.

## Eredmény, 4. kör (Z), perces
```
T JO    FTMO n171    -0 EUR t-0.0 nyero 20% | felek -17/+17 | dij nelkul +167 | ellenkezo -308 | median stop 3.1$
T JO    IC   n171   +99 EUR t+0.5 nyero 20% | felek +74/+123 | dij nelkul +167 | ellenkezo -209 | median stop 3.1$
T ROSSZ FTMO n171  -311 EUR t-2.0 nyero 15% | felek -361/-262 | dij nelkul -144 | ellenkezo -308 | median stop 3.1$
T ROSSZ IC   n171  -212 EUR t-1.3 nyero 15% | felek -269/-156 | dij nelkul -144 | ellenkezo -209 | median stop 3.1$
F JO    FTMO n171   -37 EUR t-0.3 nyero 33% | felek -24/-49 | dij nelkul +131 | ellenkezo -259 | median stop 3.1$
F JO    IC   n171   +62 EUR t+0.5 nyero 33% | felek +67/+58 | dij nelkul +131 | ellenkezo -160 | median stop 3.1$
F ROSSZ FTMO n171  -345 EUR t-2.9 nyero 25% | felek -341/-348 | dij nelkul -178 | ellenkezo -259 | median stop 3.1$
F ROSSZ IC   n171  -246 EUR t-2.1 nyero 25% | felek -250/-242 | dij nelkul -178 | ellenkezo -160 | median stop 3.1$
egyezes 10 / 15 10-30 nincs | 11-09 mas 09:59 4127.6 | 11-10 egyezik 10:44 4054.0 | 11-11 nincs | 11-12 nincs | 11-13 mas 10:00 3897.8 | 11-23 nincs | 11-24 egyezik 09:53 3632.7 | 11-25 egyezik 09:16 3487.9 | 11-27 egyezik 10:20 3634.7 | 12-01 nincs | 12-02 mas 09:30 3654.9 | 12-03 nincs | 12-04 egyezik 10:46 3740.6 | 12-07 egyezik 10:32 3777.9 | 12-08 mas 10:04 3793.7 | 12-09 egyezik 10:53 3797.2 | 12-11 nincs | 12-14 nincs | 12-15 egyezik 10:05 3696.4 | 12-16 egyezik 10:24 3635.9 | 12-17 mas 10:49 3679.0 | 12-18 egyezik 10:38 3639.0
okt 30: 3936.98 kornyeke [Timestamp('2026-10-30 09:07:00'), Timestamp('2026-10-30 09:08:00'), Timestamp('2026-10-30 09:11:00')] 3965.47 3902.0
2026-10-19 10:18-10:32 4153.2 4157.8
2026-10-20 10:18-10:32 4142.7 4162.6
2026-10-21 10:18-10:32 4133.9 4142.8
2026-10-22 10:18-10:32 4055.4 4063.8
2026-10-23 10:18-10:32 3985.0 4008.2
2026-10-26 10:18-10:32 4016.1 4024.5
2026-10-27 10:18-10:32 4041.2 4054.1
2026-10-28 10:18-10:32 4049.4 4056.8
2026-10-29 10:18-10:32 4030.4 4038.1
szabaly 2026-10-19 09:16 eladas 4169.0
szabaly 2026-10-20 10:08 vetel 4137.4
szabaly 2026-10-21 10:40 eladas 4136.8
szabaly 2026-10-22 09:11 vetel 4092.0
szabaly 2026-10-28 09:00 vetel 4062.6
szabaly 2026-10-29 09:19 eladas 4031.9
```
Z kötésenkénti adattal:
```
nap 171 hianyzik 0
T FTMO n171   -46 EUR t-0.3 nyero 20% | felek -107/+14 | dij nelkul +121
T IC   n171   +53 EUR t+0.3 nyero 20% | felek -15/+120 | dij nelkul +121
F FTMO n171  -131 EUR t-1.0 nyero 31% | felek -185/-78 | dij nelkul +36
F IC   n171   -32 EUR t-0.2 nyero 31% | felek -94/+28 | dij nelkul +36
```
Nem ment át.

# 5. kör: „a vám" (harmadik videó, okt. 22. előtti poszt) — futtatás ELŐTT rögzítve, 2026-12-26
Látszik: a kis csúcsot először csak kanóccal töri át és visszazár (ezt hívja vámnak), utána visszahúzódik, és a második, erős gyertyán vesz, ott, ahol az első kanóc vége volt. Stop 2,86 $ (429 $), +1284 $-nál (3x) még teljes a méret. Az okt. 30-i videóban is volt előtte kanócos beszúrás a dobozon át.
Szabály: 3. kör feltételei, de az M szint ELSŐ áttörése csak akkor számít vámnak, ha a gyertya visszazár a szint mögé; belépő a vám-kanóc végének áttörésekor, 15 percen belül. Ha az első áttörés záróval történik, nincs kötés azon a szinten. 9:00–11:00, naponta az első, stop 1,2x ATR (>= 1 $), zárás 12:00. Sorok: P (így), PZ (a Z feltétellel is). Kilépés T és F mint előbb. Kötésenkénti adaton. Kontroll: ellenkező irány.
Ötödik próba ugyanazon az éven: t >= 3 kell.

## Eredmény, 5. kör („vám"), kötésenkénti adaton
```
P  T FTMO n164  -292 EUR t-1.8 nyero 15% | felek -447/-137 | dij nelkul -142 | ellenkezo -408
P  T IC   n164  -203 EUR t-1.2 nyero 15% | felek -363/-43 | dij nelkul -142 | ellenkezo -319
P  F FTMO n164  -252 EUR t-2.0 nyero 26% | felek -444/-61 | dij nelkul -102 | ellenkezo -193
P  F IC   n164  -163 EUR t-1.3 nyero 26% | felek -360/+33 | dij nelkul -102 | ellenkezo -104
P egyezes 15 / 16 11-10 egyezik 10:24 | 11-11 egyezik 10:03 | 11-12 egyezik 09:32 | 11-23 egyezik 10:18 | 11-24 egyezik 09:54 | 11-25 egyezik 09:25 | 11-27 egyezik 10:09 | 12-01 egyezik 10:04 | 12-02 mas 09:33 | 12-04 egyezik 10:48 | 12-09 egyezik 09:47 | 12-11 egyezik 10:16 | 12-15 egyezik 10:21 | 12-16 egyezik 09:11 | 12-17 egyezik 09:57 | 12-18 egyezik 09:38
PZ T FTMO n93  -213 EUR t-0.9 nyero 16% | felek -263/-165 | dij nelkul -58 | ellenkezo -304
PZ T IC   n93  -121 EUR t-0.5 nyero 16% | felek -181/-63 | dij nelkul -58 | ellenkezo -212
PZ F FTMO n93  -205 EUR t-1.2 nyero 27% | felek -241/-169 | dij nelkul -49 | ellenkezo -139
PZ F IC   n93  -113 EUR t-0.6 nyero 27% | felek -159/-68 | dij nelkul -49 | ellenkezo -47
PZ egyezes 7 / 8 11-24 egyezik 09:54 | 11-25 egyezik 09:25 | 12-02 mas 09:33 | 12-04 egyezik 10:48 | 12-09 egyezik 10:55 | 12-15 egyezik 10:21 | 12-16 egyezik 10:25 | 12-18 egyezik 10:39

real	1m6.158s
user	1m12.685s
sys	0m3.339s
```
Napról napra az ő kötéseivel:
```
nap    irany ido   szabaly ar  stop$  R teljes  R reszzaras  |  o: $/uncia
11-09 nincs jel | 3.195
11-10 E 10:24 4055.0 2.1 -1.10 -1.10 | 12.285
11-11 E 10:03 4020.6 2.2 -1.09 -1.09 | 8.455
11-12 E 09:32 3907.4 3.9 +4.95 +3.20 | 7.955
11-13 nincs jel | 3.385
11-23 V 10:18 3675.0 5.8 -1.04 -1.04 | 8.09
11-24 E 09:54 3631.3 3.8 +4.95 +3.20 | 16.455
11-25 E 09:25 3482.7 3.9 -1.05 -1.05 | 6.44
11-27 E 10:09 3635.7 4.5 -1.04 -1.04 | 10.57
12-01 E 10:04 3639.9 4.8 +4.96 +3.21 | 9.77
12-02 V 09:33 3655.2 2.7 -1.07 -1.07 | 6.255
12-03 nincs jel | 8.38
12-04 V 10:48 3740.7 3.6 +4.94 +3.19 | 6.915
12-07 nincs jel | 10.385
12-08 nincs jel | 6.62
12-09 V 09:47 3795.8 4.0 +4.95 +3.20 | -3.05
12-11 E 10:16 3691.8 5.4 -1.04 -1.04 | 13.01
12-14 nincs jel | 7.275
12-15 E 10:21 3697.9 3.5 -1.06 -1.06 | -2.26
12-16 E 09:11 3644.7 3.2 -1.07 -1.07 | 8.86
12-17 E 09:57 3677.1 3.3 -1.06 +1.19 | 2.85
12-18 E 09:38 3641.3 4.1 -1.05 -1.05 | -4.14
az o napjain 16 T +817 F +411 EUR | a tobbi napon 148 T -313 F -225
            T           F      
        count  mean count  mean
ho                             
2025-12     9 -0.69     9 -0.88
2026-01    13  0.77    13  0.41
2026-02    12 -0.56    12 -0.70
2026-03    13 -0.58    13 -0.21
2026-04    12 -0.57    12 -0.34
2026-05    15 -0.27    15 -0.20
2026-06    13 -0.14    13 -0.41
2026-07    18 -0.07    18  0.38
2026-08    12  0.18    12  0.00
2026-09    11 -1.07    11 -0.66
2026-10    13 -0.38    13 -0.26
2026-11    14 -0.21    14 -0.16
2026-12     9  0.94     9  0.61
sima viszonyitas: a 8:00-9:30 kozti irany egyezik 17 / 22
utolag: a 9:00-11:00 kozti elmozdulas iranya egyezik 15 / 22
```
Irány 15/16 egyezik (de a 8:00–9:30 közti mozgás iránya is 17/22). Az ő napjain +817 EUR (16 kötés), a többi 148 napon −313 EUR. Egész évben −203 EUR IC-díjjal. ELUTASÍTVA. Ő szinte minden nap köt, tehát nem a napok kihagyása a különbség.

# 6. kör: ugyanaz a „vám" szabály bitcoinon — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „És bitcoinon?")
Semmi sem változik (P szabály, stop 1,2x ATR, cél 5x / fele 2,5x-nál + belépő + 4x). Adat: BTCUSDT és ellenőrzésnek ETHUSDT perces, 2020-tól. Gyertya: 1p (mint aranyon), 5p és 15p. Időszak: NY 9:00–11:00, naponta az első; illetve bármikor (egyszerre egy kötés). Tartás legfeljebb 180 gyertya. A belépő utáni sorrendet mindig perces gyertya dönti el, egy percen belül stop előbb; a belépő percben csak akkor stop, ha a záró túl van rajta (kedvező).
Költség oda-vissza 0,065 % (FTMO jutalék) + 1 $ spread; ETH 0,065 % + 0,02 %. Átment: > +0,05R, >= 100 kötés, mindkét fél pluszos, t >= 3, ETH-n is pluszos.

## Eredmény, 6. kör, BTC és ETH
```
adat 2020-01-01 00:00:00+00:00 2026-12-22 23:59:00+00:00 3669120
BTC  1p NY   T n  975 dijjal  -550 EUR t-7.3 | dij nelkul  +98 t+1.3 nyero 18% felek -24/+236 | dij/kockazat 53% stop 0.13%
BTC  1p NY   F n  975 dijjal  -496 EUR t-8.8 | dij nelkul +151 t+2.7 nyero 33% felek +70/+243 | dij/kockazat 53% stop 0.13%
BTC  1p mind T n20715 dijjal  -826 EUR t-47.6 | dij nelkul +205 t+12.3 nyero 20% felek +153/+270 | dij/kockazat 80% stop 0.09%
BTC  1p mind F n20715 dijjal  -836 EUR t-63.1 | dij nelkul +195 t+15.9 nyero 34% felek +143/+261 | dij/kockazat 80% stop 0.09%
BTC  5p NY   T n  294 dijjal  -345 EUR t-2.8 | dij nelkul  -74 t-0.6 nyero 16% felek -188/+20 | dij/kockazat 24% stop 0.28%
BTC  5p NY   F n  294 dijjal  -352 EUR t-3.8 | dij nelkul  -82 t-0.9 nyero 27% felek -141/-33 | dij/kockazat 24% stop 0.28%
BTC  5p mind T n 5270 dijjal  -407 EUR t-13.0 | dij nelkul  +30 t+1.0 nyero 17% felek -7/+70 | dij/kockazat 35% stop 0.19%
BTC  5p mind F n 5270 dijjal  -418 EUR t-17.8 | dij nelkul  +19 t+0.8 nyero 29% felek -14/+55 | dij/kockazat 35% stop 0.19%
BTC 15p NY   T n  108 dijjal  -156 EUR t-0.7 | dij nelkul  +24 t+0.1 nyero 18% felek +88/-36 | dij/kockazat 17% stop 0.40%
BTC 15p NY   F n  108 dijjal  -321 EUR t-2.1 | dij nelkul -141 t-0.9 nyero 25% felek -87/-192 | dij/kockazat 17% stop 0.40%
BTC 15p mind T n 1714 dijjal  -236 EUR t-4.3 | dij nelkul   +0 t+0.0 nyero 17% felek -38/+43 | dij/kockazat 19% stop 0.35%
BTC 15p mind F n 1714 dijjal  -227 EUR t-5.6 | dij nelkul   +9 t+0.2 nyero 29% felek -35/+58 | dij/kockazat 19% stop 0.35%
ETH  1p NY   T n 1007 dijjal  -461 EUR t-6.2 | dij nelkul +140 t+1.9 nyero 19% felek +118/+163 | dij/kockazat 53% stop 0.16%
ETH  1p NY   F n 1007 dijjal  -467 EUR t-8.4 | dij nelkul +134 t+2.5 nyero 33% felek +122/+146 | dij/kockazat 53% stop 0.16%
ETH  1p mind T n22654 dijjal  -787 EUR t-47.0 | dij nelkul +162 t+10.3 nyero 19% felek +132/+194 | dij/kockazat 76% stop 0.11%
ETH  1p mind F n22654 dijjal  -794 EUR t-61.3 | dij nelkul +155 t+13.3 nyero 33% felek +135/+176 | dij/kockazat 76% stop 0.11%
ETH  5p NY   T n  297 dijjal  -159 EUR t-1.2 | dij nelkul +113 t+0.8 nyero 19% felek +160/+65 | dij/kockazat 23% stop 0.37%
ETH  5p NY   F n  297 dijjal  -191 EUR t-2.0 | dij nelkul  +81 t+0.8 nyero 31% felek +177/-17 | dij/kockazat 23% stop 0.37%
ETH  5p mind T n 5384 dijjal  -324 EUR t-10.3 | dij nelkul  +77 t+2.4 nyero 18% felek +26/+127 | dij/kockazat 33% stop 0.25%
ETH  5p mind F n 5384 dijjal  -340 EUR t-14.6 | dij nelkul  +61 t+2.6 nyero 30% felek +35/+86 | dij/kockazat 33% stop 0.25%
ETH 15p NY   T n  125 dijjal    -6 EUR t-0.0 | dij nelkul +167 t+0.8 nyero 20% felek +294/+79 | dij/kockazat 15% stop 0.55%
ETH 15p NY   F n  125 dijjal  -101 EUR t-0.7 | dij nelkul  +72 t+0.5 nyero 32% felek -25/+139 | dij/kockazat 15% stop 0.55%
ETH 15p mind T n 1781 dijjal   -94 EUR t-1.7 | dij nelkul +115 t+2.1 nyero 19% felek +153/+75 | dij/kockazat 18% stop 0.48%
ETH 15p mind F n 1781 dijjal  -130 EUR t-3.2 | dij nelkul  +79 t+1.9 nyero 31% felek +116/+40 | dij/kockazat 18% stop 0.48%
```
Díjjal mind a 24 sor mínusz. A perces díj nélküli plusz a kedvező belépőperc-feltevést is tartalmazza, 5 és 15 percen BTC-n eltűnik. ELUTASÍTVA.

# 7. kör: másik olvasat, reggeli irány + beszúrás a 14:30-as hírek után — futtatás ELŐTT rögzítve, 2026-12-26 (hívásban elmondva)
1. Irány: a londoni nyitás (3:00 New York) és 8:30 közti elmozdulás iránya.
2. 8:30 után az ár beszúr a reggeli sáv iránnyal szembeni széle mögé (vételnél a mélypont alá), és a gyertya visszazár a sávba. Sáv: RÖVID = 7:00–8:30, HOSSZÚ = 3:00–8:30.
3. Belépő a következő nyitón, 10:30-ig, naponta az első. Stop a beszúrás vége mögött 0,1 ATR (>= 1 $ perces, >= 2x díj 15 perces adaton). Cél: a sáv másik széle. Csak ha a cél >= 1x a kockázat. Zárás 12:00.
Kontroll: ugyanaz, de a reggeli irány ELLEN (a sáv másik szélén, ellenkező kötés).
Adat: 15 perces arany 2012–2026 (döntő), perces XAUUSDT egy év (tájékoztató). Költség 0,49 $ / 0,013 % és IC-szerű 0,20 $. Gyertyán belül stop előbb.
Átment: 15 percen > +0,05R FTMO-díjjal, >= 100 kötés, mindkét fél pluszos, t >= 2,5, jobb a kontrollnál.

## Eredmény, 7. kör
```
15p 14e ROVID  irany n 1001 FTMO  -302 EUR t-6.2 | IC  -136 | dij nelkul  -22 t-0.4 | nyero 33% cel/stop 2.2 | felek -387/-195
15p 14e ROVID  ellen n 1331 FTMO  -207 EUR t-4.4 | IC   -54 | dij nelkul  +51 t+1.1 | nyero 34% cel/stop 2.1 | felek -246/-165
15p 14e HOSSZU irany n  710 FTMO  -319 EUR t-5.9 | IC  -183 | dij nelkul  -89 t-1.7 | nyero 31% cel/stop 2.8 | felek -334/-303
15p 14e HOSSZU ellen n 1536 FTMO  -201 EUR t-4.3 | IC   -65 | dij nelkul  +27 t+0.6 | nyero 33% cel/stop 3.1 | felek -217/-183
perces  ROVID  irany n  113 FTMO  +556 EUR t+1.4 | IC  +676 | dij nelkul +741 t+1.9 | nyero 29% cel/stop 4.2 | felek +1286/-136
   az o napjain jel: 7 / 22, azonos irany 2
perces  ROVID  ellen n  144 FTMO  -192 EUR t-0.8 | IC   -68 | dij nelkul   -3 t-0.0 | nyero 16% cel/stop 4.7 | felek -99/-302
perces  HOSSZU irany n   66 FTMO   -70 EUR t-0.2 | IC   +21 | dij nelkul  +70 t+0.2 | nyero 23% cel/stop 4.9 | felek -235/+153
   az o napjain jel: 5 / 22, azonos irany 1
perces  HOSSZU ellen n  144 FTMO   -37 EUR t-0.1 | IC   +68 | dij nelkul +125 t+0.4 | nyero 19% cel/stop 6.2 | felek +55/-127
   a reggeli irany (3:00-8:30) egyezik vele 13 / 22
```
Nem ment át: 14 év 15 perces adaton −302 / −319 EUR. Rá sem hasonlít: a reggeli irány 22 napból 13-szor az övé, a jel 7 közös napból 2-szer. ELUTASÍTVA.

# Hitelesség-ellenőrzés (nem szabály): 22 dátumozott kötés kötésenkénti adattal
```
szamtan: elteres a kiirt nyeresegtol
 legnagyobb 9.276845958083868e-11 $
11-09 16:32:27 V zarokori ar 4127.8 | belepo 4122.4 atlag kilepo 4125.6 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 4128.8 elerheto: igen | grafikonos bazis 1.2..2.9 | nyers elteres 4.2
11-10 16:38:35 E zarokori ar 4041.4 | belepo 4057.4 atlag kilepo 4045.1 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 4032.8 elerheto: NEM | grafikonos bazis 7.1..14.2 | nyers elteres 7.0
11-11 16:35:42 E zarokori ar 4020.5 | belepo 4030.4 atlag kilepo 4021.9 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 4013.5 elerheto: NEM | grafikonos bazis 6.2..7.8 | nyers elteres 5.5
11-12 17:47:25 E zarokori ar 3871.3 | belepo 3873.9 atlag kilepo 3866.0 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3858.0 elerheto: igen | grafikonos bazis 7.4..11.7 | nyers elteres 14.8
11-13 17:03:29 V zarokori ar 3888.9 | belepo 3890.3 atlag kilepo 3893.7 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3897.1 elerheto: igen | grafikonos bazis 5.6..8.9 | nyers elteres 2.4
11-23 16:35:15 V zarokori ar 3674.2 | belepo 3672.6 atlag kilepo 3680.7 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3688.8 elerheto: igen | grafikonos bazis None | nyers elteres -0.9
11-24 17:17:58 E zarokori ar 3584.5 | belepo 3603.5 atlag kilepo 3587.1 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3570.6 elerheto: NEM | grafikonos bazis None | nyers elteres 2.9
11-25 16:59:40 E zarokori ar 3473.5 | belepo 3472.3 atlag kilepo 3465.8 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3459.4 elerheto: igen | grafikonos bazis None | nyers elteres 13.2
11-27 17:12:09 E zarokori ar 3628.4 | belepo 3639.4 atlag kilepo 3628.9 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3618.3 elerheto: NEM | grafikonos bazis None | nyers elteres 5.1
12-01 16:32:40 E zarokori ar 3631.2 | belepo 3640.3 atlag kilepo 3630.5 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3620.7 elerheto: NEM | grafikonos bazis None | nyers elteres 6.2
12-02 16:47:40 E zarokori ar 3658.5 | belepo 3658.3 atlag kilepo 3652.1 | belepon zart maradek | belepoar jart elotte: igen | felkilepo 3645.8 elerheto: igen | grafikonos bazis None | nyers elteres 11.9
12-03 16:33:54 V zarokori ar 3760.5 | belepo 3747.9 atlag kilepo 3756.3 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3764.6 elerheto: igen | grafikonos bazis None | nyers elteres 9.8
12-04 17:00:30 V zarokori ar 3723.0 | belepo 3719.0 atlag kilepo 3725.9 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3732.8 elerheto: igen | grafikonos bazis None | nyers elteres 2.5
12-07 16:57:18 V zarokori ar 3782.9 | belepo 3773.1 atlag kilepo 3783.4 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3793.8 elerheto: NEM | grafikonos bazis None | nyers elteres 4.9
12-08 16:52:33 E zarokori ar 3783.7 | belepo 3785.7 atlag kilepo 3779.0 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3772.4 elerheto: igen | grafikonos bazis None | nyers elteres 10.2
12-09 17:19:57 V zarokori ar 3805.2 | belepo 3809.5 atlag kilepo 3806.4 | stop | belepoar jart elotte: igen | felkilepo 3803.4 elerheto: igen | grafikonos bazis None | nyers elteres 4.3
12-11 16:43:21 E zarokori ar 3712.9 | belepo 3728.6 atlag kilepo 3715.6 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3702.6 elerheto: NEM | grafikonos bazis None | nyers elteres 2.8
12-14 16:35:43 E zarokori ar 3689.1 | belepo 3698.7 atlag kilepo 3691.4 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3684.1 elerheto: NEM | grafikonos bazis None | nyers elteres 3.3
12-15 17:44:54 E zarokori ar 3692.4 | belepo 3690.5 atlag kilepo 3692.8 | stop | belepoar jart elotte: igen | felkilepo 3695.0 elerheto: igen | grafikonos bazis None | nyers elteres 5.2
12-16 17:11:16 E zarokori ar 3631.2 | belepo 3640.3 atlag kilepo 3631.4 | celon/kezzel zart | belepoar jart elotte: igen | felkilepo 3622.6 elerheto: NEM | grafikonos bazis None | nyers elteres 5.3
12-17 17:11:00 E zarokori ar 3670.8 | belepo 3670.4 atlag kilepo 3667.6 | belepon zart maradek | belepoar jart elotte: igen | felkilepo 3664.7 elerheto: igen | grafikonos bazis None | nyers elteres 8.8
12-18 18:02:38 E zarokori ar 3643.0 | belepo 3638.1 atlag kilepo 3642.3 | stop | belepoar jart elotte: igen | felkilepo 3646.4 elerheto: igen | grafikonos bazis None | nyers elteres 6.3
```
Mind a 22 belépőár előfordult a zárás előtti órákban, a három stop és a teljes célos zárások ára is illik (bázis kb. 3–6 $). A számtan pontos, a számla minden napból ~177–183 ezer $. Nem bizonyítja, hogy valódi pénz, és hogy teljes a lista: nov. 16–20. hiányzik.

# 8. kör: nagyobb idősíkos irány + „vám", MÁS IDŐSZAKON — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „a másik izén csináljuk", „Egy óráson, 4 óráson")
Adat: HistData XAUUSD perces, 2012–2025-11 (github tiumbj/M1_XAUUSD), a korábbi körök egyikében sem volt benne. Egyezést ellenőrizni a meglévő 15 perces arannyal és a Binance-szal.
Irány: a 15p / 1ó / 4ó gyertyán az utolsó szerkezettörés iránya (záró az utolsó megerősített 3-3-as csúcs fölött = fel, mélypont alatt = le), csak lezárt gyertyából.
Belépők (New York 9:00–11:00, naponta az első):
 P = az 5. kör „vám" szabálya változatlanul, csak az irányba.
 S = Claude hívásban mondott olvasata: vételnél az ár beszúr az utolsó 60 perc utolsó megerősített (3-3) mélypontja alá és ugyanaz a gyertya visszazár fölé; belépő a következő nyitón, stop a beszúrás alatt 0,1 ATR; csak az irányba.
Külön: ugyanez a két minta (irányszűrő nélkül) 1 órás és 4 órás gyertyákon, bármely órában, egyszerre egy kötés, tartás max 180 gyertya.
Stop legalább 0,03 % (perces). P: 1,2x ATR. Kilépés T: 5x; F: fele 2,5x-nál, stop a belépőre, 4x. Napon belül 12:00-ig. Költség: FTMO 0,013 %, IC-szerű 0,0055 %. Gyertyán belül stop előbb; P belépő percében JÓ és ROSSZ feltevés is.
Átment: > +0,05R FTMO-díjjal, >= 100 kötés, mindkét fél pluszos, t >= 3.
Javítás futtatás közben: a HistData-fájl órája New York-i helyi idő (nyári időszámítással), nem fix EST; így futtatva újra. Évek: 2009, 2010, 2012, 2014–2025-11.

## Eredmény, 8. kör, 15 érintetlen év
```
adat 2009-03-15 21:00:00+00:00 2025-12-31 21:57:00+00:00 5173095
elteres a 15 perces zarotol, eltolas -4 gyertya: median 2.13 $ n 74579
elteres a 15 perces zarotol, eltolas 0 gyertya: median 0.14 $ n 74579
elteres a 15 perces zarotol, eltolas 4 gyertya: median 1.88 $ n 74579
P irany nincs  T n 2002 FTMO    -4 t-0.1 | IC  +148 t+2.8 (ROSSZ   +39) | dij nelkul +260 t+4.9 nyero 23% | felek FTMO +22/-28 IC +184/+115 | stop 0.052%
P irany nincs  F n 2002 FTMO   -45 t-1.1 | IC  +107 t+2.7 (ROSSZ    +4) | dij nelkul +218 t+5.5 nyero 34% | felek FTMO -27/-63 IC +135/+80 | stop 0.052%
      evenkent IC T: 2009:+216 2010:+187 2012:+42 2014:+323 2015:+70 2016:+344 2017:+58 2018:+164 2019:+140 2020:+31 2021:-135 2022:+252 2023:+388 2024:+229 2025:+19
P irany 15p    T n 1575 FTMO   -48 t-0.8 | IC  +102 t+1.7 (ROSSZ   -14) | dij nelkul +213 t+3.6 nyero 22% | felek FTMO -75/-25 IC +86/+116 | stop 0.053%
P irany 15p    F n 1575 FTMO   -58 t-1.3 | IC   +93 t+2.1 (ROSSZ   -16) | dij nelkul +203 t+4.5 nyero 33% | felek FTMO -47/-67 IC +114/+74 | stop 0.053%
      evenkent IC T: 2009:+110 2010:+421 2012:-65 2014:+194 2015:-87 2016:+114 2017:-12 2018:+122 2019:+119 2020:+90 2021:-177 2022:+230 2023:+387 2024:+198 2025:+54
P irany 1o     T n 1237 FTMO   -75 t-1.1 | IC   +75 t+1.1 (ROSSZ   -22) | dij nelkul +185 t+2.8 nyero 21% | felek FTMO -124/-30 IC +35/+111 | stop 0.053%
P irany 1o     F n 1237 FTMO   -71 t-1.4 | IC   +79 t+1.6 (ROSSZ   -21) | dij nelkul +188 t+3.8 nyero 33% | felek FTMO -96/-48 IC +63/+92 | stop 0.053%
      evenkent IC T: 2009:-100 2010:+263 2012:-61 2014:+40 2015:-46 2016:+303 2017:-307 2018:+282 2019:+328 2020:+52 2021:-237 2022:+34 2023:+417 2024:+394 2025:-179
P irany 4o     T n 1110 FTMO   -31 t-0.4 | IC  +122 t+1.7 (ROSSZ   +12) | dij nelkul +234 t+3.3 nyero 22% | felek FTMO +21/-80 IC +184/+62 | stop 0.052%
P irany 4o     F n 1110 FTMO   -47 t-0.9 | IC  +106 t+2.0 (ROSSZ    -5) | dij nelkul +218 t+4.1 nyero 34% | felek FTMO -16/-77 IC +148/+65 | stop 0.052%
      evenkent IC T: 2009:-95 2010:-98 2012:-28 2014:+470 2015:+185 2016:+91 2017:+235 2018:+360 2019:+208 2020:+58 2021:-340 2022:+161 2023:+223 2024:+381 2025:-2
S irany nincs  T n 3745 FTMO  -339 t-9.3 | IC  -138 t-3.8 (ROSSZ  -138) | dij nelkul   +9 t+0.2 nyero 17% | felek FTMO -335/-343 IC -133/-144 | stop 0.031%
S irany nincs  F n 3745 FTMO  -335 t-12.2 | IC  -134 t-4.9 (ROSSZ  -134) | dij nelkul  +13 t+0.5 nyero 29% | felek FTMO -302/-367 IC -100/-168 | stop 0.031%
S irany 15p    T n 3375 FTMO  -315 t-8.2 | IC  -111 t-2.9 (ROSSZ  -111) | dij nelkul  +39 t+1.0 nyero 18% | felek FTMO -301/-329 IC -94/-128 | stop 0.030%
S irany 15p    F n 3375 FTMO  -315 t-10.8 | IC  -110 t-3.8 (ROSSZ  -110) | dij nelkul  +40 t+1.4 nyero 30% | felek FTMO -267/-362 IC -59/-160 | stop 0.030%
S irany 1o     T n 3346 FTMO  -326 t-8.4 | IC  -123 t-3.2 (ROSSZ  -123) | dij nelkul  +27 t+0.7 nyero 18% | felek FTMO -298/-353 IC -90/-153 | stop 0.030%
S irany 1o     F n 3346 FTMO  -316 t-10.8 | IC  -113 t-3.9 (ROSSZ  -113) | dij nelkul  +37 t+1.3 nyero 29% | felek FTMO -265/-365 IC -58/-165 | stop 0.030%
S irany 4o     T n 3345 FTMO  -251 t-6.3 | IC   -48 t-1.2 (ROSSZ   -48) | dij nelkul +100 t+2.5 nyero 19% | felek FTMO -171/-327 IC +35/-128 | stop 0.030%
S irany 4o     F n 3345 FTMO  -276 t-9.3 | IC   -74 t-2.5 (ROSSZ   -74) | dij nelkul  +75 t+2.5 nyero 30% | felek FTMO -222/-327 IC -16/-128 | stop 0.030%
P 1h gyertya   T n  621 FTMO  +101 t+1.1 | IC  +133 t+1.4 (ROSSZ  +114) | dij nelkul +157 t+1.6 nyero 19% | felek FTMO +233/-16 IC +265/+16 | stop 0.249%
P 1h gyertya   F n  621 FTMO   +29 t+0.4 | IC   +61 t+0.9 (ROSSZ   +36) | dij nelkul  +84 t+1.2 nyero 31% | felek FTMO +160/-88 IC +192/-56 | stop 0.249%
S 1h gyertya   T n 2597 FTMO   -80 t-1.8 | IC   -25 t-0.6 (ROSSZ   -25) | dij nelkul  +14 t+0.3 nyero 18% | felek FTMO -120/-38 IC -67/+17 | stop 0.170%
S 1h gyertya   F n 2597 FTMO  -103 t-3.1 | IC   -48 t-1.5 (ROSSZ   -48) | dij nelkul   -9 t-0.3 nyero 29% | felek FTMO -93/-112 IC -40/-57 | stop 0.170%
P 4h gyertya   T n  159 FTMO  -177 t-1.0 | IC  -163 t-1.0 (ROSSZ  -163) | dij nelkul -152 t-0.9 nyero 14% | felek FTMO +93/-374 IC +108/-360 | stop 0.522%
P 4h gyertya   F n  159 FTMO  -147 t-1.2 | IC  -133 t-1.1 (ROSSZ  -133) | dij nelkul -122 t-1.0 nyero 27% | felek FTMO +22/-271 IC +37/-256 | stop 0.522%
S 4h gyertya   T n  674 FTMO   -60 t-0.7 | IC   -36 t-0.4 (ROSSZ   -36) | dij nelkul  -18 t-0.2 nyero 17% | felek FTMO -61/-59 IC -36/-35 | stop 0.377%
S 4h gyertya   F n  674 FTMO   -19 t-0.3 | IC    +6 t+0.1 (ROSSZ    +6) | dij nelkul  +24 t+0.4 nyero 30% | felek FTMO +46/-87 IC +71/-63 | stop 0.377%
```
A változatlan „vám" szabály (P, szűrő nélkül) díj nélkül 2002 kötésen +260 EUR kedvező, kb. +151 EUR kedvezőtlen belépőperccel; IC-szerű díjjal +148 / +39, 15 évből 14 pluszos (kedvező); FTMO-díjjal −4. Az átmenet feltétele (FTMO-díjjal > +50) NEM teljesül. A nagyobb idősíkos irányszűrő (15p, 1ó, 4ó) nem javít. Az S olvasat elbukik. 1 órás gyertyán P +101 EUR, t 1,1, a második fél −16; 4 órán mínusz.
Nullszaldós teljes költség mai árnál: kb. 0,30–0,51 $/uncia (díj + spread + csúszás). A valódi csúszást nem mértük.

## Labor, 2026-12-26 (Ádám: „Ja, hát akkor ja.")
`lib/toll.ts`, kulcs `toll_break`: a P szabály változatlanul, F kilépéssel (fele 2,5x, stop a belépőre, a többi 4x), arany, tizedkockázat, csak mérés. 266 napon ugyanaz a jel, mint a `toll.py.txt`-ben.
A labor a spreaden és a jutalékon felül csúszást is levon (kb. 0,37 $/uncia összesen, a stop kb. 19 %-a), ezért a várható átlag a 15 év alapján kb. −0,08R és +0,03R között van. A cél a valódi szórás és a belépőpercek mérése, nem a bizonyítás.
Ismert eltérés: a belépő perc maradékát a kezelő nem nézi; ha abban a percben a stop ára is előfordult, a kötés megjegyzése jelzi. Áttekintés 60 lezárt kötés után.

# 9. kör — minden jel, nem csak a napi első — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „a laborba köthessen többet is, hogyha van jel")
A P szabály változatlan (1.2 ATR stop, F: fele 2,5x, stop a belépőre, a többi 4x), 15 év aranyon. Egyszerre több kötés is lehet, a két irány független.
A) 9–11 New York, zárás délben: a nap első jele / a további jelek külön. B) ugyanaz a jel 2–9 és 11–16 óra között New Yorkban, zárás 3 óra múlva, legkésőbb 16:50.
A 9 óra előtti és 11 utáni kötés új ablak, nem az eredeti szabály. Laborba az kerül, ami mér: a napi első marad külön kulcson; a további jelek külön kulcson. Más napszak csak akkor, ha díj nélkül legalább +0,10R (t >= 3).

```
napok 3745 jel naponta 0.77 max egy nap 5
P 9-11 elso    T n 2002 FTMO    -4 t-0.1 | IC  +148 t+2.8 (ROSSZ   +39) | dij nelkul +260 t+4.9 nyero 23% | felek FTMO +22/-28 IC +184/+115 | stop 0.052%
P 9-11 elso    F n 2002 FTMO   -45 t-1.1 | IC  +107 t+2.7 (ROSSZ    +4) | dij nelkul +218 t+5.5 nyero 34% | felek FTMO -27/-63 IC +135/+80 | stop 0.052%
P 9-11 tovabbi T n  897 FTMO  -123 t-1.6 | IC   +28 t+0.4 (ROSSZ   -87) | dij nelkul +139 t+1.8 nyero 21% | felek FTMO +19/-229 IC +179/-85 | stop 0.052%
P 9-11 tovabbi F n  897 FTMO  -111 t-1.9 | IC   +40 t+0.7 (ROSSZ   -62) | dij nelkul +150 t+2.6 nyero 33% | felek FTMO +2/-196 IC +162/-52 | stop 0.052%
P 9-11 mind    T n 2899 FTMO   -41 t-0.9 | IC  +111 t+2.5 (ROSSZ    -0) | dij nelkul +222 t+5.1 nyero 22% | felek FTMO +21/-95 IC +182/+49 | stop 0.052%
P 9-11 mind    F n 2899 FTMO   -66 t-2.0 | IC   +86 t+2.6 (ROSSZ   -17) | dij nelkul +197 t+6.0 nyero 33% | felek FTMO -19/-107 IC +143/+36 | stop 0.052%
P 1. jel       T n 2002 FTMO    -4 t-0.1 | IC  +148 t+2.8 (ROSSZ   +39) | dij nelkul +260 t+4.9 nyero 23% | felek FTMO +22/-28 IC +184/+115 | stop 0.052%
P 1. jel       F n 2002 FTMO   -45 t-1.1 | IC  +107 t+2.7 (ROSSZ    +4) | dij nelkul +218 t+5.5 nyero 34% | felek FTMO -27/-63 IC +135/+80 | stop 0.052%
P 2. jel       T n  705 FTMO   -52 t-0.6 | IC  +100 t+1.1 (ROSSZ   -22) | dij nelkul +211 t+2.4 nyero 22% | felek FTMO +76/-159 IC +237/-14 | stop 0.052%
P 2. jel       F n  705 FTMO   -88 t-1.3 | IC   +64 t+1.0 (ROSSZ   -50) | dij nelkul +175 t+2.7 nyero 33% | felek FTMO -10/-153 IC +151/-8 | stop 0.052%
P 3. jel       T n  160 FTMO  -471 t-3.1 | IC  -322 t-2.1 (ROSSZ  -397) | dij nelkul -213 t-1.4 nyero 16% | felek FTMO -221/-613 IC -62/-470 | stop 0.053%
P 3. jel       F n  160 FTMO  -228 t-1.7 | IC   -79 t-0.6 (ROSSZ  -134) | dij nelkul  +30 t+0.2 nyero 30% | felek FTMO +167/-453 IC +326/-310 | stop 0.053%
P 4. jel       T n   28 FTMO  +255 t+0.5 | IC  +397 t+0.8 (ROSSZ  +182) | dij nelkul +500 t+1.0 nyero 25% | felek FTMO -516/+564 IC -363/+700 | stop 0.056%
P 4. jel       F n   28 FTMO   -21 t-0.1 | IC  +120 t+0.3 (ROSSZ   +39) | dij nelkul +223 t+0.6 nyero 32% | felek FTMO -735/+264 IC -581/+400 | stop 0.056%
nyitott kotes mellett nyilt 8%
naponta 2.65
P 2-9 NY       T n 9932 FTMO  -245 t-10.4 | IC   -27 t-1.1 (ROSSZ  -141) | dij nelkul +133 t+5.6 nyero 19% | felek FTMO -202/-280 IC +23/-68 | stop 0.030%
P 2-9 NY       F n 9932 FTMO  -240 t-13.7 | IC   -22 t-1.3 (ROSSZ  -132) | dij nelkul +137 t+7.9 nyero 33% | felek FTMO -195/-277 IC +30/-65 | stop 0.030%
naponta 1.87
P 11-16 NY     T n 6995 FTMO  -316 t-12.0 | IC  -103 t-3.9 (ROSSZ  -188) | dij nelkul  +53 t+2.0 nyero 20% | felek FTMO -275/-352 IC -62/-138 | stop 0.030%
P 11-16 NY     F n 6995 FTMO  -314 t-15.6 | IC  -101 t-5.0 (ROSSZ  -184) | dij nelkul  +55 t+2.7 nyero 31% | felek FTMO -270/-352 IC -58/-138 | stop 0.030%
```
A további jelek a laborba kerülnek (toll_break, account labx). Más napszak nem: 2–9 óra díj nélkül +137 (t 7,9), de IC díjjal −22…−132, itt a stop is kisebb (0,030 %); 11–16 óra díj nélkül is +0,10R alatt.

## Labor: minden jel (Ádám: „minden egyes stratégia a laborban nyithasson több kötést is")
Az account labx azokat a jeleket veszi fel, amelyek a szabály előző kötése alatt jöttek; ami az előző gyertyán már állt, nem új jel. Kimarad: a fordulásig tartó trendkötők (átlagkereszt, Supertrend, 20 és 100 napos), a napi egyszeri szabályok, az órákon át fennálló tömegadat-jelek (toptrader, oi, crowd). Az egymás alatt futó kötések összefüggnek, ezért a darabszámuk kevesebbet bizonyít, mint ugyanennyi külön kötés.
