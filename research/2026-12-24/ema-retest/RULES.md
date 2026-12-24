# „EMA breakout + retest” (NikoX nyilvános példái) aranyon. Rögzítve a futtatás ELŐTT, 2026-12-24 18:05.
A fizetős szabályait nem ismerjük; ez a két nyilvános ábrájának a mi olvasatunk (arany 1h vétel dec. 24-én, 5p eladás nov. 23-án).
Adat: arany 15p 2022-09-tól; 1h ebből és régebbi 1h 2015-től (külön). 5 perces adatunk nincs. Nap: 17:00 New York-tól.
Vétel (eladás tükrözve): az elmúlt 24 gyertyában az ár az előző napi mélypont alá ment (söprés). Utána egy gyertya az EMA fölött zár úgy, hogy az előző alatta zárt (áttörés). Belépő: az áttörés utáni 2.–12. gyertyában az EMA (az előző gyertya végi értéke) első érintésekor, limit áron.
Érvénytelen, ha közben az ár a stopot eléri vagy egy gyertya az EMA alatt zár.
Stop: S1 = az áttörő gyertya alja; S2 = a söprés óta elért mélypont. Ha a kockázat < 0,03% , nincs kötés. Cél: 2R. Időkorlát 100 gyertya.
EMA: 20 (ő nem írja ki; szomszédok: 9, 50). Belépés csak 8–22 Bécs között; egyszerre egy kötés. Egy gyertyán belül a stop van előbb; a belépő gyertyán cél nem teljesülhet. Díj, csúszás: lib/costs.ts (stop csúszik, limit és cél nem).
Változatok: söpréssel / söprés nélkül. 2 idősík × 2 stop × 2 = 8 cella. Elfogadás: > +0,05R, 100+ kötés, mindkét félidő +, t >= 2,7, és az EMA 9 / 50 szomszéd is pluszos, a régi 1h adaton is pluszos.
Ami nem megy át, abból nem lesz szabály.

EREDMÉNY (2026-12-24): NEM MENT ÁT egyik cella sem. 15p: mind a 4 cella mínuszos, a szomszédok is, díj nélkül is. 1h legjobb: söpréssel, S2, EMA20: 363 kötés, 40% nyerő, +0,089R, t 1,22; a régi adaton +0,039R (632 kötés, t 0,70), az EMA 9 és 50 szomszéd nem pluszos az új adaton. Nem lesz belőle szabály.
