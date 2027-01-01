# Tervszint-törés a nagy trend irányába — szabály, a mérés ELŐTT leírva (2027-01-01 12:20, Ádám: "igen")

Kérdés: nyer-e, ha a Piacfigyelő (lib/terv.ts) döntő szintjén át zár egy órás gyertya a nagy trend irányába?

## Jel (az éles kód fut a múlton, nem másolat: lib/terv.ts tervOf, lib/earlyrange.ts fourTrends)
- Minden lezárt órás gyertyánál a terv az ELŐTTE lévő gyertyákból készül (500 órás, 300 négyórás, 300 napi, csak nyitott órák).
- Törés fel: a gyertya záróára a felső fal túlsó széle (up.hi) fölött. Törés le: az alsó fal alsó széle (dn.lo) alatt.
- Irány: bias = napi és heti trend egyezik. FŐ eset: a törés iránya = bias. Kontroll: bias ellen; bias = 0.
- Belépő: a törő gyertya záróára. Piaconként és cellánként egyszerre egy kötés.

## Stop és kiszállás (6 cella, mind előre rögzítve)
- Stop W: a fal innenső széle mögött 0,1 ADR-rel (fel törésnél up.lo − 0,1·ADR). Stop A: a belépőtől 0,5 ADR.
- Kiszállás G: az első szint a fal után (upGoals[0] / dnGoals[0]); ha nincs ilyen, vagy 0,5R-nél közelebb van, a kötés kimarad. Kiszállás 2R: a kockázat kétszerese. Kiszállás 24: 24 nyitott óra után piaci áron.
- G és 2R legfeljebb 72 nyitott óráig tart, utána piaci áron zár. Ha egy gyertyában a stop és a cél is benne van: stop.
- FŐ cella: W + G, trend irányába. A többi öt másodlagos.

## Költség (oda-vissza, árban; R-ben = költség / stoptávolság)
- Arany 0,30 $ · BTC, ETH 0,07 % · EUR/USD, USD/JPY, AUD/USD 1,0 pip · többi deviza 1,5 pip · US30 3 pont, US100 2 pont, US500 0,6 pont, DAX 2 pont · WTI, Brent 0,04 $ · földgáz 0,008 · ezüst 0,03 $ · platina 2 $ · réz 0,004.

## Adat
- Arany: /tmp/goldutc.csv, 2009-03 → 2026-12 (órásra összevonva). BTC, ETH: Binance 5 perces, 2020-01 → 2026-12.
- 2–3 éves csoport (Yahoo órás, határidős sorok görgetés-javítás nélkül): 10 devizapár, YM, NQ, ES, DAX, CL, BZ, NG, SI, PL, HG. Ez NEM több év: külön sorban áll, önmagában szabályt nem igazol.

## Elfogadás
- Csoportonként (arany; BTC+ETH; rövid csoport) a FŐ cella: átlag > +0,05R költséggel, ≥ 100 kötés, az időszak mindkét fele pozitív, t ≥ 3 (6 cella × 3 csoport miatt).
- Élesbe (jelzés) csak az megy, ami aranyon vagy kriptón átmegy. A rövid csoport legfeljebb laborba.
- Ha a FŐ cella bukik, de egy másodlagos átmegy: az csak ötlet egy új, külön leírt méréshez, nem eredmény.
