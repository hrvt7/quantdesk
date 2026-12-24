# Egy számla, minden szabály, mindig a legerősebb jel (Ádám kérdése)
Leírva 2026-12-24, a futtatás ELŐTT.

Piacok: arany, ezüst, BTC, ETH, EUR/USD (ezekről van több éves adat; a részvényekről és a többi devizáról nincs). Idősík: 15p, 1ó, 4ó. Szabályok: a labor összes élő szabálya a gyertyaalakzatokkal együtt, plusz early_range (arany, ezüst 15p). Egy "cella" = szabály × piac × idősík.
Jel, stop, cél, időkorlát, költség, csúszás: mint a laborban és az eddigi tesztekben. Belépés a jelgyertya záróárán + csúszás. 1000 € kockázat kötésenként. Nyitás 8–22 óra Bécs, BTC bármikor. Napi fék az egész számlára: −3R vagy 3 bukó egymás után.
Mérési időszak: 2022-09-19 → 2026-12-22, ugyanaz, mint a mai öt aranyszabály +119 431 €-s számáé. Félidő: a közepén.

Rangsor (előre rögzítve, csak a múltból): minden negyedév elején, cellánként a legutóbbi 3 év addig LEZÁRT virtuális kötéseiből. Pont = összes R / (kötésszám + 200), vagyis kevés kötésnél a nulla felé húzva. 50 kötés alatt a cella nem indulhat. A számok a következő negyedévig nem változnak.

Változatok
1. Piaconként egy nyitott kötés; ha több jel jön egyszerre, a legmagasabb pontú nyit, a többi kimarad. Futó kötést nem cserélünk.
2. Mint 1, de piaconként legfeljebb 3 kötés lehet nyitva egyszerre, a legjobb pontúak.
3. Mint 1, de csak az a cella indulhat, amelynek pontja pozitív, legalább 100 kötése van és heti t-értéke ≥ 1.
3b. Mint 3, de piaconként csak a 3 legjobb pontú cella indulhat.
3c. Mint 3, de piaconként 3 kötés lehet nyitva (Ádám ötlete, csak a pozitív cellákkal).
4. Véletlen: 1-hez és 2-höz az egyszerre érkezők közül véletlen választ; 3, 3b, 3c-hez negyedévente és piaconként ugyanannyi véletlenül húzott indulható cella (n ≥ 100). 200 futás.
5. Mai öt aranyszabály: 119 431 €, félidők 34 679 / 84 752, visszaesés 22 724.
Mindegyik lefut az öt piacon együtt és csak aranyon is.

Elfogadás: mindkét félidőben több euró, mint az 5., úgy, hogy a visszaesést 22 724 €-ra méretezzük; ÉS jobb, mint a véletlen futások 95%-a. Csak akkor kerülhet számlára.
Előre tudott torzítás: az 5. szabályait részben ugyanezen az időszakon választottuk ki, ezért a száma szépít; a rangsoros változatok nem látják a jövőt.

## Eredmény (lefutott: 2026-12-24 10:10; részletek: result.txt)
392 cella, 238 279 jel az időszakban. Az 5. ezen a motoron újraszámolva +108 756 € (22 255 / 86 501, visszaesés 22 732); az eredeti +119 431 €-tól a kilépés gyertyafelbontása tér el.

| | kötés | össz € | I. fél | II. fél | visszaesés | össz € egyenlő visszaesésnél | véletlen átlag |
|---|---|---|---|---|---|---|---|
| 1 öt piac | 12 527 | −3 091 772 | −1 870 450 | −1 221 322 | 3 093 538 | −22 711 | −3 874 555 |
| 2 öt piac | 29 121 | −6 894 474 | −4 112 471 | −2 782 002 | 6 896 564 | −22 717 | −7 457 916 |
| 3 öt piac | 1 772 | +701 | −35 793 | +36 495 | 46 379 | +344 | −486 784 |
| 3b öt piac | 1 628 | −8 159 | −36 922 | +28 763 | 46 379 | −3 997 | −471 945 |
| 3c öt piac | 2 470 | +62 148 | −40 743 | +102 891 | 55 104 | +25 629 | −565 883 |
| 1 arany | 2 617 | −233 012 | −179 066 | −53 946 | 245 833 | −21 539 | −219 255 |
| 2 arany | 7 087 | −446 784 | −376 873 | −69 911 | 484 283 | −20 964 | −466 250 |
| 3 arany | 702 | +19 853 | −27 246 | +47 099 | 29 237 | +15 431 | −85 868 |
| 3b arany | 556 | +14 197 | −28 374 | +42 571 | 30 365 | +10 624 | −72 924 |
| 3c arany | 1 179 | +79 014 | −29 016 | +108 030 | 32 501 | +55 245 | −116 662 |
| 5 mai öt szabály | 1 052 | +119 431 | 34 679 | 84 752 | 22 724 | +119 431 | – |

Ítélet: egyik változat sem felelt meg; mind veszít az első félidőben, és egyenlő visszaesésnél egyik sem éri el az 5-öt.
A rangsornak van értelme: a következő negyedévben a leggyengébb cellák −378 €, a −0,1..0 pontúak −92 €, a 0 fölöttiek −29 €, a pozitív és t ≥ 1 cellák +32 € kötésenként. De ez csak szűrésre elég, a gyenge szabályok nagy tömege viszi a pénzt.
Az első félidőben az arany 15p celláknak alig volt múltjuk (adat 2022-09-től), ez a rangsort ott hátráltatja. Az 5. szabályait részben ugyanezen az adaton választottuk, ezért az ő száma szépít; magától a rangsor is főleg ezeket találta meg (day_range és orb a 18 negyedévből 10-ben, early_range 8-ban).
Korreláció: a 3c öt piacos futásban 1161 arany, 990 EUR/USD, 254 BTC, 65 ezüst és 0 ETH kötés volt, tehát együtt mozgó pár (arany+ezüst, BTC+ETH) alig torzít. Belépés a jelgyertya záróárán + csúszás, hírtiltás nincs benne.
