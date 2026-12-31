# Eső trendben a lassú mozgóátlag érintése alulról, eladás (leírva a mérés ELŐTT, 2026-12-31 22:55)
Forrás: Ádám két MT5-képe (arany 1 órás és 4 órás): "a felül lévő lassú vonalon kilépett és onnan utána jött a zuhanás, a 4 óráson 2x is látszik". A vonal beállítását nem ismerem, a képről nem azonosítható pontosan, ezért 100 és 200 gyertyás, sima és exponenciális átlagot is mérek.
Adat: arany 1 perc, 2009-03 → 2026-12-26; 1 órás és 4 órás gyertya (UTC). Eladás leírva, vétel tükrözve (emelkedő átlag érintése felülről).
FELÁLLÁS: az átlag esik (kisebb, mint 20 gyertyával korábban); az előző 20 gyertya záróára mind az átlag alatt volt; a mostani gyertya csúcsa eléri az átlagot, és a gyertya az átlag alatt zár.
BELÉPŐ: a gyertya záróján. STOP: a gyertya csúcsa és az átlag közül a magasabb fölött 0,5 ATR14. CÉL: 2R (mellette 3R is, tájékoztatásul). Lejárat 96 gyertya. Új kötés csak az előző lezárása után.
DÍJ: 0,35 $ 3600 $-nál, arányosan. Gyertyán belül a stop az első (1 perces adaton követve).
KONTROLL: ugyanilyen állapotban (eső átlag, záró az átlag alatt) véletlen gyertyán eladás ugyanakkora stoppal (ATR-arányosan) és céllal, 5 húzás kötésenként.
CELLÁK: 2 idősík × 2 átlagfajta × 2 hossz = 8, 2R céllal. ÁTMENT: > +0,05R, ≥ 100 kötés, mindkét félidő +, napi t ≥ 3, jobb a kontrollnál.
LEÍRÓ: az érintés után 24 gyertyán belül hányszor esik legalább 2 ATR-t, mielőtt 1 ATR-rel az átlag fölé menne.

# EREDMÉNY (2026-12-31)
0/8 cella ment át (res.txt). 1 órás: −0,04 … +0,02R, 34–36 % nyerő, a kontroll ugyanennyi. 4 órás EMA200 +0,144R (142 kötés, t 1,2), EMA100 +0,109R (186, t 1,0; a kontroll +0,130): nem bizonyított. SMA100 4 órás −0,205R.
Leíró: az érintés után 24 gyertyán belül 34–45 %-ban esett előbb 2 ATR-t, mint hogy 1 ATR-rel az átlag fölé ment volna.
Korlát: Ádám vonalának pontos beállítása ismeretlen. Laborba nem kerül.

# 2. KÖR, kisebb idősíkok és az átlépés (leírva a mérés ELŐTT, 2026-12-31 23:00)
Ádám 1 perces képe: "4x is, amikor lentről átlépte, kis emelkedés után mindig visszaesett".
Idősík: 1, 5 és 15 perc. Átlag: SMA/EMA 100 és 200. Minden más (eső átlag, előtte 20 záró alatta, díj, lejárat 96 gyertya, 2R, kontroll) ugyanaz.
A = érintés (mint fent: a csúcs eléri, a gyertya alatta zár).
B = átlépés és visszazárás: egy gyertya az eső átlag FÖLÖTT zár (előtte 20 záró alatta); utána 10 gyertyán belül az első, amelyik újra az átlag alatt zár: eladás a záróján. Stop: az átlépés óta mért csúcs fölött 0,5 ATR14. Cél 2R.
CELLÁK: 3 idősík × 4 átlag × 2 belépő = 24. ÁTMENT: > +0,05R díjjal, ≥ 100 kötés, mindkét félidő +, napi t ≥ 3,5, jobb a kontrollnál.
LEÍRÓ a B-hez: az átlépés után 30 gyertyán belül hányszor zár vissza az átlag alá (a "mindig visszaesett" ellenőrzése), összevetve az emelkedő átlagnál történő átlépéssel.

# 2. KÖR EREDMÉNYE (2026-12-31)
0/24 cella ment át (res2.txt), díjjal mind negatív: 1 perc −0,23 … −0,43R, 5 perc −0,07 … −0,15R, 15 perc −0,09 … −0,13R; 32–36 % nyerő 2R céllal. Díj nélkül 1 és 5 percen +0,00 … +0,05R, 15 percen negatív.
Leíró: az átlépés után 30 gyertyán belül 76–86 %-ban visszazár az átlag alá: a megfigyelés igaz. A sima átlagnál az emelkedő átlagos összevetés (83–86 %) kevés esetből áll, az exponenciálisnál a feltétel nem tud teljesülni, ez az összevetés nem használható.
A visszazárás tehát gyakori, de a stopig tartó emelkedés és a díj elviszi. Laborba nem kerül.
