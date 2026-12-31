# 15 perces elutasító gyertya megvárása a futó kisöpréses szabályokon (leírva a mérés ELŐTT, 2026-12-31 22:05)
Kérdés (Ádám: "Igen"): javít-e a már futó aranyszabályokon, ha a szint vagy rés érintése után megvárjuk az első 15 perces elutasító gyertyát. Előzmény: ../session-kisopres.
Adat: arany 1 perc, 2009-03 → 2026-12-26, belépés csak 8–22 óra Bécs. Vétel leírva, eladás tükrözve. A felállások és az alapszabály ugyanaz, mint a laborban; csak a belépő változik.
SZABÁLYOK:
 A = sweep_gap (1 órás; alap: érintés után 1 órás emelkedő gyertya az előző csúcsa fölött zár; stop a rés alatt 0,1 ATR; cél 2R). Szint = a rés teteje.
 B = ote_gap (alap: limit a rés és a 62–79 % közös részének tetején; stop 15 % láb; cél a láb teteje). Szint = a limit ára.
 C = pd_sweep 1 órás (alap: az előző UTC nap széle alá szúr, és az 1 órás gyertya visszazár; trend irányába; stop a kanóc alja; cél 2R). Szint = az előző nap széle.
MEGVÁRÁS: a szint első érintése után az első 15 perces gyertya, amely emelkedő és a szint fölött zár; belépő a következő perc nyitóján. Türelem: ugyanannyi, mint az alapé (A, B 48 óra a jeltől/érintéstől; C a nap végéig). Ha előbb eléri az alap stopját (A, B) vagy a célt (B: a láb tetejét), nincs kötés.
STOP: W1 = az alapszabály stopja; W2 = az érintés óta mért legalsó pont alatt 0,1 ATR (15 perces). C-nél csak W2. Legalább 0,25 ATR (1 órás) távolság.
CÉL: A, C 2R; B a láb teteje, legalább 0,5R.
Lejárat: A, B 96 óra, C 48 óra kereskedési gyertyában. Díj 0,35 $ 3600 $-nál. Egy percen belül a stop az első.
ÖSSZEVETÉS: (1) R/kötés; (2) FELÁLLÁSONKÉNT, a kimaradt kötés 0 – ez dönt; (3) a különbség t-je naponként.
CELLÁK: A W1, A W2, B W1, B W2, C W2 = 5.
JAVÍT, ha a felállásonkénti különbség > +0,05R, t ≥ 2,5, mindkét félidőben +, és a megvárós változat ≥ 100 kötés, maga is > +0,05R. Kisebbnél: "nem bizonyított", nem cserélünk semmit.

# EREDMÉNY (2026-12-31)
0/5 cella érte el a leírt javulást (res.txt). A W1: +0,127 → +0,253R kötésenként (353 kötés, t 3,2, mindkét félidő +), felállásonként +0,042R (t 1,7). B W2: +0,354 → +0,520R (288 kötés), felállásonként +0,045R (t 0,7). C: nem segít (-0,034 → -0,009R).
Ellenőrzés: B alap 350 kötés, +0,354R (korábbi mérés: 351, +0,35). Nem cserélünk semmit; A W1 és B W2 legfeljebb párhuzamosan a laborba, Ádám szavára.
