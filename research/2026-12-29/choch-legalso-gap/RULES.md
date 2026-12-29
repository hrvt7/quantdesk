# Irányváltás után limit a mozgás LEGALSÓ gapjénél, cél a letört szint (leírva a mérés ELŐTT, 2026-12-29 06:55)
Forrás: Ádám két képe Craig Percoco videójából (belépő 135,91, stop 135,44, cél 140,33, mélypont 134,61). Előzmény: ../choch-fvg (törő gyertya gapje, stop a mélypont alatt) ELUTASÍTVA. Eltérés: mélyebb belépő, stop a gap alatt, cél szint. Vétel leírva, eladás tükrözve.
Adat: 5 perces gyertya 1 percből; BTCUSDT, ETHUSDT 2020-01 -> 2026-12-21, arany 2009-03 -> 2026-12-18.
JEL: ugyanaz, mint előbb: 3-3 gyertyás fordulópontok, a legutóbbi csúcs alacsonyabb az előzőnél, és egy gyertya először zár fölötte.
GAP: a letört csúcs óta mért mélypont gyertyájától a törő gyertyáig (és a következőig) az ELSŐ, vagyis legalsó fair value gap, amelyet az ár a jelig nem töltött be félig. Ha nincs, nincs kötés.
BELÉPŐ: limit a gap közepén; 12 órán át (144 gyertya) él; törlődik, ha előbb eléri a célt. Teljesül, ha az ár a limit alá megy.
STOP, két változat: S1 = a gap alja alatt a gap magasságával (a képen a mélypont fölött van); S2 = a mélypont alatt (kontroll). Legalább 0,25 ATR14 távolság. A teljesülés gyertyáján a stop számít.
CÉL, három változat: T1 = a legutóbbi letört alj: a jel előtti megerősített aljak közül a legközelebbi, amely a letört csúcs FÖLÖTT van, 3 napra visszamenőleg, és legalább 3R; T2 = fix 4R; T3 = T1, de 2R után a stop a belépőre kerül. Lejárat 24 óra.
IRÁNY: N = mindkettő; F = csak az előző UTC nap gyertyája ellen (a képen eső nap után vesz: a 4 órás BEARISH).
KONTROLL (V): ugyanakkora stop és cél R-ben, véletlen időpontban piaci áron, ugyanabba az irányba (5 húzás kötésenként).
KÖLTSÉG: kripto 0,08 % oda-vissza; arany 0,35 $ 3600 $-nál arányosan.
CELLÁK: 3 piac x 2 stop x 3 cél x 2 irány = 36. FŐ PRÓBA: S1 + T1 + N.
ÁTMENT: > +0,05R, >= 100 kötés, mindkét félidő +, naponként összevont t >= 3,5, és veri a V kontrollt.

## EREDMÉNY: ELUTASÍTVA (2026-12-29)
36 cellából 0 ment át, díjjal mind negatív. Fő próba (S1 + T1 + N): BTC −1,491 R (2193 kötés, 13,2 % nyerő), ETH −0,994 R (2092, 14,7 %), arany −0,529 R (3451, 14,1 %). A cél mediánja 5,5R.
Díj nélkül: BTC −0,089, ETH −0,024, arany −0,087 R; a véletlen időpont ugyanekkora stoppal és céllal +0,115 / +0,083 / −0,031 R. A belépő tehát nem jobb a véletlennél.
A gap alatti szűk stop (S1) minden fix 4R párban rosszabb a mélypont alattinál (S2): BTC −0,777 / −0,403, ETH −0,556 / −0,217, arany −0,265 / −0,131 R.
Díj nélkül egyetlen cella jut át: ETH S2 T2 N +0,087 R (t 5,4); díjjal −0,217 R.
Korlát: „legalsó gap" és „letört szint" a képből levezetett definíció, a szemre hozott választásai nincsenek benne.
