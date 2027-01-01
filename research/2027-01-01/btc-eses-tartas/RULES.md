# Bitcoin gyors esés: tartani vagy ki-be lépkedni? (leírva a futtatás előtt, 2027-01-01 23:05)

Kérdés: Ádám 22:37-től (MT5) egy >1000 $-os esést sok kis eladással kereskedett. Több éven mi hozott többet?
Az ő kötései NEM adatok, csak a kérdést adják. A mai nap nincs az adatban.

Adat: BTCUSDT 5 perces, 2020-01 – 2026-12-30. Ellenőrzés: ETHUSDT ugyanígy.

Esemény (csak lezárt gyertyából): a 60 perces változás ≤ −3 × a megelőző 20 nap 60 perces változásainak szórása, ÉS a zárás a megelőző 4 óra mélypontja alatt van. Egy esemény után 12 óráig nincs új esemény.
Belépés: eladás a következő gyertya nyitóján. Kockázat (R): az utolsó 12 gyertya csúcsa − belépő (legalább 0,2 %).
Minden változat ugyanonnan indul, ugyanakkora mérettel (1 R az esemény teljes kockázata), és legfeljebb 12 óráig tart.

- T (tartás): stop az induló csúcson, utána az utolsó 12 lezárt gyertya csúcsára húzva (csak lefelé mozog). Kilépés stopon vagy 12 óra után.
- K (ki-be): minden kötés célja 0,25 R, stopja 0,25 R; kilépés után a következő gyertya nyitóján újra elad, amíg a T kötés él. Minden kör fizeti a költséget. Ha egy gyertyában stop és cél is benne van: stop.
- K2 (ki-be, tágabb): ugyanaz 0,5 R céllal és stoppal.
- F (félzárás): fele 1 R-nél ki, a többi mint T.
Kontroll: T ugyanígy, véletlen időpontokban (ugyanannyi, 12 óra szünettel, R ugyanígy, rögzített mag), hogy az esés maga adja-e az eredményt.

Költség körönként: 0,075 % (FTMO jutalék 0,0325 % oldalanként + 0,01 % csúszás/spread); érzékenység: 0 és 0,15 %.
Kimenet: átlag R, nyerő %, t, két fél (2020–2023-06, 2023-07–), T−K páros különbség t-vel.
„A tartás jobb": T−K > 0 mindkét félben, t ≥ 2. „Az esésbe eladás önmagában jó belépő": T > +0,05 R, ≥ 100 eset, mindkét fél +, t ≥ 2,5.
Ugyanez tükrözve emelkedésre (vétel) csak tájékoztatásul.


## Megjegyzés a futás után
Az első futásban a tükrözött (emelkedés) ág K/K2 sora kódhibás volt (negatív áraknál a 0 mint alapérték); javítva, az esés ág számai nem változtak.
