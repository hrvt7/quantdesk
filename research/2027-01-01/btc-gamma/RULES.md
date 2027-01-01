# Bitcoin: Zero γ és gamma-falak (leírva a mérés ELŐTT, 2027-01-01 15:50)
Forrás: GammaDeck-hirdetés (Nasdaq), Ádám küldte. Állítás: a Zero γ alatt felgyorsul a mozgás, a falaknál megáll.
Adat: Deribit opciós összesítő (nyitott kötésállomány, mark IV), óránként. Eddig a Macről 2026-12-15-től (lyukas), 2027-01-01-től a Supabase-ből (private.gamma_hist). Ár: a pillanatkép indexára és az OKX BTC-USD index.
SZÁMÍTÁS (lib/gamma.ts): Black–Scholes gamma, call +, put − (feltevés, nem ellenőrizhető), × nyitott állomány × S² × 1 %. Zero γ = az árhoz legközelebbi előjelváltás 0,65–1,35 S között. Fal = a három legnagyobb pozitív és a három legnagyobb negatív kötési ár.
H1 (FŐ PRÓBA): a következő óra |elmozdulása| osztva az előző 24 óra átlagos óránkénti |elmozdulásával|. Nagyobb-e, ha az óra elején GEX < 0? Az osztás kell, mert a mozgás magától is csomósodik, és a GEX lassan vált.
H2: ha az ár óránként először 0,25 %-on belülre ér egy falhoz, a következő 4 órában gyakrabban fordul-e vissza 0,5 %-ot, mint hogy 0,5 %-kal átmenjen, a kontrollhoz képest (ugyanaz a fal ±1,5 %-kal eltolva).
FUTTATÁS: amikor a GEX előjele legalább 20-szor váltott, mindkét állapotban van legalább 300 óra, H2-höz legalább 100 érintés; előbb NEM. Egyszer futtatjuk.
ÁTMENT: H1 napokra csoportosított t >= 3 és mindkét félidőben azonos irány; H2 legalább 8 százalékponttal jobb a kontrollnál, t >= 3. Az átment H1 sem belépő: csak kockázat- és stopméretezéshez használható.
ELŐZETES KÉP (nem próba): Zero γ alatt 77 óra, átlag 0,49 %; fölötte 132 óra, 0,35 %; de 12-23-ig végig alatta, utána végig fölötte, 7 váltás.
