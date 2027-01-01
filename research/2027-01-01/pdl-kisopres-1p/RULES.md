# Előző napi mélypont kiszúrása, forduló, belépő a résnél, 1 perces arany (leírva a mérés ELŐTT, 2027-01-01 18:50)
Előzmény: Ádám egy ICT-posztot küldött (EUR/USD 1 perces, londoni idősáv, 2026-12-23); 1 perces EUR/USD-adatunk nincs, aranyon mérjük; „Igen”.
ADAT: arany 1 perces 2009–2026 (/tmp/goldutc.csv), második forrás 2023-06-tól (/tmp/m1.csv). Kereskedési nap: New York 17:00-tól. Vétel leírva, eladás tükrözve (előző napi csúcs).
1) KISÖPRÉS: az ár a napon ELŐSZÖR megy az előző kereskedési nap mélypontja (PDL) alá, és ez az idősávban történik. FŐ idősáv: London, 8:00–13:00 Bécs.
2) FORDULÓ: a kiszúrás utáni legmélyebb pont után egy 1 perces gyertya a mélypont ELŐTTI utolsó 2-2-es csúcs fölött zár, az első alászúrástól számított 60 percen belül.
3) RÉS: a mélyponttól a fordulóig tartó emelkedésben (a forduló után legfeljebb 2 gyertyával lezárulva) keletkezett emelkedő rés (a gyertya alja az kettővel előtte lévő teteje fölött); a legutolsó ilyen számít. Nincs rés: nincs kötés.
BELÉPŐ: limit a rés tetején, a forduló után 30 percig; törli, ha az ár előbb éri el a 2R célt. STOP: a kisöprés mélypontja alatt az ár 0,01%-ával. Kihagyjuk, ha a kockázat az ár 0,05%-ánál kisebb. CÉL: 2R (fő) és 3R. Időkorlát 240 perc. Naponta és irányonként egy kötés.
TELJESÜLÉS: a grafikon vételi ár (bid). Vételi limit akkor teljesül, ha bid + spread <= limit; stop és cél bid áron; eladásnál tükrözve. Egy percen belül a stop az első, a belépő percében cél nem teljesül; átugrott stop a nyitón, 0,05 $ csúszással. Jutalék 0,07 $.
SPREAD minden évben ugyanaz: 0,12 / 0,30 (FŐ) / 0,50 $.
KONTROLL A: ugyanez, de belépő a fordulógyertya záróján, rés nélkül. KONTROLL B: belépő az első záráson, amelyik visszajön a PDL fölé (forduló és rés nélkül). Mindkettő stopja és célja ugyanaz.
SZOMSZÉDOK: idősáv New York (14:30–18:00) és egész nap (8–22); cél 3R; forduló-ablak 30 / 120 perc.
ÁTMENT: fő cella (London, 2R, 0,30 $) > +0,05R, >= 100 kötés, mindkét félidő +, napi t >= 2,5; 2019 óta is +; jobb mindkét kontrollnál; a másik forráson is +. Ha átmegy, CSAK laborba kerül.
