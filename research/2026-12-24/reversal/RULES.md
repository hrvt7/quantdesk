# Fordítás ellenkező jelre a nyilvános aranyszámlán
Leírva 2026-12-24 09:55, a futtatás ELŐTT (Ádám kérdése: ha nyitott vétel mellett egy másik szabály esést jelez, ne maradjunk le róla).

Szabályok: flag 1ó, turtle55 1ó, early_range 15p, day_range 15p, orb 15p. Jelek, stop, cél, időkorlát, költség és csúszás ugyanaz, mint a nyilvános számla szimulációjában (oneday.mts). 1000 € kockázat kötésenként. Napi fék: −3R vagy 3 bukó egymás után, aznap nincs új kötés.
- 0: ma. Nyitott kötés mellett minden új jel kimarad.
- A: ellenkező irányú jel egy másik szabálytól → a nyitott kötést a következő 15p gyertya nyitóján zárjuk, és az újat megnyitjuk.
- B: ugyanekkor csak zárunk, az újat nem nyitjuk meg.
- C2 / C3: a nyitott mellé legfeljebb 2 / 3 kötés lehet, bármely irányban; C2e / C3e: a további csak ellenkező irányú lehet.
Azonos irányú jel A-ban és B-ben kimarad, mint ma.

Elfogadás: költség után több euró, mint a 0, mindkét félidőben (időben felezve), és a legnagyobb visszaesés nem rosszabb 15%-nál többel; a különbség heti t-értéke ≥ 2. Csak akkor kerülhet a számlára. C-nél az euró nem elég: több kockázat több eurót ad, ezért ott az euró/visszaesés arány sem lehet rosszabb.

## Eredmény (2022-09-19 → 2026-12-22, 1000 € kockázat, napi fékkel; a 0 pontosan visszaadja az ismert +119 431 €-t)
| | kötés | össz € | I. fél | II. fél | legnagyobb visszaesés | €/visszaesés | heti t a 0-hoz |
|---|---|---|---|---|---|---|---|
| 0 ma | 1052 | 119 431 | 34 679 | 84 752 | 22 724 | 5,26 | – |
| A fordít | 1075 | 124 730 | 38 473 | 86 257 | 24 552 | 5,08 | 0,7 |
| B csak zár | 1056 | 122 391 | 38 184 | 84 207 | 23 092 | 5,30 | 0,9 |
| C2 | 1684 | 190 356 | 46 836 | 143 521 | 33 158 | 5,74 | 2,4 |
| C3 | 1973 | 224 260 | 42 330 | 181 930 | 38 382 | 5,84 | 2,5 |
| C2e csak ellenkező | 1072 | 121 510 | 34 734 | 86 776 | 22 724 | 5,35 | 0,4 |
| C3e csak ellenkező | 1072 | 124 655 | 35 907 | 88 748 | 22 724 | 5,49 | 0,9 |

Ellenkező jel évente kb. 6 van (25 négy év alatt). 23 fordítás: közvetlenül +57 € fordításonként (a kötések utáni láncolattal együtt +230 €), a véletlentől nem elválasztható (t 0,7). A, B, C2e, C3e nem felelt meg.
C2/C3: több pénz, de szinte mind az azonos irányú második kötésből jön, dupla/tripla kockázattal; a visszaesés 46%/69%-kal nagyobb, a leírt 15%-os határ miatt nem felelt meg. A mai rendszer 1,46-szoros mérettel ugyanakkora visszaesés mellett kb. 174 000 €-t adna, a C2 190 000 €-t: csekély valódi előny.
Belépés a jelgyertya záróárán + csúszás, fordításnál zárás a következő 15p nyitón. Kiemelt hírek körüli tiltás nincs benne, mint a 119 431 €-s számban sem.
