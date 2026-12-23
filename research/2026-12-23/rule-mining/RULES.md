Rögzítve 2026-12-23 19:58, a futtatás ELŐTT (Ádám: „ne azt nézzük, hogy a Teknős működött-e, hanem hogy milyen szabály működött”, „ami a jelenlegi piacra van optimalizálva”).

SZÉF: 2025-12-22 → 2026-12-22 (az utolsó év). A keresés nem látja. A végén EGYSZER nézzük meg, a kiválasztott szabályokkal. (Megjegyzés: a hat meglévő szabályt korábban ezen az éven is mértük, az új keresés viszont nem kap belőle semmit.)

KERESÉS (arany): döntés minden gyertya zárásakor, 8–22 óra (Bécs), tükrös szabályok (vétel és eladás ugyanaz, megfordítva).
16 jellemző, 64 állapot: napszak, hét napja, EMA200 irány, napi trend, 5 napos irány, távolság az EMA20-tól, utolsó 1 / 8 / 32 gyertya mozgása, ATR a szokásoshoz képest, hely a tegnapi sávban, hely az éjszakai sávban, új 20 gyertyás szélső, záró helye a gyertyában, RSI14, összehúzódás.
Szabály = 1, 2 vagy 3 állapot együtt × 4 kilépés: (1) stop 1,5 ATR, cél 2R, 32 gyertya; (2) stop 1,5 ATR, fele 3R, fele 5R, utána belépő, 96 gyertya; (3) stop 3 ATR, cél 2R, 96 gyertya; (4) stop 2 ATR, cél nélkül, zárás a nap végén (21:45). Órás gyertyán 12 / 48 / 48 gyertya.
Egyszerre egy pozíció szabályonként; díj, csúszás, swap: lib/costs.ts.
Kiválasztás: elég kötés (évente legalább 50), átlag >= +0,08R, mindkét időfél +, t szerint sorban, a legjobb 5, amelyek belépései 50%-nál kevésbé fednek át.

HÁROM MÉRÉS:
A) Szerencsepróba: ugyanez a keresés 200-szor összekevert adaton (a kimenetek véletlen eltolásával). A legjobb szabály t-értéke jobb-e, mint a kevertek 95%-áé?
B) Gördülő próba, a szabály mindig a friss piachoz igazítva: tanulás az elmúlt 1 vagy 2 évből (15 perces), illetve 2 vagy 5 évből (órás, 2015-től), a talált 5 szabály kereskedik a következő 3 (órásnál 6) hónapban, aztán újra keresünk. Csak a széf előtti időn.
C) Széf: a teljes tanuló időszakon talált legjobb 5 (15 perces) és legjobb 5 (órás) szabály az elzárt éven, egyszer.

Elfogadás a laborba: a széfben a szabály átlaga > +0,05R és legalább 40 kötés. A nyilvános számlára: csak ha a B) gördülő próba is t >= 2 pluszban van ÉS élőben 100 kötés után is tartja.

EREDMÉNY (2026-12-23 20:05):
A) 15 perces: a legjobb talált szabály t 3,07; a 110 kevert keresésből 104 ennél JOBBAT talált. Vagyis a 15 perces találatok nem különböznek a véletlentől. Órás: t 3,28, 90 kevertből 17 jobb; az átment szabályok száma viszont 551 a kevertek átlagos 274-ével szemben (csak 2/90 érte el), tehát itt van valami gyenge, valódi jel.
B) Gördülő próba: tanulásban +0,23 … +0,48R, ELŐRE −0,014 … +0,040R, t legfeljebb 0,98. A friss (1–2 éves) piachoz igazítás nem hoz nyereséget; az 5 éves tanulás a legjobb (+0,033R).
C) Széf (kinyitva egyszer): 15 perces öt szabály +0,050R (502 kötés); órás öt szabály +0,183R (334), ebből 4 pluszos. A legjobb: 8–10 óra + napi trend vele + az éjszakai sáv felső negyede, 3R/5R: +0,517R (71 kötés, t 2,15). Ez lényegében a meglévő korai sávbelépés, a gép magától találta meg.
A széf mostantól használt adat, új kereséshez nem széf.
Laborba javasolt: az órás 2., 3., 4., 5. szabály. A 15 percesek az A) próba miatt nem. Nyilvános számlára egyik sem (B nem teljesül).

LABOR (2026-12-23 20:20, Ádám: „ha érdemes, tedd be”): m_night, m_morning, m_dip, m_drift (órás), big_move és big_move_eod (nagy délutáni mozgás, 2R és nap végéig). Csak arany, csak labor. Az élő kód 4278 vizsgált órán 527 jelből 527-et ad azonosan, 3 hiányzik.
Felülvizsgálat 100 lezárt kötésnél, szabályonként: marad, ha az átlag > +0,05R. Nyilvános számlára csak ezután, előre leírt döntéssel.
