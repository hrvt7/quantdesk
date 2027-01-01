# Tervszint kisöprése a nagy trend irányába — szabály, a mérés ELŐTT leírva (2027-01-01 12:28, Ádám: "Igen")

Kérdés: nyer-e, ha az ár átszúr egy tervszintet (lib/terv.ts), de az órás gyertya visszazár, és a nagy trend irányába lépünk be?
Előzmény: a sima törés bukott (research/2027-01-01/terv-tores), a kötések 59 %-a stopon zárt.

## Jel (az éles kód fut a múlton: tervOf, fourTrends; a terv a gyertya ELŐTTI gyertyákból)
- Vétel: a gyertya mélypontja az alsó fal alsó széle (dn.lo) alatt, a záróára fölötte. Eladás: csúcsa a felső fal felső széle (up.hi) fölött, záróára alatta.
- Ha egy gyertya mindkettőt megcsinálja: kimarad.
- FŐ eset: a kötés iránya = bias (napi és heti trend egyezik). Kontroll: bias ellen; bias = 0.
- Belépő: a gyertya záróára. Piaconként és cellánként egyszerre egy kötés.

## Stop és kiszállás (6 cella)
- Stop K: a kisöprő gyertya kanóca mögött 0,1 ADR-rel. Stop A: a belépőtől 0,5 ADR.
- Kiszállás G: a szemközti fal innenső széle (vételnél up.lo); ha nincs, vagy 0,5R-nél közelebb van, a kötés kimarad. Kiszállás 2R. Kiszállás 24: 24 nyitott óra után piaci áron.
- G és 2R legfeljebb 72 nyitott óráig. Egy gyertyában stop és cél: stop.
- FŐ cella: K + G, trend irányába.

## Költség, adat, elfogadás: ugyanaz, mint a terv-tores mérésben (RULES.md ott). t ≥ 3, ≥ 100 kötés, > +0,05R, mindkét fél pozitív; élesbe csak arany vagy kripto alapján, a rövid csoport legfeljebb laborba.
