# Melyik feltétel ad hozzá a saját jeleinkhez? – szabályok a futtatás ELŐTT

## Adat
A stop-es-futo mérés kötései (/tmp/sf/out/{BTC,ETH,GOLD}.csv és a hozzájuk tartozó .json): az élő szabályok jelei 15 perces, 1 órás és 4 órás idősíkon, BTC/ETH 2020–2026, arany 2012–2026. Eredmény: a mostani rend (teljes stop, mind a célnál), költséggel, 100 € kockázatra (r1_E0).
Fő halmaz: a bejelentett szabályok. Ellenőrzés: minden szabály.

## Feltételek (mind a belépés pillanatában ismert, csak lezárt gyertyákból)
F1 NAGYOBB IDŐSÍK: a jel iránya egyezik a következő nagyobb idősíkkal (15p→1ó, 1ó→4ó, 4ó→napi): az utolsó lezárt gyertya zárása az 50-es EMA fölött (vétel) / alatt (eladás).
F2 HETI IRÁNY: az utolsó lezárt hét gyertyája a jel irányába zárt.
F3 ELUTASÍTÓ GYERTYA: a jel gyertyája (a jel idősíkján) vagy kanócos (az iránnyal szembeni kanóc >= a test, és a zárás a gyertya irány szerinti felében), vagy elnyelő (a teste az irányba mutat és túlnyúlik az előző gyertya testén mindkét végén).
F4 LEGALÁBB 1:2: a cél távolsága >= 1,95 × stoptáv.
F5 NEW YORK-I ÓRÁK: a belépés 14:00–22:00 között (bécsi idő).
F6 SZÉLES STOP: a stoptáv (a belépő %-ában) a piac bejelentett kötéseinek mediánja fölött van.
Hírnaptárunk nincs a múltra, a „nincs közeli hír" feltételt nem mérjük.

## Mérés
Hogy a feltétel ne csak szabályt vagy idősíkot válogasson, minden kötés eredményéből levonjuk a saját (piac, idősík, szabály) cellájának átlagát. Hatás = e kiigazított eredmény átlaga a feltétellel − nélküle.
t: napi átlagokból (belépés UTC napja), Welch-próba a két csoport között. Két félidő: a piac időszakának fele.
Kiírjuk a nyers átlagot is feltétellel és nélküle, és a kötések arányát.

## Ítélet
Egy feltétel „hozzáad", ha a hatás > 0 mindkét félidőben, t >= 3 (6 feltétel × 3 piac), és a „minden szabály" halmazon is > 0. Piaconként döntünk.
Ha több feltétel átmegy egy piacon, megnézzük együtt is (és): n, átlag, két félidő – ez már csak leírás, új küszöb nélkül.
Beépítés a Coach feltételei közé csak az átment feltételekkel.
