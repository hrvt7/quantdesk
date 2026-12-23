Rögzítve 2026-12-23 06:50, a futtatás ELŐTT (Ádám: ne egyenként döntsön, hanem mindent egyszerre vegyen figyelembe).

Piacok, adatok, óraszűrő, díj: mint a candles/RULES.md-ben. Idősík: ami ott volt (15p, 1ó, 4ó).
Kötés minden változatnál: belépés a lezárt gyertya záróján, stop 2 ATR(14), cél 4 ATR (2R), legfeljebb 60 gyertya, piaconként és idősíkonként egyszerre egy kötés. Egy gyertyán belül a stop van előbb.

Jelek (mind +1 / 0 / −1, csak lezárt gyertyából):
 a) gyertyák (az utolsó 3 gyertyán belül befejezett alakzat): elnyelő, kalapács/hullócsillag, doji-megerősítés, hajnal-/esthajnalcsillag, harami, csipesz, áttörő vonal/sötét felhő, három katona/varjú, marubozu
 b) nagy trend: EMA200 meredeksége; EMA50 az EMA200-hoz képest
 c) nagyobb idősík trendje (4× idősík, EMA50 meredeksége, csak lezárt gyertya)
 d) szint: 0,5 ATR-en belüli megerősített támasz / ellenállás vagy előző napi szélső, jó oldali záróval
 e) lendület: MACD-hisztogram előjele
 f) forgalom: átlag 1,5-szerese fölötti forgalmú gyertya iránya (devizánál nincs forgalmi adat: 0)
 g) a labor összes stratégiájának jele az utolsó 3 gyertyán belül (egyenként is, összesítve is)

P) Egyszerű pontozás, előre rögzített, egyforma súlyok. 7 csoport, mindegyik legfeljebb 1 pont: gyertyák (az összeg előjele), EMA200 meredekség, nagyobb idősík, szint, lendület, forgalom, stratégiák (az összeg előjele). Belépés, ha az egyik irány pontszáma eléri az 5-öt (devizánál, ahol 6 csoport van, a 4-et), és az előző gyertyán még nem érte el. Tájékoztatásul: 3, 4, 6 pont.
L) Tanult súlyok, lineáris (ridge, erősség 1000, standardizált jelek, minden jel külön). Előrejelzi a várható díj utáni R-t.
G) Tanult súlyok, döntési fák (LightGBM: 300 fa, 15 levél, tanulási ráta 0,03, levelenként legalább 500 minta), ugyanazokkal a jelekkel.
 L és G: idősíkonként egy modell, minden piac együtt. Csak a múltból tanul: 2023, 2024, 2025, 2026 mindegyikét az azt megelőző adatokon tanított modell kereskedi (60 gyertya kihagyással). Belépés, ha a jobbik irány becsült értéke > +0,05R.
 A beállításokon az eredmény láttán nem változtatok.

Fő teszt: 3 próba (P 5 pont, L, G), minden piac és idősík együtt. Elfogadás: átlag > +0,05R, legalább 100 kötés, mindkét időfél +, t >= 2,4 (három próba miatt), napra csoportosítva.
Mellette idősíkonként és piaconként is kiírom, ez csak tájékoztató.
Ellenőrzés: (1) a jelek ugyanazok-e, ha a jövőbeli gyertyákat levágom; (2) az összes gyertya átlaga ugyanazzal a kilépéssel; (3) L és G összekevert eredményeken tanítva.
Pontosítás (még a futtatás előtt): L és G a díj előtti R-t becsüli a jelekből, és ebből vonom le a belépéskor ismert díjat (árrés, jutalék, két csúszás). A jelek a kötés irányához képest előjelesek, így a vétel és az eladás ugyanazt a modellt használja.
Kiegészítés 06:55, még minden eredmény ELŐTT (Ádám: a közös jelzés szűrje ki a mostani stratégiák rossz belépőit; élőben napi 1, legfeljebb 2 kötés is elég, lehet üres nap; a hónap legyen pluszban).
F1) Szűrt stratégiák, pontozással: a labor stratégiáinak kötései a SAJÁT stopjukkal, céljukkal, időkorlátjukkal; csak akkor, ha a stratégiákon kívüli 6 csoportból legalább 4 (devizánál 3) a kötés irányába mutat.
F2) Szűrt stratégiák, tanulva: LightGBM (a G beállításai, de levelenként legalább 200 minta) a kötés díj előtti R-jét becsüli az összes jelből és abból, melyik stratégia; kötés, ha a becslés − díj > +0,05R. Ugyanaz az évenkénti tanítás.
Napi korlát: minden változatnál kiírom úgy is, hogy naponta (Bécs) legfeljebb 2, illetve 1 kötés nyílik, minden piac együtt, piaconként egyszerre egy. Mivel élőben a nap végi legjobbat nem tudjuk előre, időrendben az első megfelelő jelek nyílnak; azonos gyertyán a magasabb becslés/pontszám elsőbbséget kap.
Fő próba így 5: P, L, G, F1, F2 (napi korlát nélkül), t >= 2,6. A napi korlátos és havi kimutatás tájékoztató: hány hónap pluszos, legrosszabb hónap, legnagyobb visszaesés.

EREDMÉNY (2026-12-23): mind az 5 fő próba ELUTASÍTVA (P5 −0,159R, F1 −0,196R, L −0,057R, G −0,050R, F2 −0,047R). A jelek nem látnak a jövőbe (14 700 összevetés, 0 eltérés). Összekevert eredményen tanítva L, G és F2 ugyanilyen szintet ad, tehát a tanult súlyok nem találtak valódi előnyt.
Az irány jó, de kicsi: díj előtt 0–1 egyetértő csoportnál −0,028R, 5–6-nál +0,056R (t 2,8); a díj átlagosan ennek többszöröse.
Utólagos kimutatás (nem új próba): a három arany jelölt együtt, csúszással: 921 kötés, +0,102R, 52 hónapból 35 pluszos, legrosszabb −10,4R, visszaesés 22R, kb. 0,8 kötés naponta. Ezeket ugyanebből az időszakból választottuk ki, ezért a valós szám várhatóan gyengébb.
A BTC 15p dupla csúcs hosszabb adaton: result-double-top.txt.
