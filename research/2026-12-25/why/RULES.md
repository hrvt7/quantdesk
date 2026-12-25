# A miért keresése más piacokon — rögzítve 2026-12-25 12:50, a futtatás ELŐTT (Ádám: „Indítsd”, „Lemérheted azt is”, „Nézd meg”)
A) FED és CSENDES PIAC, változtatás nélkül az ../anatomy két jelöltje, olyan piacokon, ahol még nem néztük. Ezüst és index 15 perces adat nincs elérhető ingyenes forrásban, ezért: 10 devizapár 15 perces 2012–2022-03 (ejtraderLabs), BTC és ETH 1 perces 2020–2026, S&P 500 napi 1950–2022, 6 kriptó órás 2017–2026.
 A1 Fed: 14:00–14:30 NY mozgás iránya után 14:30 → másnap 14:00. Egy esemény = egy adat (a devizák átlaga, saját szórásukkal osztva). Igazolt: t >= 2 a devizákon ÉS pluszos kriptón.
 A2 csendes piac: 20 napos átlagos napi mozgás az előző 500 nap alsó harmadában; az 5 napos mozgás után a következő 5 nap ugyanabba az irányba. Mozgalmas: felső harmad. Igazolt: a csendes mínusz mozgalmas különbség pluszos és t >= 2 a devizákon összesen (hetenként átlagolva), és pluszos S&P-n és kriptón is.
B) BITCOIN KÉNYSZERZÁRÁSOK. Binance határidős: finanszírozási díj 8 óránként 2020-01-től, nyitott pozíció 5 percenként 2020-09-től. FELFEDEZŐ 2020–2022, ELLENŐRZŐ 2023–2026-11. Utána 1, 3, 7 nap hozama, levonva az adott rész átlagos hozamát; két esemény közt legalább 3 nap.
 B1 díj teteje: 3 napos díjösszeg az előző 365 nap felső 5%-a (zsúfolt vevők); B2 díj alja: alsó 5% (zsúfolt eladók); B3 kisöprés lefelé: 24 óra alatt a nyitott pozíció darabszáma az előző 365 nap alsó 5%-a szerint esik ÉS az ár is esik; B4 ugyanez emelkedő árral; B5 felépülés: 7 napos pozíciónövekedés felső 5% és a díj a felső 20%-ban; B6 pozíciónövekedés eső ár mellett (felső 5%, 24 óra). B1, B2 mind a 7 kriptón is, B3–B6 ETH-n is.
 Nyom: felfedező |t| >= 2,5, ellenőrző azonos irány |t| >= 2 (18 kérdés), és ETH-n azonos irány.
C) HÍRSOKK UTÁN. Nem tudjuk gépiesen megmondani, mi volt hír, ezért minden nagy esés számít: BTC 24 óra alatt −10% vagy több (utána 14 napig nem számolunk újat), 2017–2026. Utána 6 óra, 1, 3, 7, 30 nap, az átlagos hozam levonásával; ugyanez +10%-ra, és a 6 másik kriptón −15%-kal. Megnézzem, a folytatás vagy a visszapattanás a jellemző. Igazolt: |t| >= 2 mindkét félidőben azonos iránnyal.

# D) Az esés utáni visszapattanás független próbája — rögzítve 2026-12-25 13:25, a futtatás ELŐTT
A C) részben 6 kriptón −15%/24 óra után 1 nappal +3,4% (87 hullám, t 4,6) jött ki, összevonva, utólag. Ezért új érmék, amelyeket sosem néztünk, az elhaltakkal együtt (különben csak a túlélőket látnánk): DOGE AVAX LINK DOT MATIC ATOM BCH EOS TRX XLM ETC NEO FIL UNI NEAR WAVES ALGO SUSHI, és az összeomlottak: LUNA FTT SRM.
Változtatás nélkül: 24 óra alatt −15%, érménként 14 naponként egy, vétel a KÖVETKEZŐ óra nyitóján, eladás 24 óra múlva, 0,4% költség (esésben széles a spread). Egy hullám (3 nap) = egy adat. Nincs alapszint-levonás.
Igazolt: 2017–2021 és 2022–2026 külön is pluszos, t >= 2,5 összesen, t >= 1,5 mindkettőben, és a −20%-os küszöb is pluszos. Kiírjuk a legrosszabb hullámot és a menet közbeni legnagyobb mínuszt.

## EREDMÉNY (2026-12-25); részletek: result.txt (B, C), result2.txt (A javítva, összevonás), result3.txt (D)
Az első futás A1 sora hibás volt (az adat kezdete előtti Fed-napok nullával számítottak); a javított a result2.txt-ben van. A devizafájlok órája 2012–2014-ben egy órát késett, javítva.
A1 Fed: NEM igazolt a devizákon (dollárpárok +0,12 napi szórás, t 1,1). BTC-n +1,13% (51 Fed-nap, t 2,5, 59% folytatta), ETH +1,55% (t 2,6); a 3 legjobb nap nélkül BTC +0,66%, t 1,7. Csak figyelni érdemes.
A2 csendes piac: NEM igazolt (deviza −0,14, S&P 1986–2022 −0,09, kripto +0,02).
B) díj és nyitott pozíció: a leírt mércén egyik sem nyom. Legközelebb: B5 (gyors pozíciónövekedés zsúfolt vevőkkel) után BTC 3 nap −1,7 / −2,2%, 7 nap −2,6 / −3,1%, de 8 / 17 eset.
C) BTC −10% után nincs minta (7 nap: +0,3 / −3,8%). 
D) IGAZOLT a leírt mércén: 21 új érme, az összeomlottakkal együtt, −15%/24 óra után a következő 24 óra +2,4% költség után (798 eset, 187 hullám, t 3,6, 64% pluszos); 2017–2021 +3,4% (t 3,2), 2022–2026 +1,4% (t 1,8); −20%-nál +2,5%; minden évben pluszos. Legrosszabb hullám −23%, legrosszabb eset −71%, a menet közbeni legrosszabb pont átlagosan −8%. BTC-n nem működik (+0,3%).
Magyarázat: tőkeáttételes vevők kényszerzárása a sekély altcoin-könyvekben. Korlát: az érméket én válogattam a nagyok közül; az elszámolási ár eséskor élőben rosszabb lehet; stop nélkül mérve.

## Portfólió (2026-12-25, Ádám: „ezekből akkor tudunk csinálni egy portfóliót”)
ETH SOL XRP DOGE ADA DOT XLM LINK LTC AVAX, 100 $ érménként, 1 000 $ virtuális számla, `lib/rebound.ts`, tábla `rebound_trades`. Változatlan szabály. Ugyanez a tíz érme a múltban: 363 kötés, átlag +3,75% (nyerő 73%), 2022-től +4,0%, 1 000 $-ra évi kb. 120 $, legrosszabb hullám −71 $, legrosszabb kötés −44%. A tízet részben az eredmények ismeretében választottam, ezért ez szépít; a 21 új érmés próba +2,4%.
2026: február 5–6. hét kötés átlag +11,2%; december 4–5. kilenc kötés átlag +0,3% (korán, a mélypont előtt vett). Áttekintés: 20 lezárt kötésnél vagy fél év után; élőben kell > +1%.
