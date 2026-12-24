# Több, egymástól független aranyszabály. Rögzítve a futtatás ELŐTT, 2026-12-24 15:00 (Ádám: „Több, egymástól független szabály kellene. Csináld”).
Jelöltek (előre rögzítve, nem keresünk újat): az a három lassabb aranyszabály, amely a korábbi mérésekben mindkét időszakban pluszos volt: Teknős 55 kitörés 4ó, MACD-keresztezés 4ó, Tegnapi sáv kitörése 4ó (pd_break). Mindhárom élő kódja fut a laborban.
FIGYELEM: ezeket kb. 230 cellából válogattuk ki úgy, hogy mindkét időszakot láttuk. Az itteni eredmény ezért felfelé torzít; érintetlen adat aranyra nincs. Igazi próba csak az élő mérés.
Adat: új 2022-09 → 2026-12 (15p-n követve), régi 2015 → 2022-09 (1ó-n követve). Díj, csúszás, éjszakai kamat: lib/costs.ts. Belépés 8–22 Bécs.
K1 FÜGGETLENSÉG: a heti eredmények együttjárása a jelölt és az öt nyilvános szabály együttese között, és a jelöltek között. Mellé: a jelölt kötéseinek hány %-a nyílt úgy, hogy az öt szabály egyikének azonos irányú kötése épp nyitva volt. Független, ha az együttjárás mindkét időszakban < 0,5.
K2 SZÁMLA (10 000 véletlen év, heti blokkok):
 P0 mostani: az öt szabály, egyszerre egy kötés.
 P1 nyolc szabály, egyszerre egy kötés.
 P2 két hely: egy a gyors öt szabálynak, egy a három lassúnak; mindkettőben egyszerre egy kötés.
 Összevetés azonos kockázaton: P1 és P2 kötésenkénti kockázatát úgy állítjuk, hogy a legnagyobb visszaesés 95%-os értéke megegyezzen a P0-éval 1%-nál; így hasonlítjuk az év mediánját, a veszteséges év és a −25% esélyét, a leghosszabb vesztes sorozatot.
ELFOGADÁS (a 2000 eurós AI-számlára javasolható, Ádám döntése után): a három jelölt együtt 2015–2026-on > +0,05R és heti t >= 2, mindkét időszakban pluszos; K1 teljesül; és P1 vagy P2 azonos kockázaton MINDKÉT időszakban nagyobb medián évet ad, mint P0. A nyilvános és az 500 eurós számlára ettől még nem kerül.

EREDMÉNY (2026-12-24 15:10): AZ ELŐRE LEÍRT FELTÉTELEK TELJESÜLTEK (P2-vel), de a 2000 eurós számlán a szabályok NEM köthetők.
- Három lassú együtt 2015–2026: 1390 kötés, +0,139R, heti t 3,08, félidők +0,100 / +0,175, 12 évből 10 pluszos. Új: +0,207R (520, t 2,8); régi: +0,098R (870, t 1,7).
- K1: heti együttjárás az öt szabállyal 0,47 (új) / 0,41 (régi): a 0,5-ös határ alatt, de nem független. Nyitáskor 62–95%-ban az öt szabály egyikének azonos irányú kötése nyitva volt. Egymás közt 0,11–0,43.
- K2 azonos kockázaton: P2 (két hely) év mediánja 39% a 30% helyett (új), 10% a 2% helyett (régi); veszteséges év 3% / 5% és 33% / 47%. P1 (egy hely) az újon rosszabb (21%), a régin jobb (10%): nem megy át. A vesztes sorozat P2-ben valamivel hosszabb (9 / 13 a 8 / 11 helyett).
- MÉRET: a legkisebb köthető méret 1 uncia. A lassú szabályok stopja az utolsó 12 hónapban jellemzően 58–77 $; a 2000 eurós számla 2%-a 42,9 $. Belefér: Teknős 4ó 0%, Tegnapi sáv 2%, MACD 9%. (A mostani ötből: orb 87%, flag 67%, Teknős 1ó 65%, korai sáv 48%, napi sáv 17%.)
Döntés: a laborban futnak tovább. A 2000 eurós számlára nem tehetők; a 100 000 eurós nyilvános számlára Ádám döntése kell.
