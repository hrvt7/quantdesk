MÁSODIK KÖR, rögzítve 2026-12-23 07:55, a futtatás ELŐTT (Ádám: több jel alapján döntő rendszer hosszabb idősíkon).
Már ismert az első körből: 1ó és 4ó gyertyán, 2 ATR stoppal és 4 ATR céllal a pontozás −0,084R és −0,015R volt. Ezt nem ismétlem.
Új: 4 órás és napi gyertya, hosszabb tartás. Jelek és a 7 csoport: változatlan (RULES.md), gyertyák nélkül a stratégiák között; napin a napszakhoz kötött szabályok (orb, day_range, pd_sweep) kimaradnak.
Belépés: 5 pont (devizánál 4), amikor az előző gyertyán még nem volt meg; záróáron, részvénynél a következő napi nyitón. Stop 3 ATR(14), a legjobb záróhoz húzva (csak kedvező irányba, zárókor frissül), célár nincs, legfeljebb 120 gyertya. R = 3 ATR. Piaconként egy kötés.
W1) 4ó: arany, BTC, ETH, 10 deviza. W2) napi: ugyanezek. W3) napi, 107 részvény (stock_daily, 2016-tól, ETF-ek nélkül), vétel és eladás.
W4) napi részvény, tanult súlyok: LightGBM (300 fa, 15 levél, 0,03, levelenként 500), évente újratanítva az előző évekből 2019-től, belépés, ha a becslés − díj > +0,05R.
Díj: tradeCost + két csúszás; részvénynél oda-vissza 0,10% és éjszakánként a V finanszírozása (lib/costs.ts).
Torzítás: a 107 papír a mai nagyok listája, ezért a részvényeknél az számít, mennyivel jobb a kötés, mint az AZNAPI ugyanilyen irányú átlagos kötés az összes papíron (többlet).
Elfogadás: 4 próba, átlag > +0,05R díj után, 100+ kötés, két időfél +, t >= 2,5, hónapra csoportosítva (a hosszú, egymást átfedő kötések miatt). W3 és W4: a többletre is ugyanez.
Tájékoztató: 6 pont; csak vétel; csak eladás; pontszámonkénti átlag.
Adatjavítás az első futás után: az SMCI 2019–2020-as szakaszán közel nulla ingás volt (R több millió), ezért ATR > az ár 0,1%-a feltétel került be; a szabályokon nem változott semmi.

EREDMÉNY (2026-12-23): mind a 4 próba ELUTASÍTVA. W1 4ó +0,038R (1687 kötés, t 0,85, első időfél −0,061R); W2 napi −0,046R (202, t −0,5); W3 napi részvény −0,046R (5047), többlet az aznapi átlaghoz +0,002R (t 0,2); W4 tanult −0,054R (6716), többlet −0,002R.
A részvényvételek +0,11R-je a piac emelkedése és a mai nagyokból válogatott lista: a jelek ehhez semmit nem tesznek hozzá.
Élő mérés 2026-12-23-tól: a W1 (4ó) a laborban fut (lib/confluence.ts), rendes labor-kockázattal, Ádám kérésére, NEM bizonyított szabályként. Az élő kód 300 gyertyából számol; a kutatás jeleinek 96%-ával egyezik (1608-ból 1539), ellentétes jel 0.
Felülvizsgálat: 100 lezárt kötésnél. Marad, ha az átlag > +0,05R; különben kikerül.
