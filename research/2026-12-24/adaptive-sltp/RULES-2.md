# Második kör: ami a stop/cél motorból még mérhető. Rögzítve a futtatás ELŐTT, 2026-12-24 14:45 (Ádám: „teszteld le még, amit tudsz ezzel kapcsolatban”).
Ugyanaz az öt aranyszabály, ugyanazok a jelek, saját stop és cél. Új 2022-09 → 2026-12 (15p), régi 2015 → 2022-09 (1ó).
T1 ÉLETTARTAM: a szabály időkorlátja ×0,5 / ×1,5 / ×2 a mostanihoz képest (3 próba). Elfogadás: +0,03R, heti t >= 2,4, a régin azonos irány t >= 1.
T2 KÖTÉS KÖZBEN: 2, 4 és 8 órával a belépés után, ha a kötés még él: hol áll (<= −0,5R; −0,5…0; 0…+0,5; > +0,5R), és mi lett a vége. Tartás vagy azonnali zárás (díjjal): különbség cellánként (12 cella). Korai zárás csak akkor lehet szabály, ha egy cellában a tartás rosszabb, heti t <= −2,9 az újon és azonos irány t <= −1 a régin. Egyébként leírás: az AI és a néző tudja, mire számíthat.
T3 SZÁMLAKOCKÁZAT (Monte Carlo, heti blokkos újramintavétel, 10 000 év): egyszerre egy kötés (mint az AI-számlán), 1% és 2% kockázat kötésenként, kamatos kamattal. Kiírjuk: az év mediánja, a legrosszabb 5%, a veszteséges év esélye, a −25% elérésének esélye (ott áll meg az AI-számla), a legnagyobb visszaesés mediánja és 95%-a. Leírás, nem ígéret: a 2022–2026-os kötésekből, amelyek jobbak voltak a 2015–2022-eseknél; ezért a régi időszakkal is lefut.
Az AI felezése/kihagyása, a napi és heti veszteségkorlát nincs benne.

EREDMÉNY (2026-12-24 14:55)
T1: az időkorlát felezése ront (új −0,043R, t −3,2; régi −0,003). ×1,5 és ×2: +0,008 / +0,012 (t 1,0), régi ~0. Marad a mostani.
T2: korai zárás egyik cellában sem jobb. Új: a tartás minden cellában jobb (+0,005 … +0,192R). Régi: a −0,5R alatti cellákban a tartás −0,06 … −0,07R-rel rosszabb (t −1,0), nem éri el a mércét. Nyereség korai kivétele mindkét időszakban rosszabb (+0,5R felett a tartás +0,11 … +0,19R-rel jobb).
T3: egyszerre egy kötés. Új eredményekkel: 1% → év mediánja +31%, veszteséges év 6%, −25% elérése 0,5%; 2% → +65%, 7%, 8,0%, legnagyobb visszaesés medián 22% (95%: 38%). Régi eredményekkel: 1% → +3%, 44%, 8,3%; 2% → +3%, 47%, 36%. Vesztes sorozat medián 8–9, 95%: 12–15.
Beépítve: lib/odds.ts (szabályonkénti múltbeli arányok az AI-döntés elé mindkét számlán, a 2000 €-s számla jegyzetébe és privát Telegram-üzenetébe), lib/mind.ts (tények). A kockázat mértékéről Ádám dönt.
