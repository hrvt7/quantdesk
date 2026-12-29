# New York-i sávkitörés + órás lendület együtt (2026-12-29, Ádám kérdése, a futás ELŐTT írva)
Adat: arany 2009–2026 (/tmp/goldm1.csv), 15 perces gyertyák. A sávkitörés az élő szabály kódja (lib/scalp.ts orb): stop a sáv túloldalán, cél 2R, 24 gyertya. Költség az ár 0,02 %-a.
Lendület = 16 órás mozgás / (4 × órás ATR14), a mai szabály határa 1,2; irányra vetítve.
A) A kitörés pillanatában mekkora a 16 órás mozgás az irányába: < 0 (ellene), 0–0,4, 0,4–0,8, 0,8–1,2, ≥ 1,2.
B) Mint ma: a sávkötés nyitva van, és közben, egész órás záráskor jelez a lendület ugyanarra. Milyen gyakori, mi lesz a sávkötéssel, és mit hoz egy új belépő a jelzésnél (stop 2 ATR, cél 4 ATR, 48 óra).
Elfogadás: ≥ 100 kötés, átlag > +0,05R, 2009–2017 és 2018–2026 is plusz, t ≥ 2,5, és a teljes sávkitörésnél legalább 0,05R-rel jobb.

## Eredmény (res.txt)
A) A kitöréskor mért lendület nem számít: egyik sáv sem különbözik érdemben (−0,08 … +0,01R).
B) 164 eset, évente kb. 10. A sávkötés a jelzésig +0,53R, de ez már megtörtént mozgás; a jelzéstől kezdve +0,03R (t 0,43), új belépő +0,10R (t 0,89), 2022 óta −0,26R. Elvetve.
Mellékeredmény: a sávkitörés 2009–2026 között −0,02R (1884 kötés), 2009–2017 −0,04R, 2022 óta +0,06R. Eddig csak 2022-től volt mérve (+0,10R). A nyilvános szabály előnye ezért gyengébb, mint hittük.
