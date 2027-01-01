# UI / UX audit — a napló mind a 11 nézete (2027-01-01, Ádám kérésére)
Módszer: helyi futtatás valós adattal (a napló, az üzenetek és a Coach sorai az adatbázisból), 1440×900 és 390×844 képernyőn; minden nézet teljes oldalas képe és gépi mérés (measure.json: betűméret, kontraszt, érintőfelület, túlcsordulás, magasság). Nem látott: az éles oldal Ádám gépén; a Közösségi kártyák (belépés kell hozzájuk).

## Ami rendben van
- Vízszintes túlcsordulás 0 mind a 22 képen. Kontraszthiba 1 (Naptár, 4,4:1). Név nélküli gomb 1 (Stratégiák).
- Egységes sötét arculat, jó számtipográfia, a fő számok nagyok. A Napló négy KPI-kártyája és a Stratégiák oldal tiszta.

## Fő megállapítások (fontossági sorrendben)
1. EGY PIACRÓL HAT IRÁNY-ÍTÉLET, részben ellentmondók. Bitcoin kártya, ugyanabban a percben: „4 óra ↗" nyíl, „Inkább föl" (AI asszisztens sora), „Vegyes kép, 0 jel föl, 1 le" (élő elemzés), „Inkább esik, −42 pont" (pontszám), „Irány: fele-fele", „15 perc le · 1 óra föl · 4 óra föl · 1 nap le", a Piacfigyelőben „Kivárás", a Coachon „Vegyes". Hat külön számítás (J.lean, elemzes.LEAN, pontozas, J.trend, fourTrends, terv.bias), hat külön szókészlet.
2. ÖT SZINTRENDSZER ugyanarra a piacra, más számokkal. Arany: Coach sáv 3570,0–3588,9, padló 3553–3559, plafon 3607–3614; Piacok kártya Tető 3594,17 / Padló 3570,95; Terv 3565,9 / 3601,9; Élő elemzés saját szintjei; Chart „Szintek" kártya.
3. A PIACOK OLDAL TÚL HOSSZÚ: 3372 px gépen, 8500 px telefonon (10 képernyő). 13 kártya, 457 szövegelem, 83 vezérlő. Egy piackártyán 8 blokk. Az NFP-sor mind a 9 kártyán ott van. A „Hányszor volt igaza" 47–62 %, a kártya maga írja, hogy fej vagy írás. A napi változás háromszor szerepel (24 óra csík, Piacfigyelő, kártya).
4. TELEFONON A LÉNYEG MÉLYEN VAN. Coach: az üzenetek 1647 px-nél kezdődnek (két képernyő), előttük a 360 px-es gömb. Chart: a grafikon 1216 px-nél kezdődik (gépen 701 px-nél, 900-as képernyőn alig látszik). Menü: 11 pont egy sorban, 682 px széles a 378 px-es sávban, 5 pont (Szokások, Számlák, Naptár, Riport, Közösségi) nem látszik görgetés nélkül; a felirat 11 px.
5. IRÁNYÍTÓPULT: a saját számok (Mai állapotod, Mozgástér) a négy piackártya alatt vannak, telefonon 1500 px-nél. A „Pénzmozgás" ugyanazt mutatja, mint a kártyák százaléka.
6. RÉGI SZÁMLA ADATAI MINDENHOL: −3809 € öt oldalon (Irányítópult, Napló, Riport, Számlák, Naptár), −6194 € a Szokásokon és az Irányítópulton, „15 kötés vár értékelésre". Ez az FTMO-számla december 30-i napja; az új demó bekötéséig ez látszik.
7. DUPLIKÁCIÓK: naptár és nagy adatok 5 helyen (Irányítópult, Chart, minden piackártya, Naptár, Coach); Mozgástér 2 helyen; „MT5 utoljára" minden oldalon kétszer (fent és lent); két üzenetrendszer (csengő a Telegram-naplóval és a Coach üzenetei); kötés-statisztika három oldalon (Napló, Riport, Szokások) átfedő tartalommal; szabályok eredménye két helyen (Stratégiák: hosszú teszt; Coach Napi áttekintő: élő eredmény).
8. ARCULATI RENDSZER: 24 féle betűméret (10,5–34 px, köztük 12,5 / 13,5 / 14,5), 16 féle lekerekítés, 46 hex szín és 65 rgba, 228 osztály egy 95 000 karakteres CSS-ben, 62 media-lekérdezés. 13 px alatti szöveg: Piacok 33 (telefonon 44), Naptár 24. 44 px-nél kisebb érintőfelület: Piacok 63, Chart 54 (40×40-es eszközgombok), Napló 33 (24 px magas „Kitöltöm" linkek); 24 px alatt: Piacok 29 (72×20 és 54×18 px-es súgógombok).
9. ÜRES ÉS RITKA ÁLLAPOTOK: a Napló 15 kötésnél 13 hetes hőtérképet (1 kitöltött nap), heti és órás oszlopokat (1–2 oszlop) és ötből három üres tengelyű radart mutat. Zárt piacnál a Stratégiák listája 11-szer írja ki, hogy „zárva".
10. HÍREK: angol címek magyar oldalon; a „Hírek · Bitcoin" és az Anthropic kártya geopolitikai hírt mutat; az arany és az ezüst kártyán ugyanaz a hír.
11. COACH GÉPEN: a jobb oszlop (üzenetek) 700 px után véget ér, alatta 900 px üres; a gömb a legjobb helyen 450 px-t foglal, információ nélkül.
12. NAPTÁR GÉPEN: az első kártya bal széle levágva; a fejléc „2026. december" január 1-jén (telefonon „2027. január"); 1000 px szélességben 5 elem, három magasságban szétszórva. A telefonos lista jobb.

## Hibák
- JAVÍTVA: az Irányítópult Coach-kártyája üres „Ethereum" üzenetet mutatott (a percenkénti kép sora).
- A fentiekből hiba: 12 (levágott kártya, hónapnév).

## Javasolt sorrend
A. Egy ítélet, egy szintrendszer: piaconként egy irány (a Terv „Vétel / Eladás / Kivárás"-a, mert az a napi+heti trend, amelyről mérésünk van) és egy szintpár; a többi számítás a részletek ablakába megy vagy megszűnik.
B. Piacok oldal rövidítése: a kártya 3 blokk (ár, irány, két szint) + egy gomb a részletekhez; NFP egyszer az oldal tetején; „Hányszor volt igaza" ki.
C. Telefon: alsó menü 5 ponttal (Irányítópult, Coach, Chart, Piacok, Több); Coachon az üzenetek a gömb fölé vagy fülre; Charton a három infókártya a grafikon alá.
D. Irányítópult: felül a saját számok (egyenleg, ma, mozgástér, nyitott kötés), alattuk a Coach utolsó jelzése, lent a piacok; Pénzmozgás ki.
E. Összevonás: Napló + Riport + Szokások egy oldal három füllel; Naptár gépen is lista.
F. Arculati rendszer: 7 betűméret (12, 13, 14, 15, 18, 22, 34), 4 lekerekítés (8, 12, 16, 24), színek változókba; legkisebb szöveg 13 px; érintőfelület legalább 40 px.

## Elvégezve: 1–2. pont (január 1., délután)

- **Egy ítélet piaconként.** A kártyán, a Piacfigyelőben, a Coach piacválasztóján és „Irány" kártyáján ugyanaz a három szó áll: Inkább vétel / Inkább eladás / Kivárás (`WORD` a `lib/terv.ts`-ben). A forrás a terv (napi és heti trend egyezése): a Coach percenkénti képe, ha van, különben a Piacfigyelő óránkénti jegyzete (`findPlan`).
- **Egy szintpár.** A kártyán a terv két órás zárási szintje áll egy helyzetjelző sávval. A napon belüli tető/padló és a napi csúcs/mélypont mondat kikerült; a terv szintjei ezeket tartalmazzák.
- **Piacok oldal.** Kártyánként ár, ítélet, két szint, egy „Részletek" gomb. Gépen 3 372 → 1 949 px, telefonon 8 500 → 4 838 px (kilenc piaccal mérve).
- **Részletek ablak.** Egy helyen: terv, rövid táv (élő elemzés), pontszám és idősíkok, következő adat, friss hír. Az „AI asszisztens" és az „Élő elemzés" külön ablaka megszűnt.
- Kikerült: a négyórás nyíl a pöttyökkel, a „24 óra alatt" sáv, a „Hányszor volt igaza" sor, kártyánként a következő adat (egyszer áll az oldal tetején). A Piacfigyelő nem ismétli a fent kártyán szereplő piacokat.
- Terv nélküli piacoknál (részvények) a kártya „Nincs terv"-et ír a napi és a négyórás trend tényével.

Ellenőrizve helyben, valós adattal, 1440 és 390 px szélesen: nincs vízszintes túlcsordulás, nincs konzolhiba; 317 teszt zöld. Élesben nem láttam: a Vercel 13:56-kor letiltotta a projektet (402 DEPLOYMENT_DISABLED).
