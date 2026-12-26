# Minden kötés minden számlán, vagy Dovy módján elosztva? — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „Hát, nézd meg")
Dovy (T83SoJe_-8s, 14:15): legalább 10 számla, egy kötés csak egy számlán, így öt bukó öt számlát ér, nem mindet.
Kötések: a robot magja, változatlanul: három aranyszabály (súly 1) + BTC 20 napos kitörés (súly 1/3), 2012-06 → 2022-03 és 2022-09 → 2026-12, minden díjjal. A két kis szabály, a kereszt és az érmék nincsenek benne.
Számla: 80 000 €, díj 540 € (első kifizetéskor visszajár), cél +10 %, majd +5 %, napi határ 5 %, teljes 10 % fix, utána kéthetente a nyereség 80 %-a kivéve. Bukás után azonnal új vizsga. FTMO-nál egy stratégiára legfeljebb 400 000 €, ezért 5 számla. Nyitott kötés legrosszabb pontja is számít.
Változatok: 1 számla; 5 számla MIND (minden kötés mindegyiken) 0,5 / 0,75 / 1,5 / 3 % kockázattal; 5 számla ELOSZTVA (sorban, minden kötés egy számlán) 0,75 / 1,5 / 2,5 / 3,75 / 5 %.
10 000 véletlen kétéves út (4 hetes darabok). Mérjük: nettó pénz 2 év alatt (kifizetés + visszakapott díj − díjak): átlag, közép, rossz tized; esély mínuszra; megvett vizsgák száma; az első kifizetésig eltelt hónap. Mindez a mért előnnyel és FELE akkorával.
Kérdés: van-e olyan elosztott változat, amelyik mindkét előnynél többet hoz a MIND 0,75 %-nál, nem rosszabb mínuszos eséllyel?

EREDMÉNY (res.txt; két év, 5 × 80 000 €, 10 000 út):
Mért előny: MIND 0,75 %: közép +32 067 €, mínuszos esély 23 %, 8 vizsga; MIND 1,5 %: +101 477 €, 6 %, 24 vizsga; ELOSZTVA 0,75 %: -2 700 €, 85 %; ELOSZTVA 3,75 % (ugyanakkora össztét, mint MIND 0,75 %): +51 034 €, 2 %, 28 vizsga.
Fele előny: MIND 0,75 % +6 547 € (42 %); MIND 1,5 % +58 904 € (16 %); ELOSZTVA 3,75 % +37 020 € (5 %).
Válasz: az előre feltett kérdésre igen (ELOSZTVA 3,75 % jobb a MIND 0,75 %-nál), de azonos kockázatnál a MIND messze többet hoz, és a MIND 1,5 % mindkettőt veri pénzben.
FIGYELEM: a modell NULLA előnnyel is pluszt mutat (MIND 3 %: +138 000 € átlag), mert a vizsgadíj kicsi a kifizethető pénzhez képest. Ez a szabályok matematikája; a cégek túlzott kockázat, azonos stratégia és tőkehatár miatt kizárhatnak, ezt a modell nem tudja. A nagy kockázatú sorok ezért felső becslések.

EGY SZÁMLA (Ádám: „Nézd meg"), futtatás ELŐTT rögzítve: 80 000 €, 540 € díj, 0,5 / 0,75 / 1 / 1,25 / 1,5 / 2 % kockázat (bitcoin ennek harmada), (a) állandó kockázattal és (b) a robot fékjével: 2 % esés után fele, amíg az esés felét vissza nem hozza. Napi határ 5 % és 3 % (utóbbinál a második cél 6 %). EGY vizsga, bukás után nincs új. Két év, 20 000 út; mért és fele előny. Mérjük: átment-e, bukott-e, első kifizetés ideje, kifizetés két év alatt.
Választás: a legnagyobb középső pénz FELE előnynél úgy, hogy a vizsga bukási esélye mindkét napi határnál 25 % alatt marad fele előnynél is.

EREDMÉNY, EGY SZÁMLA (egy.txt): a robot fékjével, napi 5 %: 0,75 %: átment 58 %, elbukott 6 %, 36 % két év után is fut, közép +673 €; 1 %: 67 / 14 / 18 %, közép +3 212 €; 1,5 %: 65 / 32 / 3 %, közép +3 171 €. Fele előnynél a vizsgán bukott: 0,75 % 15 %, 1 % 29 %, 1,5 % 48 %; a középső eredmény mindenhol a díj elvesztése (két éven belül nincs kifizetés).
Az előre leírt mércének (bukás < 25 % fele előnynél is) csak a fékes 0,5 és 0,75 % felel meg; a kettő közül a 0,75 % hoz többet. Marad a mostani beállítás. A robot nem változott.
