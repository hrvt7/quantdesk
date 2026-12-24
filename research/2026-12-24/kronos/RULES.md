# Kronos szűrőnek az aranyon (2026-12-24, a futtatás ELŐTT rögzítve; Ádám: „Igen”)
Modell: Kronos-small (24,7M paraméter, MIT), tokenizer-base. Feltöltve 2025-06-30, ezért csak a 2025-07-01 utáni arany számít (előtte tanulás közben láthatta az árat).
Beállítás (nem hangoljuk): 400 gyertya előzmény a jel idősíkján, 24 gyertya jóslat, 100 minta, T=1, top_p=0,9 (a szerzők alapértéke). Jel: a minták hány százaléka zár a kötés irányában a belépő árához képest.
Kötések: a streaming öt aranyszabálya (flag 1ó, turtle55 1ó, day_range, orb, early_range 15p), a mostani egy célos kilépéssel, IC Markets díjjal és csúszással.
FŐ PRÓBA: csak azokat vesszük fel, ahol az arány > 50%. Átment, ha a megtartott kötések átlaga jobb, mint a kihagyottaké, a különbség t ≥ 2, és a megtartottak összege R-ben nem kevesebb, mint az összes kötésé.
MÁSODLAGOS (csak tájékoztató): 60%-os küszöb; illetve az 1 órás arany minden 8. gyertyáján az irány találati aránya 24 gyertyára (átment, ha > 53% és t ≥ 2).

EREDMÉNY (2026-12-24): ELUTASÍTVA. 686 kötés, 2025-07 → 2026-12.
- 50%: megtart 144, +0,110R; kihagy 542, +0,210R; különbség t −0,9. Az összes +129,9R-ből +15,9R maradna. 60%: 101 kötés, +0,204R vs +0,187R, t 0,1.
- A modell a kitörés után szinte mindig visszafordulást jósol (átlag −1,1% a kötés irányában); az iránya 24 gyertyára 46,6%-ban jó, a szabályainké 53,7%-ban.
- A saját gyorsított futtatás a szerzők kódjával egyezik (logitok 1e-5-ig; 4 kötésen a predict() átlaga is, a mintavétel szórásán belül).
- A másodlagos, minden 8. gyertyás iránypróba nem futott le: a fő próba egyértelmű bukása után nem volt értelme.
