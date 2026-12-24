Rögzítve 2026-12-23 10:45, az első kötés ELŐTT (Ádám: egy tiszta, nyilvános számla, 0-ról, 100 000 €-ról, erről megy az élő adás).
Virtuális pénz, élő árak, brókeri díjjal és csúszással. Piaconként egyszerre egy pozíció. Kockázat 1% kötésenként. Napi leállás −3R-nél vagy 3 egymás utáni bukónál. Kiemelt hír −2 … +1 órában nincs új kötés. Új kötés csak 8–22 óra között. Kiszállás pontosan úgy, ahogy a visszatesztben (egy cél, stop, időkorlát).
Szabályok (visszateszt díjjal > +0,05R és 100+ kötés, és a friss vagy nem látott adaton sem mínuszos): day_range arany 15p, orb arany 15p, early_range arany 15p, flag arany 1ó, turtle55 arany 1ó, orb_ny QQQ 15p.
Kimarad: double_top BTC (nem látott adaton −0,08R), minden más.
A listát nem cserélgetjük a pillanatnyi eredmény szerint. Változtatás csak dátummal ideírva, és az oldalon is látszik. Kötést utólag törölni vagy a számlát nullázni nem szabad. Felülvizsgálat 100 lezárt kötésnél.

AI-kereskedő (10:55, Ádám: „tényleg egy AI trader legyen, aki döntéseket hoz”; a jeleket a szabályoktól kapja, azok alapján dönt, piaccal, hírekkel, helyzettel együtt):
- Minden jelről dönt: teljes (1%), fél (0,5%) vagy kihagy. Saját, lemérés nélküli kötést NEM nyit. Stopot, célt, napi határt nem módosíthat.
- Ha nem válaszol, a szabály dönt (teljes tétel). Ha az ár a jeltől a kockázat negyedénél messzebb futott, nincs kötés.
- Mérés: AI-haszon = Σ (súly − 1) × ugyanannak a jelnek a labor-R-je. Ez mutatja, jobb-e, mintha mindent megkötne. 50 eldőlt döntésnél: ha negatív, elvesszük tőle a kihagyás jogát.


Teszt réteg (12:30, Ádám: „minél több kötés legyen”, „ezeket akkor tegyük be”), az első teszt-kötés ELŐTT leírva:
- 15 NEM bizonyított szabály, 0,25% kockázattal: fib_pullback EURUSD 1ó, bb_fade EURUSD 4ó, donchian/macd_cross/inside_bar arany 4ó, macd_cross arany 1ó, head_shoulders arany 15p, double_top BTC 15p, fib_pullback BTC 1ó, inside_bar/donchian BTC 4ó, donchian/macd_cross/inside_bar NVDA 1ó, turtle55 QQQ 1ó.
- Visszatesztben nulla körül vannak vagy kevés rájuk a bizonyíték (bb_fade EURUSD: Binance-adaton +0,21R, valódi devizaadaton −0,07R). Várt eredmény: 0. Céljuk, hogy az adásban történjen valami, és látszódjon, mi nem működik.
- Saját hely: piaconként egy bizonyított ÉS egy teszt pozíció lehet, a teszt nem foglalja el a bizonyított helyét. Saját napi leállás: −4R (a számla 1%-a) vagy hat egymás utáni bukó; a bizonyított réteg napi leállása ettől független.
- Várt gyakoriság együtt kb. 4 kötés hétköznaponként (szimuláció 2022 szeptembere óta; legrosszabb nap −4%, legnagyobb visszaesés 25%, zöme az 1%-os rétegé).
- Az oldalon minden teszt-kötésen ott a „Test” felirat. Ezek a szabályok nem kerülnek az 500 €-s és az Alpaca számlára.

NULLÁZÁS az első adás ELŐTT (2026-12-23 18:35, Ádám kérése): a próbanap két, még nyitott arany kötése (orb eladás kb. −820 $, head_shoulders teszt-vétel kb. 0) és az AI addigi megjegyzései archívumba kerültek (account = elo_proba1, lang = en-proba1), törölve semmi nincs. A számla 100 000 €-ról indul újra. A közönség ezt a számlát még nem látta. Az első nyilvános adástól a fenti szabály él: nullázni és kötést kivenni nem szabad.

Visa (V) a teszt rétegben (2026-12-23 18:45, Ádám: „a Visát is tedd be”), az első Visa-kötés ELŐTT: ema_pullback 1ó (−0,010R, 157), fvg 1ó (−0,020R, 74), head_shoulders 1ó (+0,117R, 39), 0,25% kockázat, ugyanazok a határok. A többi 14 mért Visa-szabály egyértelműen mínuszos (−0,04 … −0,37R) vagy túl kevés, azok nem kerülnek be. A „Szerkezet-kitörés” (15p) sem: nincs rá bizonyíték, és három célra bontott.
Telegram: a zárás a nyitó poszt válaszaként megy ki.

TESZT RÉTEG KIVÉVE (2026-12-23 19:15, Ádám: „csak amik eddig igazoltak”), az első nyilvános kötés ELŐTT: mind a 18 teszt-szabály (Visa is) lekerült a számláról, a laborban tovább mérjük őket. Marad a hat szabály 1%-kal. Várt gyakoriság kb. 1,3 kötés hétköznaponként (2022 szeptembere óta, az early_range nélkül számolva), legnagyobb visszaesés 24%, 51 hónapból 15 mínuszos. Megjegyzés: az early_range t-értéke 2,77, a saját 3,0-s mércéje alatt van.
Piacok (19:30, Ádám): a nyilvános oldalon és az adásban csak az arany és a Nasdaq látszik, mert ezeken köt a hat szabály. Amíg az arany zárva van (hétvége, ünnep, 23 óra utáni szünet), a Bitcoin tölti ki a képet, kötés nélkül. A labor továbbra is mind a 18 piacot köti, a Visát is.

CSAK ARANY (2026-12-23 20:20, Ádám: „vegyük ki a Nasdaqot is, specializálódjunk az aranyra”), az első nyilvános kötés ELŐTT: orb_ny QQQ kivéve (a laborban tovább mérjük). Marad öt aranyszabály 1%-kal, az oldalon csak arany (zárt aranypiacnál Bitcoin tölti ki a képet, kötés nélkül).

2026-12-23 21:45: az AI-kereskedő a döntéshez megkapja a piaci állapotot (ADX, 5 napos irány, idegesség) és azt, amit erről mértünk (gold-regime). Szabály, stop, cél, méret nem változott.

2026-12-24 10:09, Ádám döntése: a nyilvános számlát INNENTŐL SOHA nem nullázzuk, jó és rossz eredménynél sem. A december 31-re tervezett nullázás elmarad, a kezdőnap 2026-12-23 marad.
