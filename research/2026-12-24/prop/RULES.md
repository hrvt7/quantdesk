# Prop vizsga a mi aranyszabályainkkal. Rögzítve a futtatás ELŐTT, 2026-12-24 21:04 (Ádám: „Nézd meg”).
Kérdés: hányszor ment volna át, és mennyit hozott volna? Nem új szabály keresése, a meglévő öt szabály változatlan, egyszerre egy kötés (mint az élő számlán, AI-döntés nélkül).
Adat: új 2022-09 → 2026-12 (öt szabály), régi 2015 → 2022-09 (a három szabály, amelyik ott mérhető). Díj, csúszás, éjszakai kamat: lib/costs.ts.
Feltételek (FTMO 2 lépcsős): A = napi 5%, cél 10% majd 5%; B = napi 3%, cél 10% majd 6% (az új Swing). Teljes veszteség 10%, fix. Legalább 4 kereskedési nap lépcsőnként. Nincs időkorlát.
Számítás: minden héten elindul egy vizsga. A nyitott kötés legrosszabb pontja is számít a határokhoz; a napi határ a nyitás napjának éjféli egyenlegétől számolódik (szigorúbb a valósnál).
Kockázat kötésenként a kezdő tőke 0,5 / 0,75 / 1 / 1,5 / 2%-a.
Átmenés után 12 hónap élő szakasz ugyanazokkal a határokkal, kéthetente a nyereség 80%-a kifizetve, a számla visszaáll a kezdőre. Ha elbukik, vége.
Mellé viszonyítás: ugyanezek a kötések előny nélkül (az átlagos eredmény nullára tolva).

EREDMÉNY (2026-12-24): az új időszakban (átlag +0,138R) 1% kockázatnál a vizsgák 73%-a ment át (A feltételek), medián 204 nap; 0,75%-nál 89%, 304 nap. Az új Swing feltételekkel (B) 56% / 66%. A régi időszakban (átlag +0,029R) 12–13%, B-vel 0–1%. Élő év 1%-nál: a kifizetés átlaga a számla 20,3%-a (új) / 2,5%-a (régi), 15% / 100% bukta el egy éven belül.
Korlátok: a heti indítások erősen átfedik egymást (2–3 független sorozat), a szabályokat részben ezen az adaton választottuk, a le nem zárult vizsgák kimaradtak. A hétvégi zárás kötelezettsége (Standard élő számla) nincs benne.
