Rögzítve 2026-12-22, a futtatás ELŐTT.
Elfogadás: díj után átlag > +0.05R, legalább 100 kötés, mindkét időfél pluszos, t >= 2.
A) Arany nyitási sáv (NY): jelenlegi 13:30 UTC fix  vs  9:30 New York-i idő (télen 14:30 UTC). Minden más azonos.
B) Napi egy sávkitörés: arany M15, sáv 0:00–8:00 Berlin, első záró a sávon kívül 8–16 óra közt, stop a sáv túloldala, 2R, zárás 21:00. DAX H1: sáv 9–10 Berlin, belépés 15:00-ig, zárás 17:00. Változat: (1) szűrő nélkül, (2) csak az EMA200 meredekség irányába.
C) AUDCAD, NZDCAD H1 visszatérés: (1) a labor bb_fade szabálya, (2) z-pont: 100 gyertyás átlagtól 2.5 szóráson kívül volt az előző záró, most visszazár: cél az átlag, stop 2 ATR, max 96 gyertya.
D) Olaj (USO, benne a határidő-görgetés költsége): (1) minden hónapban az elmúlt min. 5 év azonos hónapjának átlagos iránya, (2) long február 1. – június 30.

Rögzítve 2026-12-22 dél, a futtatás ELŐTT (részvények, napi, stock_daily 2016-tól, ETF-ek nélkül, belépés másnapi nyitón, oda-vissza költség 0,10%).
FONTOS torzítás: a 107 papír a MAI nagyok listája (túlélők), ezért minden long szabály szépít. Csak az alaphoz mért TÖBBLET számít.
E) Éves csúcs: záró = 252 napos legmagasabb záró, és az előző 20 napban nem volt ilyen. SPY > 200 napos átlag. Stop 3 ATR20, a legmagasabb záróhoz húzva (csak záróra), max 126 nap. Változat: 55 napos csúcs.
   Alap: ugyanaz a kilépés, ugyanazok a papírok, minden napi belépés (SPY szűrővel).
   Elfogadás: átlag > +0.05R, többlet az alaphoz > 0, a hónapra csoportosított többlet t >= 2, mindkét időfél többlete +.
F) Relatív erő: hónap végén 12-1 havi hozam szerint a 10 legerősebb, egyenlő súly, 1 hónapig; SPY < 200 napos átlag alatt készpénz (változat: szűrő nélkül).
   Alap: az összes papír egyenlő súllyal. Elfogadás: havi többlet t >= 2, mindkét időfél +.

Rögzítve 2026-12-22 15:10, a futtatás ELŐTT (bnchthm.fx reel: „How to use FIB with Time & Price", EURUSD 15p, három példa a képernyőképekről).
G) Fibonacci + időpont: londoni idő szerint 6:00-tól a belépési időig a nap csúcsa és mélypontja adja a lábat; irány: amelyik később volt (későbbi mélypont = short). Szűrő (A): a láb vége áttöri az ázsiai sáv (0–6 óra) azonos oldalát; (B): szűrő nélkül.
   Belépés limittel a láb 61,8%-os visszahúzásánál (változat: 70%), a belépési időtől 2 és fél órán át; ha az ár a belépés előtt új szélsőt csinál, a láb hosszabbodik; ha átüti a láb elejét (100%), nincs kötés. Stop 100%, cél −61,8%, legfeljebb 24 óra.
   Belépési idő: 13:30 / 14:00 / 14:30 (a videó időpontjai). Ellenőrzés: ugyanez 10:30-kor és 16:30-kor, hogy az időpont ad-e valamit.
   Egy gyertyán belül a stop előbb van, mint a cél; a belépő gyertyán cél nem számít. Díj: lib/costs.ts.
   Fő változat: A, 13:30, 61,8%, EURUSD. Elfogadás: átlag > +0.05R, legalább 100 kötés, mindkét időfél +, t >= 2. A többi cella csak tájékoztató; arany ugyanígy.
   Adat: EURUSD helyett EURUSDT (Binance, 15p, 2022-től, hétvége nélkül); arany MT5 15p.

G2) Rögzítve az első futás UTÁN, a második ELŐTT: a G szabály a videó három példájából csak egyet adott vissza (EURUSD −0,198R, t −2,83, elutasítva), mert a trader az utolsó szerkezettörő lökést méri, nem a napi szélsőértékeket.
   Láb: londoni 0:00-tól k gyertyás fordulópontok; az utolsó megerősített fordulópont áttörése adja az irányt; a láb eleje a fordulópont óta elért ellenoldali szélsőérték, a vége az azóta elért szélső. A k értékét (2, 3, 4) KIZÁRÓLAG az dönti el, melyik adja vissza a legtöbb példát (irány és belépés), az eredményt nem nézve. Minden más változatlan (13:30 / 14:00 / 14:30, 61,8% / 70%, ellenőrzés 10:30 és 16:30). Fő változat: 13:30, 61,8%.
   Eredmény: k = 2 adta vissza mindhárom példát (irány és belépés). EURUSD 13:30, 61,8%: 788 kötés, −0,291R, t −4,98, nyerő 20% (nullához kb. 28% kellene). ELUTASÍTVA. EURUSD mind a 6 fő cella negatív; arany −0,10…+0,03R, |t| < 1,7.

H) Rögzítve 2026-12-22 15:55, a futtatás ELŐTT (Ádám kérdése: miért nem kapunk el egy 1 óra alatti 45 $-os aranyfordulatot). Arany 15p, MT5 2022-09-től, belépés 8–22 óra (Bécs).
   Gyors fordulat: az elmúlt 6 gyertyán belül 96 gyertyás (egynapos) mélypont, és a záró legalább X ATR(14, a mélypontnál mérve) magasabb nála; belépés long a zárón, stop a mélypont, cél 1,5R, max. 24 gyertya; tükörben short. X = 3 / 4 / 5, fő: 4. Mélypontonként egy belépés, egyszerre egy kötés.
   Elfogadás: > +0.05R, 100+ kötés, két időfél +, t >= 2.
   Eredmény: X=4: 218 kötés, −0,084R, t −1,51; X=3 −0,061R (496); X=5 −0,102R (112). ELUTASÍTVA.
