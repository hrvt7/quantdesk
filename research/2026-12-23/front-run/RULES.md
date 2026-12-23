Rögzítve 2026-12-23 19:46, a futtatás ELŐTT (Ádám: „a szint elérése előtt már nyissa meg a pozíciót”, „állítson be több célárat is”, „külön saját stratégia”).
Kérdés: jobb-e a szint ELŐTT, ráhagyással belépni, mint megvárni a gyertyazárást?

Szintek (arany): az élő szabályoké: turtle55 1ó (55 gyertyás szélső), flag 1ó, day_range 15p, orb 15p. A szint csak lezárt gyertyákból jön; a szabály szűrői (trend, időablak, 8–22 óra) az utolsó lezárt gyertyán.
Belépés menet közben (stop-megbízásként) a szint előtt r × ATR14(15p)-vel: r = 0 (érintéskor), 0,1, 0,25, 0,5. A gyertya nyitójának a kioldó ár innenső oldalán kell lennie. Összevetés: ZÁRÁS = a mostani belépés.
Naponta/szintenként egy próbálkozás: day_range és orb naponta egy; turtle55 és flag ugyanazon a szinten és irányban egyszer.
Stop: a szabályé (turtle55: 2 ATR a belépőtől; a többinél a sáv/zászló túloldala). Időkorlát a szabályé.
Kilépés, két változat: EGY = a szabály saját célja; TÖBB = fele 3R, fele 5R, az első után stop a belépőre.
A belépő gyertyában stop számít, cél nem (szigorú). Díj, csúszás: lib/costs.ts.
Adat: 2022-09 → 2026-12 (15p); félretett: 2015-01 → 2022-09 (1ó, orb nélkül, ATR15p ≈ ATR1ó/2).
5 belépés × 2 kilépés = 10 cella, több nem lesz.
Elfogadás: átlag > +0,05R, t >= 2,5, mindkét időfél +, a félretett adaton > 0 ÉS mindkét adaton jobb az azonos kilépésű ZÁRÁS-nál.

EREDMÉNY (2026-12-23 19:48): az előre leírt (szigorú) mércével NEM ment át; ígéretes, laborba kerül.
- Az órás adaton a szigorú olvasat (belépő gyertyában a stop mindig előbb) torz: ugyanazon az időszakon a Teknősnél 0,10–0,15R-rel rosszabbat mutat, mint 15 perces gyertyán (check.txt). Ezért utólag a kedvező olvasatot is kiszámoltuk (stop csak akkor, ha a gyertya azon túl zár). A valóság a kettő között van.
- Legjobb: 0,25 ATR (ma kb. 2 $) + TÖBB (3R/5R): 2022–2026 +0,136 … +0,179R (ZÁRÁS +0,131R), 2015–2022 −0,037 … +0,077R (ZÁRÁS +0,047R). Kötés 1995 a mostani 1810 helyett.
- 0,5 ATR (kb. 4 $) már rosszabb. A 0,25 ATR-es belépések 8%-a sosem éri el a szintet.
LABOR (élő mérés innen): front_run = 0,25 ATR + 3R/5R, arany, négy szint; és az öt aranyszabály mása 3R/5R céllal (…_35), ugyanazokon a jeleken. Az élő kód 1122 mintából 1108-ban ugyanazt a megbízást adja, mint a kutatás.
Felülvizsgálat 100 lezárt kötésnél: marad, ha az átlag > +0,05R és jobb a párjánál.
