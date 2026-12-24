# Gondolkodási rend az AI elemzőnek (Ádám kérése, 2026-12-24 11:30). Leírva a bekapcsolás ELŐTT.
Csak az AI-demó számla (app/api/trader). Nyilvános, 500 eurós és Alpaca számla, labor, szabályok: változatlan. A hírkeresés kikapcsolva marad.
1. Az AI minden döntés előtt megkapja a lib/mind.ts szövegét: kilenc lépés, fegyelmi szabályok, saját méréseink, korlátok. Egy fájl az egyetlen forrás.
2. Új adat mellé: bécsi idő és nyitott piacok, relatív forgalom, napi trend, hely a tegnapi sávban, becsült költség a kockázathoz képest, nyitott kötések.
3. A döntés előtt le kell írnia: helyzet, tézis, legerősebb ellenérv, érvénytelenítés (árral). Hiányos érveléssel a kód nem nyit kötést.
4. Az érvelés a kötés indoklásába kerül, így utólag visszaolvasható.
Állítás: egy gondolkodási rend nem ad bizonyított előnyt. Azt mérjük, változtat-e.
Mérés: az AI saját kötései (nem OF-, nem SB-) nettó euró/kötés 1000 € kockázatnál, az élesítés előtt és után nyitottak külön; mellette az elutasított és kihagyott ötletek száma.
Kiinduló állapot (dec. 24. 11:22): 24 lezárt, 13 nyerő, −37 $; 9 archivált, −1442 $.
Felülvizsgálat 100, az élesítés UTÁN nyitott és lezárt AI-kötésnél. Addig a szöveget és a küszöböket nem állítgatjuk, csak hibát javítunk.
