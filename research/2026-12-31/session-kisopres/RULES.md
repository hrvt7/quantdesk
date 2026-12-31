# Napszak-sáv kisöprése + váltás, cél az ázsiai sáv másik széle (leírva a mérés ELŐTT, 2026-12-31 19:25)
Források (Ádám képei): R1 = empirical_trading reel ("Three timeframes. Three jobs": 1 óra irány, 15 perc napszakok, 5 perc belépő); R2 = unsullied.ict poszt ("Sessions + Liquidity, 70–80 % win rate model"). A posztok szövege és R2 7–8. képe nincs meg.
Adat: arany 1 perc, 2009-03 → 2026-12-26. Londoni helyi óra. Eladás leírva, vétel tükrözve.
SÁVOK: ÁZSIA = 0:00–7:00; LONDON = 7:00–12:00. Vadászat: ÁZSIA sávjára 7:00–16:00, LONDONÉRA 12:00–17:00 között. Mindent zárunk 21:00-kor.
KISÖPRÉS: az ár a sáv csúcsa fölé megy (naponta és irányonként az első).
VÁLTÁS (MSS/MSB): 5 perces gyertya zár az utolsó, a kisöprés csúcsa ELŐTTI 2-2-es alj alatt.
RÉS: a csúcs és a váltás-gyertya (+1) között az első (legfelső) 5 perces rés (legalább 0,1 ATR14). Ha nincs, nincs kötés. ZÓNA alja = a rés felső széle (a rés előtti gyertya alja): mindkét forrás rajzán itt a belépő.
BELÉPŐ: E1 = limit a zóna alján (R1, R2 első belépője); E2 = miután az ár elérte a zónát, az első 15 perces eső gyertya, amely a zóna alja alatt zár, a záráskor (R2 "second confirmation").
STOP: E1 = a kisöprés csúcsa fölött 0,1 ATR; E2 = az elutasító gyertya csúcsa (és a zóna érintése óta mért csúcs) fölött 0,1 ATR. Legalább 0,5 ATR(5p).
CÉL: TA = az ázsiai sáv másik széle (mindkét forrás), legalább 0,5R; T2 = 2R.
IRÁNYSZŰRŐ: F0 = nincs; F1 = az 1 órás szerkezet utolsó törése lefelé (záróár az utolsó 3-3-as alj alatt később, mint a csúcs fölött): R1 "1 óra" lépése.
CELLÁK: 2 sáv × 2 belépő × 2 cél × 2 szűrő = 16. FŐ: R1 = LONDON E1 TA F1; R2 = ÁZSIA E2 TA F0.
DÍJ 0,35 $ 3600 $-nál, arányosan; egy percen belül a stop az első. KONTROLL: ugyanakkora stop és cél, ugyanaz az óra, 7 nappal később.
ÁTMENT: > +0,05R, ≥ 100 kötés, mindkét félidő +, napi t ≥ 2,5, jobb a kontrollnál. KÜLÖN: a nyerő arány a posztok 70–80 %-ához képest.

# EREDMÉNY (2026-12-31)
Egyik cella sem ment át (res.txt). R1 fő: -0,101R, 256 kötés, 30 % nyerő. R2 fő: -0,023R, 1111 kötés, 28 % nyerő. 2R-es céllal 33–45 % nyerő, a 70–80 % sehol nincs meg.
Legjobb cella utólag: LONDON E2 TA F1 +0,204R, 106 kötés, t 1,1; a vételi oldal -0,012R: nem bizonyított. Laborba nem kerül.
