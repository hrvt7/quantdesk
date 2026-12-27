# Piacállapot-jelző: a kitörések tartása és a trendes napok (szabályok a mérés előtt, 2026-12-27)

Ádám kérése: a rendszer minden piacon vegye észre, ha mostanában a kitörések nem tartanak ki, vagy ha szokatlanul sok / kevés a trendes nap, és hívja fel rá a figyelmet. Csak akkor szóljon, ha tényleg kilóg.

**Kitörés (napi gyertyából):** a mai nap a tegnapi csúcs fölé ment; kitartott, ha a nap a tegnapi csúcs fölött zárt. Lefelé tükrözve a tegnapi mélynél. Egy napon mindkettő lehet.
**Trendes nap:** a nyitó és a záró távolsága legalább a napi sáv 60%-a.
**Állapot:** az utolsó 20 lezárt nap aránya. **Kilóg:** az előző 250 nap ugyanilyen 20 napos arányai között az alsó vagy a felső 10%-ban van. Más ablakot nem próbálok.

**Kérdés 1 (jelez-e előre):** a kilógó állapot utáni 10 napban a kitartási arány (illetve a trendes napok aránya) ugyanabba az irányba tér-e el a piac átlagától. Különbség = felső állapot után mínusz alsó állapot után.
**Piacok:** bitcoin, ether, arany, QQQ, 27 devizapár. Egymást nem fedő 10 napos szakaszok, a t a naptári szakaszok szerint csoportosítva (a devizapárok együtt mozognak).
**Elfogadás:** különbség > 0, t ≥ 3, mindkét félidőben pozitív, és a nem deviza piacokon is pozitív. Csak ekkor írhat ki tanácsot („ne üldözd a kitörést"). Ha nem megy át: a jelző leírás marad („mostanában ennyi tartott ki"), tanács nélkül, és ezt oda is írjuk.
**Kérdés 2 (véletlen):** a kilógó értékek gyakorisága és tartóssága összekevert napokkal összevetve.

**Kérdés 3 (az első két eredmény UTÁN, a futtatás előtt írva):** ha a mostani állapot nem jelez előre, a piac hosszú távú aránya állandó-e? Piaconként és irányonként (csúcs fölfelé, mély lefelé) az első és a második félidő kitartási aránya; akkor írható ki, ha a félidők közötti rangkorreláció > 0,5, és az első félidőben az átlagtól |t| > 2 piacok legalább 80%-a a másodikban is ugyanazon az oldalon van.

## Második kör: a tegnapi csúcs áttörése mint kötés (a perces futtatás ELŐTT írva)
Ötlet: a napi adaton a tegnapi csúcs fölött vett és a nap végén eladott pozíció átlagban pluszos volt (BTC, ETH, arany; díj nélkül). Ezt az irányt tehát már láttuk; a perces mérés dönti el, marad-e belőle valami.
Vétel stop-megbízással a tegnapi csúcson (ha a nap fölötte nyit: a nyitón), naponta egyszer; eladás tükrözve a tegnapi mélynél. Nap: UTC (arany: New York 18:00-tól). Stop: 0,5 × az előző 14 nap átlagos sávja. Kilépés a nap utolsó percén. A belépő percén a stop is ütheti (ha a perc alja eléri: bukó). Stop résnél a perc nyitóján.
Költség: BTC, ETH 0,095% oda-vissza, arany max(0,40 $; 0,013%). Eredmény 1000 € kockázatra.
Kontroll: ugyanaznap ugyanabban a percben ugyanez az ellenkező irányba, és vétel véletlen percben azokon a napokon, amikor nem volt áttörés.
Fő próba: vétel, piaconként; elfogadás > +50 €, t ≥ 3, mindkét félidő +, 2025-től is +. Tájékoztató: eladás, stop 0,25 és 1 ×, csak ha a 20 napos átlag fölött jár.

## EREDMÉNY
1. **Állapotjelző: ELUTASÍTVA.** Kitörések tartása: a kilógóan jó és a kilógóan rossz 20 nap utáni 10 nap különbsége +1,6 pont (t 2,6), a második félidőben −0,4, a nem deviza piacokon −2,5. Trendes nap: +2,2 pont (t 4,1), de a nem deviza piacokon −0,3. A „kilógó" állapot az esetek 25 / 33%-ában fordul elő, összekevert napokkal 24 / 35%-ban: a jelző nagyrészt a véletlenre csipogna. A napló felületére ezért NEM került be.
2. **Hosszú távú arány: nem ment át** (rangkorreláció 0,57, de csak 77% marad ugyanazon az oldalon a kért 80 helyett; az EUR/USD régi napi adata gyanús).
3. **Kötésként, vétel a tegnapi csúcs áttörésére, stop 0,5 napi sáv, nap végi zárás:** BTC +76 € (t 2,2), ETH +87 € (t 2,4), arany +53 € (t 2,2) kötésenként díj után, mindkét félidő és 2025-től is plusz mindhárom piacon. Az előre írt t ≥ 3 piaconként NEM teljesült, ezért nem bizonyított. Az eladási oldal sehol nem működik. Az irányt a napi adaton már láttuk, tehát ez nem teljesen független próba. Csúszás nincs benne.
