# Ö1 a laborban: "Nasdaq zajsáv" (2026-12-27)

- Kulcs `noise_band`, QQQ, csak labor, tizedkockázat. Kód: `lib/noiseband.ts` (`noiseNow`), bekötés: `app/api/scalp/route.ts`.
- Az élő döntés és a mérés 2016 – 2025. június között kötésenként egyezik: 2091-ből 2091.
- Díj: mikro Nasdaq határidős, oda-vissza 0,0041 % (`research/2026-12-27/hataridos-dij`), nem a részvény-CFD díja.
- Mérés 0,01 %-os díjjal: +0,12R (2091 kötés); friss adaton 2025 júniusa óta +0,06R (339 kötés, t 0,8). Nem bizonyított.
- Eltérés a méréstől: az utolsó 16 perc adata egyetlen tőzsdéről (IEX) jön, a forgalma az összes tőzsde szintjére szorozva; zárás előtt 3 perccel száll ki.
- Felülvizsgálat: 40 lezárt kötés után.
