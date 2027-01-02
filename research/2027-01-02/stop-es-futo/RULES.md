# Szűkebb stop és futó rész: jobb-e a mostani jelzéseknél? (leírva a futtatás előtt, 2027-01-02 08:3x)

Ádám három ötlete a jan. 1-jei Bitcoin-jelek után (12 jel, nem bizonyíték, csak a kérdést adja; a mai és a tegnapi nap nincs az adatban):
1. Fele akkora stop: a nyerőket nem üti ki, a bukó feleannyi.
2. A célnál csak egy rész megy ki, a többi fut tovább húzott stoppal.
3. A futó rész addig maradjon, amíg azonos irányú jelek jönnek.

## Adat
- BTC, ETH: Binance 5 perces, 2020-01 – 2026-12-30 (forgalommal és vevői forgalommal).
- Arany: 1 perces (UTC) 5 percesre fűzve, 2012-01 – 2026-12-24, forgalom nélkül (a forgalmat olvasó szabály aranyon így nem ad jelet).
- A jelek idősíkja 15 perc, 1 óra, 4 óra, az 5 percesből fűzve.

## Jelek
Az élő szabályok kódja változtatás nélkül (`lib/scalp.ts`: `prepare`, `signal`, `earlyExit`), úgy ahogy a `lab()` futtatja (4000-es szeletek, 300 gyertya bemelegítés, egy szabály egyszerre egy kötés, a foglaltságot az eredeti stop/cél dönti el, tehát MINDEN változat ugyanazokat a jeleket kapja). Belépő: a jelgyertya zárása.
Aranyon csak 8–22 óra (Bécs) közti jel, kriptón egész nap (ahogy élőben). Kimarad, ami a laborból is: weekly_zone, vwap_revert, asian_sweep, 15 percen donchian és turtle55.
Két halmaz: **bejelentett** (a Telegramra menő szabály–piac–idősík, `announced()` a `lib/attekinto.ts`-ből) és **mind** (minden szabály). Az ítélet a bejelentett halmazon születik, a „mind” az ellenőrzés.

## Lejátszás (5 perces gyertyákon, a belépő utáni első gyertyától)
d = az eredeti stop távolsága. Változatok:
- **Stop:** f = 1 / 0,75 / 0,5 / 0,33; a stop a belépőtől f·d-re van. A cél ára NEM változik.
- **Kiszállás:** E0 = minden a célnál. E50 = a fele a célnál, a fele fut. E20 = 80 % a célnál, 20 % fut.
- **Futó rész:** a célt elérő gyertya UTÁNI gyertyától él; a stopja a cél óta elért legjobb ártól d távolságra (mindig az eredeti d), de soha nem rosszabb a belépőnél. Vége: stop, vagy a belépőtől 5 × maxBars jelgyertya.
- **E50C (Coach-szűrő), csak f = 1 és f = 0,5 mellett:** mint E50, de a futó rész 5 perces záráskor kiszáll, ha az adott piac nyers jelei közül (minden szabály, mindhárom idősík, foglaltságtól és órától függetlenül) az utolsó 4 órában több az ellenirányú, mint az azonos irányú, vagy 8 órája nem jött azonos irányú jel.
- A cél előtt: stop; cél; a szabály saját korai kilépése (`earlyExit`, jelgyertya zárásakor); maxBars lejárta (zárón). Ha egy 5 perces gyertyában a stop és a cél is benne van: stop. Résnél a stop a nyitón teljesül.

## Eredmény és költség
Azonos pénzkockázat minden kötésen (a lot a stopból jön): R = (eredmény − költség) / (f·d), kiírva 100 € kockázatra. (Azonos lottal ez pontosan f-szerese, az előjel és a t ugyanaz.)
Költség oda-vissza: BTC/ETH 0,075 % (FTMO 0,0325 % oldalanként + 0,01 % spread/csúszás), swap nélkül; arany: az oldal költségmodellje (`tradeCost`, swappal). Érzékenység: BTC/ETH az oldal IC Markets-modelljével; arany dupla költséggel.

## Mit olvasok ki
Piaconként (BTC, arany; az ETH ellenőrző piac), halmazonként, változatonként: kötésszám, átlag, nyerő %, két fél (az időszak felénél vágva), leghosszabb bukósorozat. f < 1-nél: az alap (f = 1, E0) nyerőinek hány %-a bukik el a szűkebb stopon. Idősíkonként külön is.
Páros különbség az alaphoz (ugyanaz a jel): átlag és t. A t-t NAPI összegekből számolom (a belépés UTC-napja), mert az egy mozgásra ráülő jelek nem függetlenek.

## Ítélet (előre)
Három fő kérdés, mindegyik a bejelentett halmazon, piaconként:
- P1: f = 0,5, E0 az alaphoz képest.
- P2: f = 1, E50 az alaphoz képest.
- P3: f = 1, E50C az f = 1, E50-hez képest.
„Jobb”: a páros különbség > 0, mindkét félben > 0, napi t ≥ 2,5, és a „mind” halmazon is > 0. A rács többi változata tájékozódás; ott t ≥ 3,5 kell.
Beépítés a jelzésekbe csak ott, ahol „jobb”, és külön kiírom, hogy maga a változat pluszos-e (a jobb még nem jelent nyereségest).

## Korlátok (előre)
A bejelentett BTC/ETH halmazt ugyanezen időszak tesztje választotta ki (ez minden változatot egyformán érint). 5 perces felbontás: a nagyon szűk stopnál a gyertyán belüli sorrend így is bizonytalan. A szűkebb stop élőben több kötést is engedne (hamarabb szabadul fel a szabály), ezt nem mérem. Aranyon a forrás nem a bróker árfolyama.
Hibakeresés: a kódot az ETH 2020. első három hónapján próbálom ki, mielőtt az egészet futtatom.
