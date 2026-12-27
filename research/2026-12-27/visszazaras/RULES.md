# Visszazárt a szint alá: elindul mégis, vagy lent marad? (szabályok a mérés előtt, 2026-12-27)

Ádám kérdése: a kitörés után az ár visszazár a szint alá. Mi árulja el ilyenkor, hogy újra elindul, vagy lent marad? Kérése: kevés jel.

**Adat, szint, szúrás:** mint a kitores/RULES.md-ben (120 gyertyás megerősített csúcs, lefelé tükrözve). 15 perc, 1 óra, 4 óra; bitcoin és arany.
**A döntés pillanata:** a szúró gyertya vagy az utána jövő három közül az első, amelyik a szint alatt zár. Minden jel csak eddig ismert adatból.
**Kimenet:** a következő nyitótól 2 ATR fölfelé (elindul) vagy 2 ATR lefelé (lent marad) jön-e előbb, 100 gyertyán belül. Ha egyik sem, kimarad; ha egy gyertyán belül mindkettő, lefelé számít.

**Öt jel, több nem:**
1. Volatilitás a kitörés előtt: ATR14 / ATR100 (összehúzódás vagy zaj).
2. Forgalom a szúró gyertyán / az előző 120 gyertya átlaga (csak bitcoin, aranyra nincs adat).
3. Milyen mélyen zárt a szint alá, ATR-ben.
4. Meddig jutott a szint fölé, ATR-ben.
5. Nagy irány: ár a 200-as átlaghoz képest, ATR-ben, a kitörés irányában.

**Mérés:** harmadolás a tanuló rész (2024 végéig) határaival; az „elindul" aránya a felső és az alsó harmadban, a különbség t-je. Fő próba piaconként a három idősík együtt (9 próba), az idősíkok külön csak tájékoztatásul.
**Elfogadás:** |t| ≥ 2,8, mind a két fele azonos irányú, legalább két idősíkon azonos irányú, és 2025-től is ugyanaz az irány.
**Kötésként** csak az elfogadott jelre: a jó harmadban a jelzett irányba, stop 2 ATR, cél 2 ATR, 100 gyertya, költség BTC 0,07%, arany 0,40 $; > +0,05R és t ≥ 2,5 kell a laborhoz.
**Együtt:** az öt jel egyszerű logisztikus összevonása a tanuló részen, a 2025 utáni részen mérve (0,50 = pénzfeldobás).
