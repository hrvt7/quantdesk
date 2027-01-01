# Teljes rendszer-audit (2026-12-31 este, Ádám: "egy teljes egész auditot csinálj … aztán megbeszéljük, mit javítsunk"). Csak felmérés, javítás nélkül.
Módszer: adatbázis-lekérdezések (scalp_trades 4 100 lezárt kötés, pg_cron, pg_net válaszok 6 órára), Vercel hibanapló 3 napra, a kód árforrásainak átnézése, 305 teszt.

## Hibák
1. DEVIZA A LABORBAN (9 pár, Twelve Data): a kötéseket óránként egyetlen pillanatképből kezeli (fx_bars 1 órás, a futás a formálódó órás gyertyát nézi). Dec 26 óta 228 stop átlagosan 0,20R-rel a stopon túl teljesült (legrosszabb 2,1R), a célok pontosan. Az órán belüli csúcs/mélypont nem látszik: stop és cél is kimaradhat. A deviza-eredmények nem megbízhatók. (A dec 26-i ellenőrzés a devizát nem vizsgálta.)
2. ETHEREUM DÍJ: élőben kötésenként 49 bázispont (8,7 $ 1590-es árnál: 2,9 $ spread + 2 × 2,9 $ csúszás), a Bitcoiné 6,7 bp. A stop átlag 81 bp, a díj így 0,6–1,4R. Dec 26 óta 216 kötés: díjjal −0,97R, díj nélkül −0,04R. A hosszú teszt (BT_REF) csúszás nélkül, magasabb ETH-árakon számolt; a Coach ezekre hivatkozva jelez ETH-t.
3. A FŐ LABORFUTÁS (/api/scalp) az óra elején 15–25 mp-ig fut: 6 óra alatt 354 percből 16-ban nem jött válasz (jellemzően :00–:03), 3 nap alatt 6-szor a 55 mp-es korlát megszakította (utoljára 22:03 UTC). Az órás szabályok 3 perces ablakban nyitnak; ha mind kimarad, a jel elvész.
4. A NAPLÓ TÖBBI OLDALA (Chart, Szintek, Stratégiák, Piackártyák, Közel) még a tőzsdei árat rajzolja egyetlen megjegyzett különbséggel (useGap): az MT5 15:13 óta nem küld árat, így arany és Bitcoin a délutáni FTMO-különbséggel, ezüst/ETH/EUR eltolás nélkül megy. A Coach már azonnali árról megy: a két helyen a szintek pár dollárral eltérnek.
5. COACH LOT ÉS KERET: a számlaadat (naplo_sync) a 15:13-as FTMO-állapot (76 191 €, napi limit közelében); a jelzések lot-javaslata és a "vizsga határáig" erre épül, amíg az új számla nincs bekötve.
6. KIÍRT TESZTSZÁMOK: BT_REF és a szabályok tesztátlaga csúszás nélkül készült (dec 25-i audit óta nyitott); élőben a csúszás benne van. Aranynál kicsi (0,01–0,05R), kriptónál és ezüstnél 0,1–0,2R.
7. ÁRRIASZTÁSOK, ÓRÁS FIGYELŐ, "Figyelj/MOST" kézi előjelzések: tőzsdei aranyárral számolnak és írnak (kb. 6–7 $-ral a bróker fölött). Aktív riasztás most nincs.
## Rendben
- Nyitott kötés nincs a stopján túl; rossz oldali stop/cél nincs; a lezárt eredmény = bruttó − díj mindenhol.
- Arany díja élőben 0,31 $/uncia (15p), a tesztek 0,35 $-jával egyezik. Arany, BTC, ezüst stopjai a stop árán teljesülnek.
- A Coach azonnali gyertyái az MT5 15 perces gyertyáitól 0,2–0,4 $-ra vannak; mind az öt piac képe percenként frissül.
- pg_cron: mind a 8 feladat fut; 305 teszt zöld.
## Takarítás
- 13 örökre nyitott kötés archivált számlákon (dec 20), 2 az elo_proba1-en (dec 23); 23 lezárt kötés qty = 0 és üres eredménnyel (dec 21–23).
- labx-ben ugyanabból a szabályból több nyitott kötés: szándékos (dec 26).

## 2. kör, 2027-01-01 (Ádám: "ilyeneket is … minden hibát javíts ki, hogy hibátlan jelzőrendszer legyen")
Az első kör a számításokat nézte, a zárt piaci gyertyákat nem. Hibafajta: arany, ezüst és EUR/USD tőzsdei gyertyái éjjel, hétvégén és ünnepnap is jönnek, laposan.
Javítva: chart és szintvonalak (azonnali árból), Szintek doboz, Piackártyák, Stratégiák, Közel, Coach sáv/szintek/legközelebbi szabály, a labor általános szabályai (lib/hours traded()), a Coach élő ára zárt piacon áll, a piacelemzés ünnepnapot is zártnak vesz.
Deviza: a kilépés a LEZÁRT órás gyertyából megy; a lab és labx 718 lezárt devizakötése lab_deviza_archiv / labx_deviza_archiv számlára került (átlag −0,25R, nem megbízható), a mérés 2027-01-01-től indul.
Kripto csúszás: 0,01 % teljesülésenként, spread-küszöb nélkül. A többi piac Coach-jelzése csak akkor megy, ha a díj a kockázat legfeljebb 20 %-a.
Nyitott: BT_REF tesztszámok csúszás nélkül (újra kell generálni).
