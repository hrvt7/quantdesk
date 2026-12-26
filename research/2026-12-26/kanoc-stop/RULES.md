# Kanóc-cél, a stop a következő 4 órás gyertya után igazítva — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám ötlete a hívásban)
Jel: lezárt 4 órás gyertya (a bróker rácsa, 22:00 UTC-től), felső kanóc > test és >= 0,3 ATR14, az alsó nem ilyen -> VÉTEL a záró utáni nyitón, cél a kanóc teteje. Tükrözve az alsóra eladás. Cél legalább 0,3 ATR-re.
Stopok (kitérés 0,05 ATR):
 A = a jelgyertya mélypontja alatt, fix.
 B = kicsi: 0,5 ATR, fix.
 C = Ádám: indulásnál 2 ATR vészstop, az első következő 4 órás zárónál a két gyertya mélypontja alá, onnan fix.
 D = C, és onnan minden zárónál az utolsó gyertya mélypontja alá, csak szorosabbra.
 E = kicsi 0,5 ATR, de ha az első gyertyát túléli, onnan D szerint húzva.
Kockázat = a belépéskori stop távolsága (legalább 0,25 ATR). Tartás legfeljebb 30 gyertya. A sorrendet 15 perces gyertyák döntik el, egyen belül stop előbb. Egyszerre egy kötés.
KONTROLL: ugyanaz a jel, ugyanaz a stop-szabály, de az ELLENKEZŐ irány, ugyanolyan távoli céllal.
Adat: BTC 2018–2026-11, további hat érme (ETH BNB XRP LTC ADA SOL) együtt, arany 2012–2026. Költség oda-vissza: BTC 0,08 %, érmék 0,1 %, arany max(0,49 $; 0,013 %).
Átment: > +0,05R, >= 100 kötés, mindkét fél pluszos, t >= 2,5 (15 cella), jobb a kontrollnál.

## Eredmény
```
BTC    A mind   n 6071  -204 EUR t-11.1 nyero 36% cel/stop 1.7 | felek -183/-228 | dij nelkul -30 | ellenkezo irany -80 (dij nelkul +9)
BTC    A vetel  n 2770  -216 EUR t-8.1 nyero 37% cel/stop 1.7 | felek -196/-237 | dij nelkul -36 | ellenkezo irany -91 (dij nelkul +1)
BTC    B mind   n 5873  -147 EUR t-9.7 nyero 44% cel/stop 1.2 | felek -131/-164 | dij nelkul -33 | ellenkezo irany -97 (dij nelkul +17)
BTC    B vetel  n 2663  -130 EUR t-5.8 nyero 46% cel/stop 1.1 | felek -99/-163 | dij nelkul -15 | ellenkezo irany -92 (dij nelkul +25)
BTC    C mind   n 5444   -36 EUR t-6.7 nyero 54% cel/stop 0.3 | felek -27/-45 | dij nelkul -8 | ellenkezo irany -30 (dij nelkul -2)
BTC    C vetel  n 2498   -36 EUR t-4.5 nyero 55% cel/stop 0.3 | felek -26/-47 | dij nelkul -7 | ellenkezo irany -32 (dij nelkul -3)
BTC    D mind   n 5690   -34 EUR t-7.0 nyero 51% cel/stop 0.3 | felek -28/-42 | dij nelkul -6 | ellenkezo irany -29 (dij nelkul +0)
BTC    D vetel  n 2587   -32 EUR t-4.4 nyero 53% cel/stop 0.3 | felek -24/-41 | dij nelkul -3 | ellenkezo irany -27 (dij nelkul +2)
BTC    E mind   n 6069  -145 EUR t-10.8 nyero 40% cel/stop 1.1 | felek -134/-157 | dij nelkul -31 | ellenkezo irany -96 (dij nelkul +19)
BTC    E vetel  n 2740  -134 EUR t-6.8 nyero 42% cel/stop 1.1 | felek -112/-157 | dij nelkul -17 | ellenkezo irany -98 (dij nelkul +20)
6 erme A mind   n34164  -158 EUR t-20.3 nyero 37% cel/stop 1.8 | felek -129/-184 | dij nelkul -8 | ellenkezo irany -68 (dij nelkul +9)
6 erme A vetel  n15682  -184 EUR t-16.3 nyero 36% cel/stop 1.7 | felek -157/-207 | dij nelkul -32 | ellenkezo irany -45 (dij nelkul +34)
6 erme B mind   n33389  -104 EUR t-16.3 nyero 45% cel/stop 1.2 | felek -79/-127 | dij nelkul -7 | ellenkezo irany -96 (dij nelkul +1)
6 erme B vetel  n15299  -133 EUR t-14.4 nyero 44% cel/stop 1.1 | felek -112/-152 | dij nelkul -35 | ellenkezo irany -62 (dij nelkul +36)
6 erme C mind   n30979   -27 EUR t-11.8 nyero 54% cel/stop 0.3 | felek -18/-34 | dij nelkul -3 | ellenkezo irany -25 (dij nelkul -1)
6 erme C vetel  n14290   -34 EUR t-10.2 nyero 55% cel/stop 0.3 | felek -25/-41 | dij nelkul -9 | ellenkezo irany -12 (dij nelkul +12)
6 erme D mind   n32205   -27 EUR t-13.2 nyero 52% cel/stop 0.3 | felek -17/-36 | dij nelkul -3 | ellenkezo irany -24 (dij nelkul +1)
6 erme D vetel  n14702   -33 EUR t-10.9 nyero 53% cel/stop 0.3 | felek -25/-40 | dij nelkul -8 | ellenkezo irany -13 (dij nelkul +11)
6 erme E mind   n34313  -101 EUR t-17.6 nyero 42% cel/stop 1.2 | felek -70/-130 | dij nelkul -4 | ellenkezo irany -93 (dij nelkul +4)
6 erme E vetel  n15608  -126 EUR t-15.1 nyero 41% cel/stop 1.1 | felek -99/-150 | dij nelkul -28 | ellenkezo irany -67 (dij nelkul +31)
arany  A mind   n 5767  -230 EUR t-11.8 nyero 36% cel/stop 1.9 | felek -305/-149 | dij nelkul -18 | ellenkezo irany -111 (dij nelkul -4)
arany  A vetel  n 2701  -273 EUR t-9.8 nyero 35% cel/stop 1.8 | felek -370/-165 | dij nelkul -60 | ellenkezo irany -93 (dij nelkul +16)
arany  B mind   n 5602  -163 EUR t-10.4 nyero 44% cel/stop 1.2 | felek -204/-117 | dij nelkul -28 | ellenkezo irany -130 (dij nelkul +4)
arany  B vetel  n 2615  -171 EUR t-7.6 nyero 44% cel/stop 1.2 | felek -238/-97 | dij nelkul -36 | ellenkezo irany -108 (dij nelkul +27)
arany  C mind   n 5298   -39 EUR t-7.2 nyero 54% cel/stop 0.3 | felek -47/-31 | dij nelkul -6 | ellenkezo irany -39 (dij nelkul -5)
arany  C vetel  n 2473   -43 EUR t-5.4 nyero 54% cel/stop 0.3 | felek -63/-20 | dij nelkul -9 | ellenkezo irany -33 (dij nelkul +1)
arany  D mind   n 5478   -39 EUR t-8.0 nyero 52% cel/stop 0.3 | felek -48/-31 | dij nelkul -6 | ellenkezo irany -36 (dij nelkul -3)
arany  D vetel  n 2552   -44 EUR t-6.0 nyero 52% cel/stop 0.3 | felek -64/-21 | dij nelkul -10 | ellenkezo irany -33 (dij nelkul +1)
arany  E mind   n 5765  -155 EUR t-11.2 nyero 41% cel/stop 1.2 | felek -193/-113 | dij nelkul -20 | ellenkezo irany -139 (dij nelkul -5)
arany  E vetel  n 2678  -148 EUR t-7.4 nyero 42% cel/stop 1.2 | felek -213/-76 | dij nelkul -13 | ellenkezo irany -116 (dij nelkul +19)
```
Egyik sor sem ment át, díj nélkül sem pluszos egyik sem; az ellenkező irány mindenhol legalább ugyanolyan jó. ELUTASÍTVA.
