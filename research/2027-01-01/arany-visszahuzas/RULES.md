# Arany: órás trend, 5 perces váltás, belépő a visszahúzódásnál, zóna nélkül (leírva a mérés ELŐTT, 2027-01-01 16:30)
Előzmény: ../trend-zona-m5 K kontrollja, E2; utólag vettük észre, ezért itt szigorúbb a teljesülés és a díj. Vétel leírva, eladás tükrözve.
JEL: változatlan. 1 óra: az utolsó két 3-3-as törés felfelé. 5 perc: P = az utolsó 25 gyertya legalja; záró az utolsó, P előtti 3-3-as csúcs fölött; egy P-re egy jel.
BELÉPŐ: limit P és a záró felénél, 120 percig; törli, ha az ár előbb 1R-t megy. STOP: P alatt 0,1 ATR, legalább 0,5 ATR. CÉL: 3R (fő) és 2R. Lejárat 24 óra. Belépő 8–22 Bécs. Egyszerre egy kötés.
TELJESÜLÉS 1 PERCES gyertyán, a grafikon = vételi ár (bid). Vételi limit akkor teljesül, ha bid + spread <= limit; a stop és a cél bid áron. Eladásnál a limit bid áron, a stop és a cél ask (bid + spread) áron. Egy percen belül a stop az első, a belépő percében cél nem teljesül; átugrott stop a nyitón.
SPREAD dollárban, MINDEN évben ugyanaz: 0,12 (az IC mai átlagához közeli), 0,30 (FŐ), 0,50. Jutalék 0,07 $ oda-vissza. Stop csúszás 0,05 $.
Adatlyuk: ha belépő és kilépés között 4 napnál hosszabb hiány van, a kötés kimarad.
KONTROLL L: ugyanez a limit, stop, cél, ugyanazokban az órákban és irányban, de váltás nélkül: minden új 25 gyertyás mélypont után 6 gyertyával (számít-e a váltás, vagy bármely visszahúzódás ezt adja).
SZOMSZÉDOK (robusztusság): ablak 16 / 24 / 36, forduló 2 / 3 / 4.
MÁSIK ÁRFORRÁS: /tmp/m1.csv, 2023-06-tól.
ÁTMENT: fő cella (3R, 0,30 $) > +0,05R, >= 100 kötés, mindkét félidő +, napi t >= 3; 2019 óta is +; jobb L-nél; a 9 szomszédból legalább 7 plusz; a másik forráson is +. Ha átmegy, CSAK laborba kerül.

# EREDMÉNY (2027-01-01): NEM MENT ÁT
Fő cella (3R, 0,30 $ spread): −0,016R, 4222 kötés, t −0,6, felek −0,082/+0,050; 9 szomszédból 3 plusz. Az előző mérés pluszát nagyrészt az arányos, a régi évekre túl olcsó díj adta.
0,12 $ spreaddel +0,083R (t 3,0), 2019 óta +0,137R; a másik forráson 2023-06-tól +0,178R; 0,30 $-ral +0,135R, 0,50 $-ral +0,066R. A plusz nagy része 2025–2026-ból jön (+0,42 és +0,25), 2019 és 2023 mínusz. A váltás számít: a váltás nélküli kontroll jóval rosszabb.

# LABOR (2027-01-01, Ádám: „igen”): lib/visszahuzas.ts, kulcs shift_pull, csak adatgyűjtés
Értesítés, számla és Coach nélkül fut, tizedannyi kockázattal. Az élő kód 120 napon mind az 1370 megbízást ugyanúgy adta (jel, belépő, stop, teljesülés perce), mint a run.py. Ítélet legkorábban 100 lezárt kötés után.
