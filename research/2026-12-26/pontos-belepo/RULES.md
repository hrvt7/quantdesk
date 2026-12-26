# Egyperces visszahúzás a két aranyszabály jele után — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „Nézd meg.")
Szabályok: m_morning (stop 1,5 ATR, fele 3-szoros, fele 5-szörös célnál) és push16 (stop 2 ATR, cél 2-szeres). Arany 1 perc, 2009–2026 (2011, 2013 hiányzik), az órás gyertyák ugyanebből.
Alap: belépés rögtön a jel után, a következő perc nyitóján. MINDEN változat pontosan ugyanazokra a jelekre fut, amelyeket az alap megköt; ami lemarad, az 0-nak számít.
Visszahúzás: a jel árától a kockázat 15, 25 vagy 40 %-a, legfeljebb 30 vagy 120 percig várva.
 A: limitáras belépés a visszahúzás szintjén, stop és célok az EREDETI áron (kisebb kockázat, nagyobb nyerő); ha nem jön vissza, kimarad.
 B: mint A, de ha az idő lejár, belép piaci áron.
 C: a visszahúzás után megvárja, hogy egy 1p gyertya az előző csúcsa (mélypontja) fölött (alatt) zárjon; stop a visszahúzás szélső pontja mögött a kockázat 10 %-ával; célok az eredeti áron; ha nem jön, kimarad.
Ha a stop vagy az első cél a belépő előtt megvan, kimarad. Díj 0,013 % oda-vissza. Mindig 1000 € kockázat a tényleges stopig.
Mérjük: átlag kötésenként ÉS jelenként (a lemaradtakkal együtt), találat, lemaradt jelek és hogy azok az alapnál mit hoztak.
Elfogadás: jelenként mindkét szabálynál, mindkét időszakban (2009–2016, 2017–2026) jobb az alapnál, és a páronkénti különbség t ≥ 2,5 (36 cella).

## Folytatás, futtatás ELŐTT (saját ötlet az első eredményből: a visszahúzódó jelek rosszak, a rögtön elindulók jók)
 D: belépés csak akkor, ha az ár a jel után előbb megy a kockázat x %-ával a JÓ irányba, mint x %-kal rossz irányba; stop és célok az eredeti áron. x = 15, 25, 40; 30, 120 perc. Különben kimarad.
 E: belépés rögtön, mint az alap, de ha előbb megy x %-kal rossz irányba, azonnal kiszáll. Ugyanazok az x és idők.
Elfogadás ugyanaz: jelenként mindkét szabálynál és időszakban jobb az alapnál, t ≥ 2,5.
