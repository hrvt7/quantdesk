# Döntéspanel árnyék módban (TRADE / WAIT / REJECT). Rögzítve az első jel ELŐTT, 2026-12-24 22:10 (Ádám: „Mehet”).
Csak kiír és naplóz. Nem nyit, nem tilt, nem méretez kötést; az MT5-robothoz nem nyúl.
Jelnél a döntés sorrendben, az első teljesülő ok számít:
 1) REJECT: a számla szabálya tiltja (nyitott kötés, napi stop, nagy hír, kereskedési időn kívül).
 2) REJECT: nincs 90 másodpercnél frissebb banki árjegyzés.
 3) REJECT: a spread nagyobb a határnál. Határ: 1,50 $; ha már van legalább 600 perces mérésünk az utolsó 7 napból, akkor a medián háromszorosa, de legalább 1,00 $.
 4) REJECT: a költség a mért spreaddel a kockázat 20%-ánál több.
 5) REJECT: a szabály nem bizonyított (100-nál kevesebb visszatesztelt kötés, vagy az átlag díj után <= 0).
 6) TRADE. Várható eredmény = a visszateszt díj utáni átlaga × az adott kötés kockázata. Múltbeli átlag, nem jóslat.
Jel nélkül: WAIT, a legközelebbi szabály múltbeli arányaival.
Spread forrása: egy bank nyilvános aranyárjegyzése (a legszűkebb sáv), percenként tárolva. NEM a saját brókerünk spreadje: a bróker zárás előtti tágulását nem feltétlenül mutatja.
MFE/MAE: a 2026-12-24 22:30 után nyitott kötéseken, 1 perces gyertyákból, a nyitó kockázathoz mérve, díj nélkül. A záró percen belüli sorrend nem ismert, ott csak a záróár számít.
Felülvizsgálat: 40 lezárt nyilvános aranyjel után. Akkor lehet belőle éles szűrő, ha az elutasított jelek laborátlaga <= 0, a különbség t >= 2, és legalább 15 elutasított jel van. Addig nem változtatunk rajta.
