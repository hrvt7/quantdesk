# Dovy KIMONDOTT belépő listája (futtatás ELŐTT rögzítve, 2026-12-26)
Forrás: 126 videó átirata (129-ből); a belépő a QbG7VyUVIMA videóban lépésről lépésre, az irány és a kezelés Z47KNfyWzsQ, kHalJlv8f6k, _kclT2jRefg, ZbCSNcfNzYA, CLGCchtcT-g.
Ő mondja: (1) irány: előző heti gyertya, ha bizonytalan, akkor napi szerkezet, csak abba az irányba; (2) sáv egyenlő csúcsokkal és aljakkal; (3) gyors kiszúrás a sáv alá, majd vissza a sávba; (4) rés áttörése és visszatesztje, ott a belépő; stop a kiszúrás alatt, cél 1:4. Kezelés: 1:2-nél stop a belépőre. Tiltás: ha a londoni sáv az ázsiai sávon belül marad, aznap nem köt.
A mi számszerűsítésünk (5p, ATR14; eladás tükrözve; New York-i idő):
1 IRÁNY: előző heti gyertya teste >= a gyertya fele -> az iránya; különben napi szerkezet (záró a legutóbbi kétoldali-kettes napi csúcs felett = fel, alj alatt = le).
2 SÁV: a kiszúrás előtti 24 gyertya magassága <= 6 ATR; az aljától és a csúcsától 0,25 ATR-en belül legalább 2-2 érintés, egymástól >= 3 gyertyára.
3 KISZÚRÁS: ár a sáv alja alá, és 3 gyertyán belül záró a sávban.
4 RÉS: a kiszúrás alja után 12 gyertyán belül új vételi rés, VAGY a lefelé lökésben hagyott eladási rés fölé záró; limit a rés felső szélén, 24 gyertyáig.
Stop: kiszúrás alja - 0,05 ATR. Cél 4R. Kezelés-változat: 2R-nél stop a belépőre. Belépő 3:00-15:00, zárás 16:00, egyszerre egy kötés, naponta legfeljebb 2. Azonos gyertyán stop előbb.
Piac: arany 5p és 1p 2009-2026-12-18 (díj 0,013 %), QQQ 5p ha van adat (0,01 %). Kockázat >= 3x díj.
FŐ PRÓBA: arany 5p, mind a négy, 4R. Átment: > +0,05R, >= 100 kötés, mindkét fél +, t >= 2,5 (több cella).
DARABOK: irány nélkül; irány ellen (kontroll); rés nélkül (belépő a visszazárásnál); New York 9:30-12; London 3-6; tiltás; 2R stop belépőre.

MÁSODIK KÖR (az első eredmény UTÁN, a futtatás előtt rögzítve): a QQQ New York 9:30-12 cella (104 kötés, +0,468R, t 2,4) próbája. Kontrollok ugyanabban a sávban: irány nélkül, irány ellen, rés nélkül, vétel/eladás, évek; szomszédos beállítások (sáv 5/8 ATR, visszazárás 2/5 gyertya, érintéshatár 0,15/0,4 ATR, 18/36 gyertyás sáv, ablak 9:30-11 és 9:30-15); véletlen percű belépő ugyanaznap ugyanazzal az iránnyal, stoppal, céllal (300x); BTC 5p ugyanezzel (0,095 %) mint független piac. Akkor marad életben, ha a szomszédok többsége is > +0,15R és a kontroll 95 %-át veri. Élesre így sem megy, legfeljebb a laborba.

EREDMÉNY: FŐ PRÓBA (arany 5p) ELUTASÍTVA: 973 kötés, -0,079R (díj nélkül +0,042). Arany 1p -0,139R. BTC NY -0,024R.
QQQ New York 9:30-12: 104 kötés, 42 % nyerő, +0,468R, t 2,4, félidők +0,272/+0,696, mind a 10 év pluszos, legjobb 5 nélkül +0,29R. Irány nélkül +0,221, irány ellen 0,00, rés nélkül +0,075: minden lista-pont javít. Mind a 8 szomszéd pluszos (+0,14..+0,94). Véletlen belépő ugyanaznap: átlag -0,095, 95 % +0,109, 300-ból a legjobb +0,246.
Döntés: a t >= 2,5 küszöb alatt (2,4), 30 cellából választva, évi ~11 kötés -> NEM bizonyított, de laborba érdemes jelölt. Az utolsó adat 2025-06; friss (2025-06 utáni) Nasdaq adat lenne az igazi külön próba.

JAVÍTÁS (2026-12-26 este): a kutatókód tükrözött (eladási) oldalán az „áttört rés" sosem számított (bg>0 feltétel negatív árakon). Az élő kóddal való összevetés találta meg. Javítva, minden újramérve (res.txt, res2.txt, dovy-plusz-poc/res.txt):
QQQ NY 9:30-12: 117 kötés, 39 % nyerő, +0,411R (nem 104 / +0,468R), t 2,3, félidők +0,401/+0,421, 10 évből 9 pluszos (2019 -0,11R). Irány ellen -0,063R, véletlen belépő 95 % +0,057R, mind a 8 szomszéd pluszos. Arany 5p fő próba -0,072R: továbbra is elutasítva. POC együtt +0,660R, 34 kötés.
LABOR (Ádám: „Tedd be a laborba"): lib/dovy.ts, dovy_list, tizedkockázat; az élő kód = kutatás, 117 / 117. Áttekintés 20 lezárt kötésnél.

FRISS ADAT (2025-06-18 → 2026-12-26, addig nem látott, az élő kóddal, SIP 5p): 23 kötés, 5 nyerő, -0,300R átlag, összesen -6,9R (t -1,1). Az átfedő 2024-08 → 2025-03 időszak 13 kötése mind egyezik a régi adattal. Mind a 140 kötés együtt +0,294R. A különpróbán NEM igazolódott; a laborban mérésként marad, robotra nem javasolt.

MIÉRT LETT MÍNUSZ A FRISS IDŐSZAK (2026-12-27, utólagos nézelődés, szabály nem lesz belőle; piac.py.txt):
Piac 2025-06-18 → 2026-12-24: QQQ +28,7 %, közben -19,7 % a legnagyobb esés, napi kilengés 1,65 % (régen 1,69 %). Nem eső piac. 2026 első negyedéve viszont oldalazás: -5,9 %, iránytartás 0,12 (átlag 0,25).
Kötések: 2025-12-10 és 2026-03-12 között 7 kötés, mind a 7 stop (-7,5R), ez több, mint az egész időszak vesztesége (-6,9R). 2026 decemberében még 3 vétel, mind stop, eső piacon.
A nap a kötés irányába zárt: friss 5/23 (22 %), régi 49/117 (42 %). 4R cél: friss 1/23, régi 21/117.
DE: a régi 117 kötésen az oldalazó (ER < 0,25) és az iránytartó időszak ugyanolyan jó (+0,396R / +0,437R), tehát „oldalazásban ne kösd" szűrőt az adat nem támaszt alá.
Véletlen esélye: a régi kötésekből húzott 23-as csomagok 3,5 %-a ilyen rossz; a régi leggyengébb egymás utáni 23 kötés -0,22R volt.

ARANY KÜLÖN, FRISS IDŐSZAK (2026-12-27, utólagos bontás; arany.py.txt): egész nap 1051 kötés -72 €/1000 € kockázat; 2025-06-18 előtt 925 kötés -100 € (t -1,6), utána 126 kötés +127 € (t 0,7, díj nélkül +222). NY 9:30-12: 158 kötés -25 €; utána 22 kötés +54 € (t 0,1). A friss plusz a véletlentől nem különíthető el, az elutasítás marad.
