# Arany trendkövető, amely a visszapattanást kivárja — rögzítve 2026-12-25 09:30, a futtatás ELŐTT
Ádám ötlete: esésben elad, a visszapattanás alatt nem köt, és csak akkor lép vissza, amikor újra esik. Ugyanez tükrözve emelkedésre.
Adat: arany 1 óra, javított órával, 2015-01 → 2026-12-22, 4 órás gyertyákra összevonva. Nap: New York-i 17 órától. ÚJ = 2022-09-14-től, RÉGI = előtte.
Trend (tegnapi napi adatból): ESŐ, ha a záró az N napos átlag alatt van ÉS az átlag 5 napja lejjebb van; EMELKEDŐ tükrözve. N = 20, 50, 100.
D = napi ATR(14), tegnapi. 1R = 2 D.
Belépés eső trendben (4ó záró, 8–22 óra Bécs, következő gyertya nyitóján):
 A „pár nap”: a záró az utolsó 2 nap (12 gyertya) mélypontja alatt.
 B „szint”: a záró az utolsó 10 nap (60 gyertya) mélypontja alatt.
 C viszonyítás, kivárás nélkül: belép, amint a trend eső lesz, és a trend végéig marad (nincs stop).
Visszapattanás (A, B): ha az ár a belépés óta mért legalacsonyabb zárótól 2 D-t emelkedik, a kötés kiszáll (stopként, gyertyán belül is). Utána nincs kötés, amíg az A, illetve B feltétel újra nem teljesül, és a trend még él. Kilépés akkor is, ha a trend megszűnik.
Díj: spread, jutalék, kamat, csúszás kétszer (mint t.py). 9 cella, mind két iránnyal, külön is kiírva.
Elfogadás: ÚJ > +0,05R, >= 100 kötés, mindkét fele +, RÉGI > +0,05R, t >= 2,8. 2–2,8: jelölt.
Külön megnézem a 2026-os esést (január 28-tól), de ez nem elfogadási feltétel: ebből jött az ötlet.
Mérés: hány napig tart egy visszapattanás eső trendben (N=50)? Kezdete: a záró 2 D-vel a trend legalacsonyabb zárója fölött; vége: új legalacsonyabb záró, vagy a trend megszűnik.

## EREDMÉNY (2026-12-25): egyik cella sem ment át (kevés kötés, t < 2,8); számok: result.txt
- A kivárás segít a folyamatos tartáshoz (C) képest a régi időszakban: A/B mind a hat cellában +0,08…+0,19R, C −0,01…+0,09R; a legnagyobb visszaesés is kisebb.
- Legjobb: 100 napos átlag, A („pár nap”): ÚJ +0,694R (54, t 2,4), RÉGI +0,173R (88, t 1,4).
- A haszon főleg a vételi oldalé; az eladás gyenge.
- 2026-os esés: a kivárás nem segített, a végig tartott eladás (50 nap, C) többet hozott, 2 kötésből +4,7R, mint az A 9 kötése (+1,2R).
- Visszapattanás eső trendben (50 nap, >= 2 napi ATR): 19 eset, 5 folytatódott, 14-nél a trend megszűnt; a mélyponttól az új mélypontig közép 11 nap; mérete közép 6,2%.

## A laborban (2026-12-25, Ádám: „Tedd be”)
lib/goldpause.ts, 100 napos átlag, A változat, csak labor, tizedannyi kockázat, a következő új jeltől. Élő kód és teszt: 142 / 142 kötés, a belépők közül 139 egyezik gyertyára; a régebbi napokat 4 órás gyertyákból veszi (gyorsabb), ebből jön az eltérés. Áttekintés 20 lezárt kötésnél és évente; addig nem változtatunk rajta.
