# Összekevert arany és emelkedő-piac robot — rögzítve 2026-12-25 10:50, a futtatás ELŐTT (Ádám két ötlete: „Futtasd le.”)
Arany 15 perces, 2012-05 → 2022-03 és 2022-09 → 2026-12 (lásd ../old-years). A robot szabályai C++-ban (ugyanaz a kód, mint az MT5-ben), költség, 8–22 óra, egyszerre egy kötés, napi fék, Teknős csak trenddel, 0,75%, 2% esésnél fele, félúton vissza. Előbb a valódi adaton egyeznie kell a Python-méréssel.
1) ÖSSZEKEVERT ADAT. Az árat a gyertyák elmozdulásaiból rakjuk újra össze, az idő-szerkezet (napszak, hét napja) marad.
   a) gyertyánként keverve (azonos hét-idősáv, véletlen hét): nincs trend, nincs mintázat. Itt a robotnak nagyjából a költséget kell buknia. Ha nyer: hiba van a mérésben.
   b) egész hetek véletlen sorrendben; c) 4 hetes blokkok véletlen sorrendben (visszatevéssel). Minden fajtából 300 út, külön a régi, az új és az összes évből, 4 év hosszan.
   Kiírjuk: € / kötés 1000 € kockázatnál (közép és 5–95%), és a vizsga (10% + 6%, napi 3%) átmenését.
   Olvasat: a valódi eredmény akkor több a véletlennél, ha a gyertyánként kevert utak 95%-a fölött van.
2) EMELKEDŐ PIAC. „Be van kapcsolva”: napi záró az 50 napos átlag fölött, és az átlag magasabb, mint 5 napja (tegnapi adat). Csak vétel.
   V1: bekapcsoláskor vesz, stop 3 napi ATR, a legmagasabb zárótól követve, kiszáll, ha kikapcsol. V2: bekapcsolva a 48 órás csúcs áttörésére vesz, stop 2 napi ATR követve, kiszáll, ha kikapcsol. V3: az öt robotszabály csak vételei, csak bekapcsolva.
   Elfogadás: átlag > +50 €, legalább 100 kötés (V1-nél 30), 2012–2016, 2017–2022 és 2022–2026 mind pluszos, t >= 2.
3) A FORGATÓKÖNYV: 3592 $-ról induló, 4 hetes blokkokból kevert egyéves utak (összes évből), 1500 darab. „Bejön” = előbb éri el a 4500 $-t, mint a 3200 $-t, egy éven belül. Kiírjuk, mennyit hoz 600 € kockázattal a mostani robot, V1, V2, V3 azokon az utakon, ahol bejön, ahol nem, és összesen. Az esély a múlt mozgásaiból jön, nem jóslat.

## EREDMÉNY (2026-12-25), részletek: result.txt
1) Gyertyánként keverve a robot veszít (összes év −32 €/kötés, 5–95%: −89…+26), a mérés tehát nem ad hamis nyereséget; a valódi +41 € a kevert utak 97%-ánál jobb. 4 hetes blokkokkal az összes évből: közép +37 €, vizsga 62%; csak az új évekből 95%, csak a régiekből 31%.
2) V1, V2, V3 nem felel meg: V1 +117 / +482 € (57 / 23 kötés), V2 +48 / +646 € (75 / 42), V3 +24 / +220 € (599 / 408); 2012–2016-ban V1 és V2 veszteséges, a régi t mindenhol < 1.
3) 1500 kevert év 3592 $-ról: előbb 4500 $ 27%, előbb 3200 $ 36%, egyik sem 37%. 600 €/kötés: a mostani robot +7 956 €, ha bejön, +6 700 €, ha nem; V3 +7 644 / +1 402; V2 +2 639 / −28; V1 +1 491 / −134. Külön emelkedő-piaci robot nem ad többet a mostaninál.
