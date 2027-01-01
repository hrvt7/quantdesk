# Tervszint-törés a nagy trend irányába — eredmény (2027-01-01). Szabály: RULES.md (a mérés előtt rögzítve, commit 9240118). Teljes tábla: eredmeny.txt. Futtatás: prep a /tmp/bt-be, `npx tsx run.mts KEY`, `python3 sum.py`.
Az éles kód (lib/terv.ts, lib/earlyrange.ts) futott a múlton óránként. Arany 2009–2026 (a forrásból 2011 és 2013 hiányzik), BTC+ETH 2020–2026, 20 további piac 2,3–2,8 év (Yahoo órás).
FŐ cella (fal mögötti stop, cél az első szint, trend irányába), költséggel:
- arany: 3684 kötés, −0,158R, 41 % nyerő, t −7,5, mindkét fél mínusz, 16 évből 15 mínusz. BUKOTT.
- BTC+ETH: 4467 kötés, −0,161R, t −8,6. BUKOTT.
- rövid csoport (20 piac): 10 948 kötés, −0,195R, t −15,3. BUKOTT. US30 önmagában ±0 (451 kötés), US100 −0,006R, US500 −0,036R.
Másodlagos cellák: egyik sem megy át. A legjobb: arany, 0,5 ADR stop + 24 órás tartás, +0,054R, t 1,8 (kell 3).
Ami látszik: a nagy trend iránya számít (arany, 24 órás tartás: trenddel +0,003R, ellene −0,165R), de a szint áttörése mint belépő nem ad előnyt, a törések többsége visszajön (59 % stop).
Következmény: ezekről jelzés nem megy. A Piacfigyelő tájékoztat, az oldalon kiírva, hogy a törés utáni belépés a mérésben veszteséges volt.
Ötlet új, külön leírandó méréshez: a visszajövő törés (kisöprés) a nagy trend irányába ezeken a piacokon; az aranyon ez fut a laborban (sweep_gap).
