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
