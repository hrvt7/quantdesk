# Az arany-visszatesztek ellenőrzése (2026-12-25, Ádám: „Biztos jól csinálod a visszateszteket?”)
Módszer: nulláról írt második program (Python, a rendszer kódja nélkül), második adatforrás (OKX XAU-USDT-SWAP, 2025-12 → 2026-12), levágásos próba a jövőbe látásra, véletlen belépős viszonyítás.
- Adat: MT5, 100 131 darab 15p gyertya, 2022-09-14 → 2026-12-22. Nincs dupla vagy hibás gyertya. A 15p mozgások egyezése az OKX-szel 0,843, a javítás után 0,990.
- HIBA: amikor Amerika már/még nyári időn van, Európa nem (kb. márc. 8–29. és okt. 25 – nov. 1.), a gyertyák időpontja 1 órával korábbi a valósnál. 7258 gyertya (7,2%), az órás fájlban 4106 (6,7%). Javítás: fix.py. Ezután MINDEN új teszt a javított adaton fusson. Az élő rendszer (OKX-adat) és az MT5-robot (New York-i óra) nem érintett.
- HIÁNY: 2026 áprilisától naponta hiányzik a New York-i 16–17 óra közti négy gyertya. Nem javított, a hatása nincs lemérve.
- HIÁNY: a kiírt átlagokban (SHOW_RULES.bt, BT_REF) a csúszás nincs benne, csak spread, jutalék, kamat.
- Jövőbe látás: 25 véletlen levágás, 64 790 jel, 0 eltérés.
Átlag kötésenként, kiírt → javított idő + csúszás + belépő a következő gyertya nyitóján: flag 0,320 → 0,285 (146); turtle55 0,093 → 0,074 (471); orb 0,103 → 0,091 (541); day_range 0,109 → 0,096 (574); early_range (2022 óta, 0,165 → 0,176, 254; itt a jelek a rendszerből jönnek, csak a kötés-szimuláció független).
Véletlen napra tett ugyanilyen belépők (200 ismétlés, javítás előtti adaton): turtle55-öt 25,5%-ban verik, orb 4%, early 4,5%, day_range 1,5%, flag 0%.
2015–2022, csúszással, javított idővel: turtle55 +0,023R (837, t 0,5), flag +0,088R (287, t 1,0).
Következtetés: a számítás jó, az előny kicsi és nem bizonyított (lásd 2026-12-23/luck: a teljes válogatást figyelembe véve egyik szabály sem ment át).
