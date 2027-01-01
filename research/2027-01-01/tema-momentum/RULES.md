# Érdemes-e a legerősebb tőzsdei témákat követni? (leírva a mérés ELŐTT, 2027-01-01 16:00)
Forrás: TrendIndex-poszt (kiberbiztonsági ETF-ek 2026-os emelkedése), Ádám: „időben kiszűrni, milyen részvényeket érdemes venni".
Adat: Yahoo napi, osztalékkal igazított záró, 34 amerikai szektor- és téma-ETF + SPY, 2007-től, ki mikor indult. Torzítás: csak a ma is létező ETF-ek (a megszűntek hiányoznak), ez szépít.
SZABÁLY: hónap utolsó záróján rangsor az elmúlt N kereskedési nap hozama szerint; a legjobb 3 egyenlő súllyal a következő hónapra, belépő a következő napi záró. Legalább 15 ETF-nek legyen N napos múltja.
CELLÁK: N = 63, 126, 252 × szűrő nélkül / csak ha a 200 napos átlag fölött van (különben készpénz 0 %). FŐ PRÓBA: 126, szűrő nélkül. Költség 0,1 % a forgatott részre.
ÁTMENT: évesített hozam > SPY ÉS > az összes ETF egyenlő súlyú átlaga, havi többlet az egyenlő súlyúhoz t >= 2, mindkét félidőben pozitív többlet.

# EREDMÉNY (2027-01-01): NEM MENT ÁT
Fő próba (6 hónap, legjobb 3): évi 9,7 % a SPY 10,5 %-a és az összes ETF 9,1 %-a ellen, t 0,5, legnagyobb esés −62 % (SPY −53 %). A 6 cellából egy sem ment át (eredmeny.txt).
A BUG 2026. július végén került a szabály első három helyére.
