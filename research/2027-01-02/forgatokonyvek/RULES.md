# Előre felvázolt forgatókönyvek – rögzítve az első forgatókönyv ELŐTT (2027-01-02)
Ádám: „Ilyen előre gondolt, felvázolt stratégiákat is készíthetne?" Cél: felkészülés, nem megbízás. Hogy ér-e valamit, azt élőben mérjük.

## Mikor és miből
Piaconként naponta egyszer, reggel 8:00 után (bécsi idő), ha a piac nyitva van. Lezárt gyertyákból: 4 órás fordulósávok (lib/coach.ts zones, legalább 2 fordulat), órás átlagos mozgás A1 (14 gyertya), nagy irány = a napi és a heti trend, ha egyezik (lib/terv.ts bias).

## Egy forgatókönyv (eladás leírva, vétel tükrözve)
- ZÓNA: az ár fölötti legközelebbi fordulósáv, amelynek alja legalább 1 × A1-re és legfeljebb 12 × A1-re van az ártól.
- BELÉPŐ-SZINT (méréshez): a zóna alja.
- STOP: a zóna teteje + 0,25 × A1, de legalább 2 × A1-re a belépő-szinttől.
- CÉL: az első fordulósáv a belépő-szint alatt, amelynek teteje legalább 2 × stoptávra van; ha nincs, belépő − 2 × stoptáv.
- Naponta piaconként legfeljebb egy eladási (fölötte) és egy vételi (alatta) forgatókönyv. Címke: „a nagy iránnyal" / „a nagy iránnyal szemben" / „nincs nagy irány".
- Érvényes 48 óráig. Megszűnik, ha odaérés előtt egy 15 perces gyertya a stopon túl zár.

## Mi megy ki
Reggel egy üzenet piaconként a naplóba és a privát Telegramra. Odaéréskor (15 perces gyertya eléri a belépő-szintet) egy üzenet: „odaért, figyelj". Jelzés ettől nem lesz: az továbbra is csak tesztelt szabályból jön, és a szabály jelzésének szövege nem változik.

## Mérés (utólag, a tárolt sorokból és a gyertyákból)
1. Hány forgatókönyv ért oda 48 órán belül.
2. Odaérés után, mintha a belépő-szinten léptünk volna be a megadott stoppal és céllal (5 perces gyertyákon, egy gyertyában stop előbb, legfeljebb 10 nap): eredmény 100 € kockázatra, költséggel (BTC/ETH 0,075 %, arany max(0,40 $; 0,013 %), a többi a lib/costs.ts szerint).
3. Külön: a nagy iránnyal egyezők és a szembemenők.
4. Külön: ahol az odaérés utáni 4 órában a zóna irányába jelzett egy bejelentett szabály, ott a szabály kötésének eredménye a többi jeléhez képest.

## Ítélet
100 odaért forgatókönyv után. A forgatókönyv „ér valamit", ha a 2. pont átlaga > +5 €, mindkét félidő +, t ≥ 2; vagy ha a 4. pontban a zónában jött jelek mindkét félidőben jobbak a többinél, t ≥ 2,5.
Ha egyik sem, a forgatókönyv tájékoztatás marad, és a Telegram-üzenetét lekapcsoljuk.
Előzetes tudás, ami ellene szól: zónánál megerősítés nélküli belépő ma több éven mérve Bitcoinon −7 €, Ethereumon −6 €, aranyon −17 € volt.
