# Napi + órás trend irányában 5 perces belépő a nyitás utáni három órában (leírva a mérés ELŐTT, 2026-12-29 00:30)
Forrás: Trading Walk „10X Trading System" videó (BI5zWaP5CFA). A jelzője zárt és fizetős, ezért csak a VÁZ mérhető, nyílt belépőjellel. Ez nem az ő rendszerének mérése.
Előzmény: 2026-12-27/dovy-harom-idosik (4ó+1ó+15p egyezés, QQQ 1p) ELUTASÍTVA. Ez más: napi+órás szűrő, trendkövető 5 perces jel, kiszálló ellenjelre.
Adat: QQQ 5 perc, 2016-01 -> 2025-06, csak 9:30–16:00 New York. Arany 1 percből 5 perc, 2009-03 -> 2026-12.
IRÁNY (csak lezárt gyertyából): napi = az előző napi záró a 20 napos EMA fölött / alatt; órás = az utolsó lezárt órás záró az 50-es órás EMA fölött / alatt. Mindkettő fel: csak vétel. Mindkettő le: csak eladás (tükrözve).
JEL (5 perc, záráskor): S1 = EMA9 keresztezi az EMA21-et a kötés irányába; S2 = záró az előző 20 gyertya csúcsa fölött / alja alatt, és az előző gyertya még nem volt az.
BELÉPŐ: a következő gyertya nyitóján. STOP: a jelgyertyával együtt az utolsó 3 gyertya alja alatt / csúcsa fölött, de legalább 0,5 ATR14 (5p) távolság. Ez 1R.
KISZÁLLÓ: X1 = ellenjel (S1: ellenkező keresztezés; S2: záró az előző 10 gyertya alja alatt / csúcsa fölött), záráskor, következő nyitón; X2 = fix cél 2R. Mindkettőnél stop, és nap végi zárás (QQQ 15:55 NY; arany 22:00 Bécs). Egy gyertyán belül a stop az első. Cellánként egyszerre egy kötés.
IDŐ: T1 = nyitás utáni 3 óra (QQQ 9:30–12:30 NY; arany 9–12 és 15:30–18:30 Bécs); T0 = egész nap (QQQ 9:30–15:30; arany 8–21 Bécs).
SZŰRŐ: F = napi+órás irányban (FŐ); N = szűrő nélkül, mindkét irány (kontroll); E = a szűrő ellen (kontroll).
KÖLTSÉG: QQQ oda-vissza az ár 0,01 %-a; arany 0,35 $ 3600 $-os árnál, arányosan. Eredmény R-ben, +15R-nél levágva.
CELLÁK: 2 piac x 2 jel x 2 kiszálló x 2 idő x 3 szűrő = 48. FŐ PRÓBA: F + T1, a nyolc cella.
ÁTMENT: > +0,05R kötésenként, >= 100 kötés, mindkét félidő +, naponként összevont t >= 3,5 (48 cella), és veri az N kontrollt.

## EREDMÉNY: ELUTASÍTVA (2026-12-29 00:40)
48 cellából 0 ment át. Díjjal mind a 48 negatív (−0,03 … −0,19 R kötésenként). A fő próba (F + T1) nyolc cellája: QQQ −0,081 / −0,063 / −0,026 / −0,027 R; arany −0,110 / −0,129 / −0,114 / −0,109 R.
Díj nélkül (res-dij-nelkul.txt) a nyitás utáni ablakban minden cella nulla körül: −0,044 … +0,007 R, |t| <= 2,2. A napi+órás szűrő nem javít a szűretlen jelhez képest (8-ból 5 cellában rosszabb).
Nyerő arány X1-nél 25–39 %, a legnagyobb kötés 8–15 R: nagy nyerő tehát van, de az átlagot nem viszi nulla fölé.
Korlát: nem a videó zárt jelzője, hanem két nyílt jel (EMA9/21 keresztezés, 20 gyertyás kitörés). QQQ, nem NQ, 2025-06-ig.
