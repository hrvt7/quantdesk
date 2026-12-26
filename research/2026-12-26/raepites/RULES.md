# Ráépítés a nyerőre a két aranyszabályon — rögzítve 2026-12-26 14:58, futtatás ELŐTT (Ádám: „Mérjük, mérjük.")
Szabályok: m_morning és push16, arany 1 perc 2009–2026 (2011, 2013 hiányzik). Minden változat az alap jeleire fut (egyszerre egy kötés), legfeljebb 48 óra.
Alap: m_morning fele 3-szoros, fele 5-szörös célnál; push16 cél 2-szeres.
Ráépítés: amikor az ár a belépőtől k × L kockázattal jó irányba ment (k = 1..N), még egy ugyanakkora egység a szinten (résnél a nyitón), és az egész stopja a belépő + (k−1) × L szintre megy. Így a teljes tervezett veszteség sosem több az eredeti 1000 €-nál. Az N. ráépítés után a stop marad.
L = 0,5 vagy 1; N = 1, 2, 3. Kilépés: saját cél (m_morning 4-szeres, push16 2-szeres), 10-szeres cél, vagy nincs cél (48 óra). 18 változat szabályonként.
Kontroll: ugyanaz a stophúzás és kilépés ráépítés NÉLKÜL. Díj egységenként 0,013 % oda-vissza. Egy percen belül a stop előbb.
Mérjük: € jelenként 1000 € kezdő kockázatnál, t-érték, legnagyobb visszaesés, nyereség / visszaesés.
A ráépítés több lotot jelent, ezért a nagyobb átlag magában nem elég. Elfogadás: mindkét szabálynál ÉS mindkét időszakban (2009–2016, 2017–2026) az átlag/szórás jobb az alapnál, és a teljes nyereség / visszaesés is jobb mindkét szabálynál.

Javítás az első futás után: három kötés a hiányzó 2011-es és 2013-as év fölött lógott át, ezek hamis 27–80-szoros eredményt adtak; kihagyva. A szabály nem változott.
EREDMÉNY (res.txt): 0 változat ment át. Reggeli sávszél: alap +202 €, legnagyobb visszaesés 39 700 €; a legnagyobb átlagú ráépítés (L1, N3, 10-szeres cél) +390 €, visszaesés 113 100 €. Órás lendület: alap +107 €, a legjobb átlagú ráépítés +97 €, visszaesés 24 900 helyett 80 900 €. Nem megy be sehova.
