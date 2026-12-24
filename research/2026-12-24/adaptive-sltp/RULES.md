# Alkalmazkodó stop/cél motor aranyra (Ádám leírása: „Adaptive Volatility & Position Optimization Engine”). Rögzítve a futtatás ELŐTT, 2026-12-24 14:30.
Csak kutatás. Az MT5-robothoz, a megbízáskezeléshez és a kockázati korlátokhoz nem nyúlunk. Előnyt bizonyíték nélkül nem állítunk.
Adat: arany 1 órás 2015-01 → 2026-12, 15 perces 2022-09 → 2026-12. 1 és 5 perces több éves adatunk NINCS, ezek kimaradnak.
1) Mozgásstatisztika (leírás): 15p, 1ó, 4ó, nap, hét, hónap, negyedév, év: átlagos és medián elmozdulás, átlagos sáv, 25/50/75/90/95. percentilis, legnagyobb emelkedés és esés; óránként (Bécs), a hét napjai, piaci szakaszok; teljes időszak / utolsó 3 év / utolsó 12 hónap.
2) Jelek: az öt nyilvános aranyszabály belépői (ugyanaz a visszateszt, mint eddig). Új időszak 2022-09-től 15 perces gyertyán követve, régi 2015 → 2022-09 órás gyertyán.
3) Jelöltek minden jelre: stop = a szabály saját stopja, vagy 0,75 / 1 / 1,5 / 2 / 3 × ATR(1ó,14); cél = a szabály saját célja, vagy a stop 1 / 1,5 / 2 / 3-szorosa. 30 beállítás, az időkorlát a szabályé. Egy gyertyán belül a stop van előbb. Díj és csúszás lib/costs.ts; a kockázat mindig ugyanakkora (távolabbi stop = kisebb méret).
4) Ingadozási állapot belépéskor: az ATR/ár helye az előző 250 nap értékei között: alsó harmad alacsony, felső magas.
5) Választó, mindig csak a jel előtt már LEZÁRT kötésekből (előre haladó teszt):
 V1 szabályonként a múltban legjobb átlagú beállítás (legalább 80 korábbi kötés).
 V2 szabály × ingadozási állapot (legalább 40, különben V1).
 V3 minden szabály együtt × állapot (legalább 100, különben együtt legalább 200).
 V4 = V1, de ha a legjobb múltbeli átlag <= 0, nincs kötés.
 V5 befagyasztott: szabályonként a régi időszak legjobb beállítása, változtatás nélkül az új időszakon (csak ahol van régi adat).
 Mérce: ugyanazok a kötések a szabály saját stopjával és céljával.
6) Elfogadás (bármelyik V): az új időszakban legalább +0,03R-rel jobb a fixnél, heti t >= 2,5 (5 próba), és a régi időszakban azonos irány t >= 1 (V5-nél csak az új számít, t >= 2,5). Bizonytalanság: heti blokkos újramintavétel, 95%-os sáv.
7) Valószínűségek: a választott beállítás múltbeli cél-előbb aránya mint előrejelzés, összevetve a tényleges aránnyal (kalibráció). Időbeli lefutás: cél / stop / időkorlát aránya és az elérés ideje.
Ha nem megy át: nem kerül a kereskedésbe árnyék módban sem; a statisztika megmarad leírásnak.
Nem része ennek a körnek: ár-útvonal szimuláció (Monte Carlo), élettartam optimalizálása, kötésadatbázis.

EREDMÉNY (2026-12-24 14:40): EGYIK VÁLASZTÓ SEM MENT ÁT.
Új időszak, 1674 kötés, fix +0,119R: V1 −0,012 (t −0,5), V2 +0,001 (t 0,0), V3 −0,015 (t −0,6), V4 −0,015 (t −0,6, 65 kihagyva), V5 +0,014 (t 0,35; 1012 kötés). Régi: V1 +0,002, V2 +0,026 (t 1,0), V3 +0,018. A 95%-os sávok mind tartalmazzák a nullát.
Ami kiderült: a szabályok saját stopja átlagosan 2,3 × órás ATR; a szűk stop (0,75 × ATR, 1R cél) a legrosszabb (−0,026R / −0,148R); a 30 beállítás sorrendje a két időszakban hasonló (0,84), de a legjobbak közti különbség zajon belül van.
A valószínűségbecslés viszont pontos (jósolt 15 / 37 / 59% → lett 14 / 36 / 58%). Lefutás a saját beállítással: cél 21% (medián 7,5 óra), stop 39% (5,3 óra), időkorlát 40%; 30 percen belül 97%-ban egyik sem.
Arany mozgása: 1 órás átlagos sáv 0,27% (2015-től), 0,36% (3 év), 0,51% (12 hónap); napi 1,26 / 1,69 / 2,38%. Legmozgalmasabb 14–17 óra (Bécs).
Döntés: nem kerül a kereskedésbe, árnyék módba sem. A stop/cél marad a szabályoké.
