Rögzítve 2026-12-23 19:45, a futtatás ELŐTT (Ádám: „hogyan lehetne ezt jól beállítani?”, „mérd le”).
Kérdés: jobb lenne-e a bevált szabályoknak több cél és felhúzott stop, mint a mostani egy cél?

Belépések: változatlanul az élő kód jelei (flag 1ó, turtle55 1ó, day_range, orb, early_range 15p, arany). Minden változat UGYANAZOKON a belépéseken fut (a mostani kilépéssel számolt kötéslista), az eredeti stoppal és időkorláttal. Így páronként hasonlítható.
R = az eredeti kockázat. Díj, csúszás: lib/costs.ts; célnál nincs csúszás, stopnál és időzárásnál van. Stop előbb, mint a cél ugyanabban a gyertyában. Az 1 órás szabályok kilépése is 15 perces gyertyán fut.
Ha egy cél és a felhúzott stop ugyanabba a gyertyába esik: ha a gyertya az új stop rossz oldalán zár, a maradék ott kiszáll, különben a következő gyertyától él az új stop.

Változatok (12, több nem lesz):
 0 MOST: a szabály saját egy célja.
 1 három cél 0,7R/2R/3R, 25/37,5/37,5%, az első cél után stop a belépőre (pontosan a mostani 500 eurós agresszív beállítás).
 2 ugyanaz, harmadok, stop a belépőre az első cél után.
 3 harmadok 1R/2R/3R, a stop marad a helyén.
 4 harmadok 1R/2R/3R, stop a belépőre csak a MÁSODIK cél után.
 5 1,5R/2,5R/4R, 25/25/50%, az első után stop −0,5R, a második után belépő.
 6 fele 2R-nél, fele 4R-nél, 2R után stop a belépőre.
 7 a szabály saját célja, de +1R-nél a stop a belépőre.
 8 a szabály saját célja, de +1,5R-nél a stop a belépőre.
 9 egy cél 3R.
 10 nincs cél, csak stop és időkorlát.
 11 fele a szabály saját céljánál, a maradék 1R-es követő stoppal (az eddigi legjobb gyertyazáróhoz mérve).

Adat: arany 2022-09 → 2026-12 (15p, bróker), ezen választunk. Ellenőrzés félretett adaton: 2015-01 → 2022-09 (1ó), flag és turtle55 az élő kóddal, day_range órás közelítéssel.
Elfogadás: az összevont javulás kötésenként >= +0,03R, heti csoportosítású páros t >= 2,5 (12 próba miatt), mindkét időfélben +, ÉS a 2015–2022-es adaton is +. Ha egyik sem éri el, marad az egy cél.
Mellékesen: nyerési arány, átlagos nyerő/vesztes, legnagyobb visszaesés.
A Nasdaq-szabály kimarad: hozzá nincs több évnyi 15 perces gyertyánk a gépen.

EREDMÉNY (2026-12-23 19:50): egyik változat sem ment át, marad az egy cél.
- Mostani 3 cél (0,7/2/3R, belépőre húzott stop): −0,034R kötésenként (t −2,0), a félretett adaton −0,024R. Rosszabb.
- Minden változat, ami a stopot +1R-nél vagy az első célnál belépőre húzza, rosszabb az egy célnál mindkét adaton (kivéve a 2R/4R felezést: +0,013 / +0,003, nem több a zajnál).
- A távolabbi cél irányba mutat: egy cél 3R +0,019 / +0,026R (t 1,3 / 1,7), cél nélkül +0,041 / +0,035R (t 1,0 / 0,8), de nagyobb visszaeséssel (50–60R és 81–95R a 41R és 56R helyett). A mérce (t 2,5) alatt van.
- Az alap a félretett 2015–2022-es adaton gyenge: flag +0,084R, turtle55 +0,020R, day_range (órás közelítés) +0,012R.

UTÓLAG HOZZÁADVA (20:00, Ádám kérdése; az eredmény ismeretében, ezért 16 próbának számít): 13–16. változat.
Legjobb: fele 3R, fele 5R, 3R után stop a belépőre: +0,141 / félretett +0,047R (javulás +0,027 t 1,3 / +0,023 t 1,2). Gyakorlatilag ugyanaz, mint az egy cél 3R (+0,133 / +0,051). A mércét (t 2,5) egyik sem éri el; visszaesés 52R / 81R a 41R / 56R helyett. A közelebbi első cél (1R, 1,5R) nem segít.
