# Kisebb kockázat esés után — rögzítve 2026-12-25 10:35, a futtatás ELŐTT (saját ötlet)
Az FTMO-robot öt aranyszabálya egyszerre egy kötéssel, Teknős csak a 100 napos trend irányába, 2022-09 → 2026-12. Kockázat a kezdő tőke %-ában.
Alap: állandó 0,75%, 0,625%, 0,5%. Változat: 0,75%, de ha az egyenleg a szakasz eddigi csúcsától X%-kal esett (X = 2, 3, 4), a felére csökken, és csak új csúcsnál (a) vagy az esés felének visszahozásakor (b) áll vissza. 6 változat.
Vizsga: 10% + 5%, napi 3% (és 5%), teljes 10%, a kötés legrosszabb pontjával; minden héten indul egy. Utána 12 hónap fizetős szakasz, kéthetente minden nyereség kivéve (80%), a csúcs ilyenkor nullázódik; „túlél”, ha egy határt sem ér el.
Jobb csak akkor: a 0,75%-hoz képest több vizsga megy át ÉS több fizetős év éli túl, a 0,5%-hoz képest pedig több pénzt hoz legalább ugyanakkora túléléssel; mindez a TANULÓ (2024-10-31-ig induló) és az ELLENŐRZŐ részben is.

## EREDMÉNY (2026-12-25): segít, jelölt a robotba
Napi 3%: állandó 0,75%: vizsga 83%, fizetős év túlélése 57%, átlag kifizetés 14 963 €. Állandó 0,5%: 86% / 74% / 10 936 €. 2% esésnél felére, félúton vissza: 95% / 100% / 11 866 €. 4%, félúton: 96% / 87% / 13 918 €. Mind a hat változat jobb a 0,75%-nál átmenésben és túlélésben; az ELLENŐRZŐ részben a túlélés mindenhol 100%, ott nem lehetett különbséget mérni.
Korlátok: a heti indítások erősen átfednek; a szabályokat részben ezen az adaton választottuk; csak a lezárt egyenleg számít célnak (a team2.py az órás egyenleggel számolt, ezért ott a 0,5% átmenése 98% volt, itt 86%). Az élő robot nem változott.
