# „Sneaky Pivot” (The Rumers, youtu.be/zspMXJVbfAY) aranyon. Rögzítve a futtatás ELŐTT, 2026-12-24 12:50 (Ádám: „igen”).
A videó részvényen és Dow futuresön mutatja, néhány példával. A homályos részeket mi rögzítettük, ez a mi olvasatunk.
Adat: arany 15p, 2022-09-14 → 2026-12-22 (ennél régebbi 15 perces nincs). Kereskedési nap: 17:00 New York-tól 17:00-ig. ADR = az előző 14 nap átlagos napi sávja. Tűrés T = 0,10 × ADR.
Szintek: előző nap csúcsa (RH) és alja (RL); SH = visszafelé az első korábbi napi csúcs RH fölött (max. 60 nap), SL = az első korábbi napi mélypont RL alatt.
Nyitás: NY = 9:30 New York; LDN = 8:00 London. Az első 15p gyertya a nyitó gyertya.
Vétel (eladás tükrözve): a nyitás óta elért mélypont RL vagy SL közelében van (szint −2T … szint +T). „Sneaky” gyertya: a nyitás utáni 2.–5. gyertya közül az első, amely zölden zár és amelynek zárásáig a mélypont a szintnél van. Belépés: a következő két gyertya valamelyike túlmegy a sneaky gyertya csúcsán (stop-megbízás, réssel a nyitóáron); ha előbb új mélypont jön, törölve.
Stop: a nyitás óta elért mélypont alatt 0,02 × ADR. Ha a kockázat < 0,05 × ADR, nincs kötés.
Cél: X1 = a sáv másik oldala (RH); X2 = a nyitó gyertya csúcsa, de legalább 1R; X3 = 2R. Legkésőbb 16:00 New York-kor zár. Belépés csak 8–22 Bécs. Nyitásonként egy kötés naponta.
Egy gyertyán belül a stop van előbb; a belépő gyertyán cél nem teljesülhet, stop igen. Díj, csúszás: lib/costs.ts (belépés és stop csúszik, cél nem).
2 nyitás × 3 cél = 6 cella. Elfogadás: > +0,05R, 100+ kötés, mindkét félidő +, heti t >= 2,6 (6 cella miatt), a szomszédos beállítások (T ×0,5 / ×1,5; sneaky ablak 3 / 7) is pluszosak, ÉS jobb az ugyanakkor, ugyanilyen stoptávval, véletlen irányba nyitott kötések 95%-ánál.
Ami nem megy át, abból nem lesz szabály; további próbálgatás ezen az adaton nem lesz.

EREDMÉNY (2026-12-24 12:55): NEM MENT ÁT, mind a 6 cella mínuszos (−0,047 … −0,134R), a 24 szomszédos beállítás is. A véletlen irányba nyitott kötéseknél sem jobb egyik sem a 95%-os szinten, és díj nélkül sincs előny. Nem kerül sem a laborba, sem számlára.
