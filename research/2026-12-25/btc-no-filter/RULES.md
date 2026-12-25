# A 20 napos bitcoin-kitörés a 200 napos átlag nélkül (futtatás előtt leírva, 2026-12-25)
Ádám: a robot az átlag alatt is vehessen a 20 napos csúcs áttörésekor. A teljes szűrő nélküli változat egy számként már szerepelt a rob.txt-ben (átlag 0); itt az a kérdés, mit érnek AZOK a kötések, amiket a szűrő most kizár.
Mérő, belépő, stop (3 ATR), kilépés (10 napos ellenkező szélsőérték), díj: változatlanul a ../btc-strategy.
Cellák: (a) mostani, szűrővel; (b) szűrő nélkül; (c) vétel mindig, eladás csak az átlag alatt (Ádám kérése); (d) csak a kizárt vételek: 20 napos csúcs az átlag ALATT; (e) csak a kizárt eladások.
Beépíthető, ha (d) bitcoinon > +0,05R, legalább 25 kötés, mindkét fele pluszos, t >= 2, jobb a véletlen vételek 95 %-ánál (azonos tartás, stop, átlag alatt); a hat másik coinon együtt > +0,05R és legalább 4 külön pluszos; ÉS (c) összhaszna nem kisebb, legnagyobb visszaesése nem nagyobb (a)-énál. Ha hiányzik valami: nem kerül a robotba.

## EREDMÉNY (2026-12-25): egy feltétel hiányzik, a leírt szabály szerint nem kerül a robotba
(d) átlag alatti vételek: 31 kötés, +1,87R, t 1,5 (kellett volna 2), nyerő 29 %, felek +2,86 / +0,95; a véletlen vételek 95 %-a +1,30R (2,4 % jobb nála); hat coin együtt +0,84R (188, t 2,2), 5 pluszos. Három kötés hozza az egészet (32,5; 19,4; 11,2R): nélkülük −0,18R. 2023 februárja óta 12 kötés, összesen kb. −0,8R.
(c) vétel mindig, eladás csak az átlag alatt: 88 kötés, +1,55R, t 2,7, össz +136R (most +84R), legnagyobb visszaesés 8,4R (most 9,5R).
(e) átlag feletti eladások: +0,20R, t 0,3; coinokon −0,02R: nem kell. (b) szűrő nélkül mindkét irány: visszaesés 16,9R.

## A laborban (2026-12-25)
Ádám: a robotba ne. btc_break20_low, csak labor, tizedannyi kockázat, saját kötés (a szűrős szabálytól függetlenül). Áttekintés 20 lezárt kötésnél.
