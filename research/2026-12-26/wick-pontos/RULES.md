# A Wick Theory a saját szavaival, pontosan — futtatás ELŐTT rögzítve, 2026-12-26 késő este (Ádám: „de ott írja, hogy backtest")
Forrás: a Dovy Trades csatorna átiratai (C1fpTL0GAS4, 3_BPJNwT-hQ, BVFwi0kgZug, Pwd1ESgPwpY, f5BEn0qwAgY, 0MeicYEHD-U, YJ4VVfH_kUY).
ÚJ az eddigi mérésekhez képest: az egyensúly = a New York-i ülés NYITÓÁRA (9:30), nem a sáv közepe. Mindkét szintnek (nyitóár + be nem töltött nagy kanóc) UGYANAZON az oldalon kell lennie; ha köztük van az ár, nincs kötés. Belépő: az ár kiszúr egy előző aljat, rést hagy, majd visszazár a rés fölé. Cél a nyitóár. Az első szint után a stop a belépőre.
Ő állítja: 74,7 % nyerő, 1 év 5 hónap, NQ New York. A négy belépőjele közül kettőt mond ki, a többit szándékosan nem.
Számszerűsítés (vétel; eladás tükrözve):
- Kanóc: lezárt 30 perces gyertya az utolsó 48-ból, a kanóc > a test és >= 0,3 ATR14(30p); betöltött, ha későbbi 30p gyertya teste eléri a kanóc felét. 
- Ár a nyitóár ALATT; van be nem töltött felső kanóc az ár fölött; nincs be nem töltött alsó kanóc az ár alatt közelebb, mint a nyitóár.
- Kiszúrás 9:31–11:00: az utolsó 60 gyertya egyik kétoldali-kettes alja alá megy.
- Rés: a kiszúrás gyertyája körül (5 előtte, 3 utána) hagyott eladási rés; 10 gyertyán belül záró a rés teteje fölött.
- Belépő A: a következő nyitón. B: limit a rés tetején, 10 gyertyáig.
- Stop: a kiszúrás óta mért alj - 0,05 ATR14. Cél: a nyitóár, legalább 1,5R. Zárás 16:00. Naponta legfeljebb 2. Azonos gyertyán stop előbb.
Változatok: nullára húzás 1R után; kanócfeltétel nélkül; fix 2R cél; KONTROLL: ugyanaz a belépő a szintek ellen (az ár a nyitóár FÖLÖTT vétel, 2R cél).
Piac: QQQ 1p (fő; SIP, 2016-tól, az alkalmazáson át), QQQ 5p helyben 2016–2025-06, arany 1p 2009–2026. Díj 0,01 % / 0,013 %; kockázat >= 3x díj.
Átment: QQQ 1p A vagy B > +0,05R, >= 100 kötés, mindkét fél +, t >= 2,5, és jobb a kontrollnál.
