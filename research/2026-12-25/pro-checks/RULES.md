# Profi ellenőrzések a robot öt szabályán — rögzítve 2026-12-25 11:00, a futtatás ELŐTT (Ádám: „Mérjük le ezeket is.”)
Adat, költség, kötés: mint a ../shuffled mérésben (2012-05 → 2022-03, 2022-09 → 2026-12). Szabályonként egyszerre egy kötés. € / kötés 1000 € kockázatnál.
1) ELÁLLÍTOTT SZÁMOK. Szabályonként minden beállítás szomszédai: Teknős csúcs 45/50/55/60/65, stop 1,5/2/2,5 ATR, cél 3/4/5 ATR; zászló rúd 2,5/3/3,5 ATR, szélesség 0,4/0,5/0,6; NY-nyitás sáv 15/30/45 perc, cél 1,5/2/2,5; napi sáv vége 7/8/9 óra, cél 1,5/2/2,5; korai sáv széle 0,70/0,75/0,80, cél 1,5/2/2,5, trend legalább 2/3/4.
   Szilárd a szabály, ha a szomszédok legalább 80%-a pluszos az új időszakban, és a mostani beállítás nem a legfelső 10%-ban van. Külön kiírjuk a régi időszakot is.
2) LÉPCSŐS TESZT. Minden év január 1-jén (2015–2026) szabályonként az előző 3 év legjobb átlagú beállítása (legalább 60 kötés); a szabály csak akkor köt a következő évben, ha ez az átlag > 0. Összevetés: ugyanazok az évek a mai rögzített beállítással. Kitart, ha a lépcsős átlag > +50 € és t >= 2.
3) KÖLTSÉG-STRESSZ: 1×, 2×, 3× spread + jutalék + csúszás (a swap marad). Bírja, ha 2×-nél az új időszak átlaga > +50 €.
4) KIKAPCSOLÁS. A robot kötéssora (Teknős trenddel). K1: ha az utolsó 100 (papíron tovább számolt) kötés átlaga <= 0, szünet, amíg újra > 0. K2: ugyanez 50 kötéssel. K3: végleges leállás, ha a visszaesés a csúcstól 20 kockázati egység. Segít, ha a régi időszak eredményét javítja, és az új időszak összes hasznának legalább 80%-át megtartja.

## EREDMÉNY (2026-12-25), részletek: result.txt
1) Elállított számok: új időszakban a szomszédok 98–100%-a pluszos, egyik mostani beállítás sincs a felső 10%-ban → szilárd. A régi években az NY-nyitás mind a 9 beállítása veszteséges, a napi sáv fele.
2) Lépcsős teszt: +54 €/kötés, heti t 1,94 → épp nem felel meg; 2015–2022 +14 €, 2023–2026 +115 €.
3) Költség: új időszak 1×/2×/3×: +112 / +85 / +59 € → bírja; a régi években 2×-nél −46 €.
4) Kikapcsolás: K1 (100 kötés) megfelel: a régi évek legnagyobb esése 31 965 → 20 016 €, az új haszon 89%-a marad. K2 (50) rontott, ezért a hatás érzékeny a beállításra. K3 nem jó: az új időszakban 2024 februárjában végleg leállt volna, a haszon nagy része előtt.
