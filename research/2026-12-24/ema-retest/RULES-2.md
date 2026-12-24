# NikoX 12-es EMA: két modell a nyilvános ábrákból. Rögzítve a futtatás ELŐTT, 2026-12-24 18:12.
Új tudás: „my 12 EMA” (nov. 14. előtti poszt, 1 perces Nasdaq és Dow). Az EMA tehát 12, nem mi választjuk.
A = trendben visszahúzás: az előző 10 gyertya mind az EMA ugyanazon oldalán zárt; belépő az EMA (előző gyertya végi érték) érintésekor, limit; stop 1 ATR(14) az EMA túloldalán; cél 2R; max. 100 gyertya. Kötés után új csak a lezárás után.
B = áttörés + visszateszt, mint a RULES.md, söpréssel, EMA 12, S1 és S2.
Adat: arany 15p és 1h (2022-09-tól), régi 1h (2015–2022); OKX arany 5p (max. 1 év) és 1p (max. 60 nap). Minden órában (ő ázsiai időben is köt); külön: A 1p/5p csak 9:30–11:00 New York.
Nasdaq/Dow 1 perces hosszú adatunk nincs, az indexek 2025-06 utáni része zárolt; ott nem mérünk.
Elfogadás: > +0,05R, 100+ kötés, mindkét félidő +, t >= 2,7. Díj: lib/costs.ts.
Technikai javítás az első futás után: az OKX-szerződés hétvégi gyertyái kikerültek (az arany piaca zárva, szinte nulla ATR torzította az 1p és 5p sorokat). A szabály nem változott.

EREDMÉNY: NEM MENT ÁT egyik sem. Az A modell minden idősíkon mínuszos díj nélkül is; a B legjobbja nulla körüli. 1 és 5 percen a díj viszi el. Számok: result-2.txt. Nem lesz belőle szabály.
