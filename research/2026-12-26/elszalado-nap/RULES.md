# Elszaladó napok — Claude saját ötletei, a futtatás ELŐTT rögzítve (2026-12-26 23:50; Ádám: „te is kezdj el ötletelni … volatilitás, volume, New York")
Miért: a szoros-stop mérésben a Nasdaq zárásig tartva díj nélkül VAK belépővel is pluszos, mindkét irányban. Tehát a pénz a napokban van, amikor az ár elszalad és nem jön vissza, nem a kiszúrás-jelben. Aki ezt akarja: (1) ismerje fel az elszaladó napot, (2) hagyja futni zárásig, (3) a stop legyen elég nagy, hogy a díj ne egye meg.
Szokásos kilengés(t) = az előző 14 nap átlaga |ár(t)/nyitóár - 1| ugyanabban a percben. (Az alapötlet ismert: Zarattini–Aziz–Barbon 2024, zajsáv; nem saját találmány, a párosítás az.)
Ö1 ZAJSÁV: félóránként 10:00–15:30. Vétel, ha a záró > max(nyitó, tegnapi záró) × (1 + kilengés) és > a nap forgalommal súlyozott átlagára; eladás tükrözve. Belépés a következő nyitón. Stop 0,25 napi ATR14. Kiszállás félóránként, ha visszajön a sávba vagy az átlagár alá; különben 16:00.
Ö2 = Ö1, csak ha a nyitás óta a forgalom > az előző 14 nap átlaga ugyanaddig.
Ö3 = Ö1, csak ha a tegnapi nap szűkebb volt, mint a napi ATR14 (nyugodt nap után).
Ö4 ELSŐ GYERTYA: a 9:30–9:35 gyertya irányába 9:35-kor, stop 0,1 napi ATR, zárásig. Ö5 = Ö4 csak szokásosnál nagyobb forgalmú első gyertyánál. Ö6 = Ö5 stop 0,25 ATR.
Ö7 = Ö1 kiszállás nélkül zárásig (csak stop). Ö8 = Ö2 stop 0,1 ATR (Ádám szoros stopja a jó napokon).
KONTROLL: Ö1 és Ö4 ellenkező iránnyal.
Fő piac QQQ 5p 2016 – 2025-06-17, díj 0,01 %. Átment: > +50 €/kötés (1000 € kockázat), >= 100 kötés, mindkét félidő +, t >= 2,5, a kontroll nem pluszos. UTÁNA egyszer a 2025-06-18 utáni friss adaton. Átvitel: arany (New York 8:00–16:00 és 9:30–16:00), díj 0,013 %.
