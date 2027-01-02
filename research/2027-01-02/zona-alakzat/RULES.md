# Zóna + megerősítő alakzat (dupla csúcs/alj, fej-váll) – szabályok a futtatás ELŐTT

A második videó szerint a zónánál nem elég az elutasítás, alakzat kell. Adat, napok, zóna, költség, kilépés: mint az irany-zona-kanoc mérésben (ugyanaz a RULES.md), ezek nem változnak.

## Alakzat (5 perces gyertyák)
- DUPLA: az élő `double_top` szabály feltételei (két csúcs legalább 8 gyertyányira, eltérés < 0,35 %, a második csúcs óta legfeljebb 20 gyertya, zárás a nyakvonal alatt úgy, hogy az előző zárás még fölötte volt), de a szabály saját 5 perces trendszűrője NÉLKÜL, mert az irányt itt a zóna adja. Csúcsok: az élő kód `prepare()` fordulópontjai.
- FEJ-VÁLL: az élő `head_shoulders` szabály változtatás nélkül.
Eladásnál csúcsalakzat, vételnél aljalakzat (tükrözve).

## Belépő
Az első olyan alakzatjel 13:00–22:00 között (a jel gyertyájának zárása), amelynél:
- az alakzat stopja (a csúcs) >= a zóna alja, vagyis az alakzat a zónába ér;
- az alakzat utolsó csúcsa a zónát adó 15 perces gyertya zárása után van;
- addig egyetlen 5 perces gyertya sem zárt a zóna teteje fölött (13:00 óta).
Belépő a jel gyertyájának zárásán, stop = az alakzat stopja. Kihagyjuk, ha a stoptáv < a belépő 0,05 %-a. Naponta, piaconként egy kötés.

## Rács
{irány: teljes (heti+napi+4 órás), heti (csak a heti feltétel), nélkül} × {alakzat: dupla, fej-váll, bármelyik (amelyik előbb jön)} × {cél 3R, 2R}.
Fő cella: heti + bármelyik + 3R (a videóban az aranynál a heti irányt nézi). Átment, ha átlag > +5 €, n >= 100, mindkét félidő +, t >= 2. A többi cellának t >= 3.
Kimenet: mint az előző mérésben, piaconként és együtt.
