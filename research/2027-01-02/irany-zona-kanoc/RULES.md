# Irány + zóna + kanóc (a videóban elmondott belépő) – szabályok a futtatás ELŐTT

Forrás: egy videó elején elmondott EUR/JPY kötés. Egy példa, nem adat; itt szabályba írva mérjük.

## Adat
/tmp/sf/{BTC,ETH,GOLD}.f64, 5 perces gyertyák. BTC/ETH 2020-01 – 2026-12-30, arany 2012-01 – 2026-12-24. EUR/JPY adatunk nincs, azt nem mérjük.
Idő: bécsi (Europe/Vienna). Nap = bécsi naptári nap. Arany: csak hétfő–péntek.

## Irány (csak lezárt gyertyákból, a döntés 13:00-kor)
Eladás, ha mindhárom igaz (vétel tükrözve):
- heti: az utolsó lezárt hét (hétfő 0:00 UTC-től) esőn zárt, és a zárása az előző hét testének alja alatt van;
- napi: az utolsó lezárt nap (UTC nap) csúcsa és mélypontja is lejjebb van, mint az azt megelőzőé;
- 4 órás: a 13:00 előtt utolsónak lezárt 4 órás gyertya (UTC rács) esőn zárt.

## Zóna
A nap 0:00–13:00 közti 15 perces gyertyái közül az irány szerinti legnagyobb testű (eladásnál legnagyobb nyitó−záró). Kell hozzá: teste > 0.
Zóna alja = a gyertya nyitója; teteje = a gyertya és az előtte lévő 15 perces gyertya csúcsa közül a nagyobb.
A zóna csak akkor él, ha a gyertya zárása és 13:00 között egyetlen 5 perces gyertya csúcsa sem érte el a zóna alját.

## Belépő (5 perces gyertyák, 13:00–22:00)
- KANÓC (fő): az első olyan 5 perces gyertya, amelynek csúcsa >= zóna alja, zárása < zóna alja, és a zárása a gyertya alsó felében van. Belépő a záráson. Stop = a zóna első érintése óta látott legmagasabb csúcs + a zóna magasságának 10 %-a.
- ÉRINTÉS (összehasonlítás): eladás a zóna alján, amikor az ár először eléri (rés esetén a nyitón). Stop = zóna teteje + a magasság 10 %-a.
Ha belépő előtt egy 5 perces gyertya a zóna teteje fölött zár, aznap nincs kötés. Naponta és piaconként egy kötés.
Kihagyjuk, ha a stoptáv < a belépő 0,05 %-a.

## Kilépés
Cél 3R (fő) és 2R. Stop és cél egy gyertyában: stop. Rés: a nyitón teljesül. Legfeljebb 24 óráig tart, utána zárás a záróáron (aranynál hétvége előtt az utolsó gyertyán).

## Összehasonlítás (mi ad hozzá?)
- IRÁNY NÉLKÜL: a nap 0:00–13:00 közti legnagyobb testű 15 perces gyertyája bármelyik irányban, a kötés a gyertya irányába.
Rács: {irány: teljes, nélkül} × {belépő: kanóc, érintés} × {cél: 3R, 2R} = 8 cella piaconként.

## Költség
BTC/ETH: a belépő 0,075 %-a oda-vissza. Arany: 0,01 % (mint a tegnapi mérésben). Érzékenység: dupla költség.

## Kimenet és ítélet
Cellánként: n, átlag 100 € kockázatra, nyerő %, két félidő, t (napi összegekből), leghosszabb bukósor; költség nélkül is.
Fő cella: teljes irány + kanóc + 3R. Átment, ha átlag > +5 €, n >= 100, mindkét félidő +, t >= 2. A többi cellának t >= 3 kell.
Az „irány" akkor ad hozzá, ha a teljes irány cellája mindkét félidőben jobb az irány nélkülinél.

## Javítás az első futás után (a szabály nem változott, a szimuláció hibás volt)
Az ÉRINTÉS belépőnél a belépő gyertyájának mélypontját is célnak számoltam, pedig az a teljesülés előtt is lehetett. Javítva: a belépő gyertyájában csak a stop számít, a cél a következő gyertyától.
