# Hamis és valódi kitörés: mi különbözteti meg őket (szabályok a mérés előtt, 2026-12-27)

Ádám ötlete: egy szintet többször visszaver az ár, a sokadik érintésnél áttöri. Hány gyertya után zár vissza a szint alá, ha hamis volt, és hány után, ha valódi?

**Adat:** bitcoin (Binance, 2017-08 óta) és arany (saját 1 perces). Idősík: 15 perc, 1 óra, 4 óra. Csak lezárt gyertya.

**Szint:** az utolsó 120 gyertya csúcsa. Az érintések száma: a megerősített csúcsok (3-3 alacsonyabb gyertya két oldalt), amelyek a szinttől legfeljebb 0,3 ATR14-re vannak, egymástól legalább 5 gyertyára. Lefelé tükrözve.
**Kitörés:** az első gyertya, amelyik a szint fölé szúr, ha volt legalább 2 érintés, és ugyanazon az oldalon 10 gyertyán belül nem volt másik.
**Valódi vagy hamis:** a szúrás utáni gyertyáktól mérve a szint + 2 ATR vagy a szint − 2 ATR jön-e előbb (100 gyertyán belül; ha egyik sem, eldöntetlen; ha egy gyertyán belül mindkettő, hamis).
**Amit leírunk:** hányadik gyertya zár először a szint alatt (0 = maga a szúró gyertya), külön a valódiaknál és a hamisaknál, érintésszám szerint.

**Mérhető kötések** (belépő a következő nyitón, 48 gyertya után zárás, egy gyertyán belül stop előbb):
- H0, H1, H2, H3: ellene, ha a 0., 1., 2., 3. gyertya zár először vissza; stop a szúrás csúcsa + 0,1 ATR.
- V1, V2, V3, V4: vele, ha 1, 2, 3, 4 gyertya zárt egymás után a szint fölött; stop a szint − 1 ATR.
- V-vissza: vele, ha a szint fölé zárt, 1–3 gyertyán belül alá zárt, majd 5 gyertyán belül megint fölé (Ádám: „a valódinál is visszaszúrt, és mégis elindult"); stop az utolsó mélypont.
- Cél mindegyiknél 1R és 2R. Érintés: 2, 3, 4+, mind.

**Költség:** bitcoin 0,07% oda-vissza (FTMO jutalék + spread), arany 0,40 dollár.
**Kontroll:** ugyanez olyan 120 gyertyás csúcson, amelynek csak 1 érintése volt.
**Tanuló rész:** 2024 végéig. **Félretett:** 2025-01-től, csak a tanulón átment cellákra nézzük meg.
**Elfogadás:** legalább 100 kötés, átlag > +0,05R, mindkét fél pluszos, t ≥ 3 (sok cella), és a félretett részen is pluszos.
