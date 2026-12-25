# Fabio Valentini két modellje, order flow nélkül — futtatás ELŐTT rögzítve, 2026-12-25 (Ádám linkje: Chart Fanatics, tvERE-Beu2U)
A teljes átirat nem elérhető (a videóolvasó kerete elfogyott); a szabály nyilvános összefoglalókból: piaci állapot (egyensúly / kibillent) → hely (forgalmi profil: POC, értéksáv, kis forgalmú szint) → agresszió (order flow). Trend New Yorkban, visszatérés egyensúlyban (London).
A harmadik lépést, az order flow-t NEM tudjuk mérni (nincs ilyen adat); helyette a V sorokban: a jelgyertya forgalma >= 1,5 × az előző 20 átlaga.
Profil: a tegnapi nap forgalma árszintenként (0,05 ATR-es rekeszek, a gyertya forgalma egyenletesen a sávján), POC = legnagyobb, értéksáv = 70 %.
V1 VISSZATÉRÉS: egy gyertya a tegnapi értéksávon kívül zár, majd egy későbbi visszazár a sávba → belépő a következő nyitón a POC felé; stop a kitérés szélső pontja mögött 0,05 ATR; cél a POC; csak ha a cél legalább 1× a kockázat. Arany: 3:00–8:30 New York (London), QQQ: 9:45–15:00.
TR TREND: a nap ára kibillent (záró az értéksávon kívül), az irányába legalább 0,4 ATR-es láb (a kitörés óta); a láb középső 60 %-ának legkisebb forgalmú szintje a hely; visszahúzódás oda, és a gyertya a szint jó oldalán zár → belépő a következő nyitón; stop a szint mögött 0,1 ATR (vagy a gyertya széle, ha távolabb van); cél a láb csúcsa. 9:45–15:00 New York.
Naponta irányonként egy kötés, zárás 16:00 New York. ATR = napi 14. Kockázat >= 3× költség. Adat: QQQ 5p 2016 – 2025-06; arany 15p 2012 – 2022-03 és 2022-09 – 2026-12, a bróker kötésszámával mint forgalommal. Költség: QQQ 0,01 %, arany max(0,35 $; 0,012 %).
Átment: > +0,05R, >= 100 kötés, mindkét fél pluszos, t >= 2,5.
Ez nem az ő eredményét cáfolja vagy igazolja: a lényegi lépése hiányzik.

## Eredmény
```
QQQ   V1   n  366   -77 EUR t-1.2 nyero 40% RR 1.5 | felek -69 (171) / -84 (195) | vetel -93 eladas -61
QQQ   V1V  n  100  -231 EUR t-1.9 nyero 33% RR 1.6 | felek -156 (60) / -344 (40) | vetel -313 eladas -98
QQQ   TR   n  575   -80 EUR t-1.4 nyero 41% RR 1.6 | felek +11 (260) / -154 (315) | vetel -52 eladas -105
QQQ   TRV  n  139   +65 EUR t+0.5 nyero 44% RR 2.0 | felek -20 (65) / +140 (74) | vetel +109 eladas +19
arany V1   n  539   -75 EUR t-1.3 nyero 39% RR 1.7 | felek -71 (376) / -83 (163) | vetel -68 eladas -81
arany V1V  n  195  -137 EUR t-1.5 nyero 38% RR 1.7 | felek -129 (160) / -174 (35) | vetel -273 eladas -7
arany TR   n  510  -200 EUR t-4.2 nyero 40% RR 1.7 | felek -247 (344) / -103 (166) | vetel -179 eladas -224
arany TRV  n  183  -160 EUR t-1.9 nyero 42% RR 1.6 | felek -202 (136) / -38 (47) | vetel -64 eladas -281
```
Egyik sor sem ment át (8 cella). Az order flow lépés nincs benne, ezért ez csak a hely + állapot részről szól. Nem kerül be sehova.
