# Nagy testű négyórás CHoCH, új piacokon (a futtatás ELŐTT rögzítve, 2026-12-27)
Szabály változtatás nélkül: 4 óra, CHoCH (mint RULES.md), a törő gyertya teste > 1,6 ATR14, belépő a következő nyitón, stop 2 ATR, cél 2R, max. 200 gyertya.
**FŐ PRÓBA, eddig nem látott piacok:** ezüst, Brent, DAX, Dow, Nasdaq, AUDUSD, GBPUSD, USDJPY, USDCAD, USDCHF, EURJPY, GBPJPY, EURUSD (csak 2019 végéig, utána láttuk) órás adatból. Díj: ezüst, Brent 0,05%; indexek, fő devizák 0,015%; jenkeresztek 0,02%.
**Második:** ADA, BNB, BTC, ETH, LTC, XRP 2018–2019 (nem láttuk), 0,1%.
**Átment:** összevonva > +50 €, ≥ 100 kötés, mindkét félidő +, heti csoportos t ≥ 2 (egyetlen, előre rögzített szabály), és a piacok többsége plusz.
**Mellé (nem dönt):** 1) ugyanaz 1, 2, 3 órával eltolt négyórás gyertyákkal, új és régi piacokon: ha a régi eredmény valódi, az eltoltnak is hasonlónak kell lennie. 2) Kontroll: nagy testű gyertya CHoCH nélkül, ugyanígy kötve. 3) Határ 1,3 és 2,0.
## EREDMÉNY
**ELUTASÍTVA.** 13 új piac: 1577 kötés, −20 € (t −0,5), felek −22 / −18, 7 piac plusz a 13-ból. Eltolt gyertyákkal −12 / +36 / −2 €. A régi +151 € a régi piacokon is eltűnik 1–2 órás eltolással (+37, −10): nagyrészt szerencse volt.
**Kontroll, utólag talált (NEM előre rögzített):** nagy testű (> 1,6 ATR) négyórás gyertya CHoCH NÉLKÜL, a gyertya irányába, 10 érme 2018–2026: 2659 kötés, +167 € (t 3,8), felek +268 / +67; mind a 10 érme és mind a 9 év plusz; eltolva +124…+140 € (t 3,1–3,3). Gyengül: 2023 óta kb. fele-negyede, 2026 +4 €. Arany +62 (t 0,9), EUR −90, indexek +42, deviza +33, ezüst + olaj +104 (t 2,1). Finanszírozási díj nincs benne. Laborjelölt, Ádám döntésére vár.

## A laborban (2026-12-27, Ádám: „Be.")
Kulcs `big_candle`, `lib/bigcandle.ts`, tíz érme, 4 óra, tizedkockázat. Egyszerűbb, mint a kontroll: MINDEN nagy testű gyertya, CHoCH-csal együtt: 3167 kötés, +175 € (t 4,0), felek +254 / +96; eltolva +129…+153; 2023 óta +94 (t 1,4), 2026 +1 €. Vételnél évi 20 %-os CFD-finanszírozással +158 €. Medián tartás 1,8 nap (MIND.txt).
Az élő jel BTC-n 323-ból 323 mért kötésnél egyezik. Felülvizsgálat 60 lezárt kötés után.
