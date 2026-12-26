# Saját mintázat keresése 15 év perces aranyon — futtatás ELŐTT rögzítve, 2026-12-26 (Ádám: „a régi adatokon próbálnánk meg mintázatokat keresni, ami tök sokszor előfordult, és írható rá egy szabály"; „csak az egyetlen egy valós 15 éves mintán")
Adat: HistData XAUUSD 1 perc, 2009, 2010, 2012, 2014–2025. Csak valódi adat, nincs kevert vagy gyártott minta.
KERESÉS: 2009–2020 (10 adatév). ÉRINTETLEN: 2021–2025, csak a kiválasztott mintákon, egyszer. Utolsó próba: XAUUSDT perp 2025.12.11–2026.12.18.
Döntés minden 15 perces gyertya zárásakor, 8:00–20:00 bécsi idő, H–P; belépés a következő perc nyitóján. Vétel és eladás tükrözve, egy minta mindkét irányra ugyanaz (így az arany emelkedése nem segít).
Feltételek: kb. 70 egyszerű állítás (trend 1ó/4ó/nap/hét, napon belüli hely, tegnapi és éjszakai szintek kitörése vagy visszautasítása, gyertya teste és kanóca, sorozat, 20/55 gyertyás kitörés, RSI, átlagtól mért távolság, nyugodt/ideges, szűk nap, lendület 1ó/4ó/1n/5n, kerek szám, napszak, hétköznap). Minta = 1, 2 vagy 3 feltétel együtt.
Kilépés, négyféle (ATR14 a 15 perces gyertyán): stop 1 ATR cél 2x; stop 1 ATR cél 4x; stop 2 ATR cél 2x; stop 2 ATR cél nélkül. Mind zár 22:00-kor. A percen belül a stop számít előbbnek. Egyszerre egy kötés mintánként.
Díj: IC 0,0055 % , FTMO 0,013 % oda-vissza (csúszás nélkül).
Kiválasztás a keresési éveken: >= 400 kötés, IC díj után t >= 4, mindkét fél t >= 2, FTMO díj után is pluszos; a legjobb 20, amelyek egymással legfeljebb 50 %-ban közösek.
ÁTMENT: 2021–2025-ön FTMO díj után pluszos ÉS IC díj után t >= 3 (20 jelölt miatt), és 2026-ban is pluszos. Ami t 2–3: megfigyelésre való, nem bizonyított. Minden más: véletlen.
Kiegészítés futtatás ELŐTT (Ádám: „keressük meg azokat a pontokat, hol érdemes belépni… milyen a legtöbbet előforduló pont, ami után mindig a jó irányba"): JÓ PONT = belépve előbb jön meg 4 ATR a jó irányba, mint 1 ATR ellene. Feltételenként: hányszor volt jó pont, a szokásoshoz képest; keresési évek és érintetlen évek külön.

# 2. kör: több gyertyaméret — futtatás ELŐTT rögzítve (Ádám: „félórás, egyórás, 5 perces, 15 perces, 4 órás gyertyákon is")
Ugyanazok a feltételek és kilépések a 5p, 15p, 30p, 1ó, 4ó gyertyák zárásakor; ATR a saját gyertyán; az út mindig perces adaton. Zárás: 5p/15p/30p 22:00-kor, 1ó legfeljebb 48 óra, 4ó legfeljebb 5 nap múlva (ott éjszakai díj: vétel 0,0143 %, eladás +0,0098 % éjszakánként).
Legkevesebb kötés a keresési éveken: 400 (1ó: 250, 4ó: 150). Küszöbök változatlanok; jelölt idősíkonként legfeljebb 12, együtt kb. 60, ezért az érintetlen éveken t >= 3 kell, és 2026-ban is pluszos.
Javítás az 1. körhöz: a „jó pont" arány félrevezető volt, mert este kevesebb idő marad a 4x célig; helyette a díj nélküli átlagot mutatom feltételenként.

## Eredmény
Kb. 525 ezer minta × kilépés öt gyertyaméreten. A keresési éveken 68 érte el a küszöböt (sok átfed), az érintetlen éveken EGYIK SEM (legjobb t 2,1, az 2026-ban mínuszos). A jelöltek átlaga a keresési időszak kb. harmadára-negyedére esett vissza, FTMO díjjal 5 percen −22, 15 percen −7, 30 percen +12, 1 órán +34, 4 órán +40 euró 1000 € kockázatnál.
Közben talált hiba: a 4 órás „éjszakai sáv" a következő éjszakát is beleszámolta (t = 10 lett belőle); javítva, a nolook.py.txt vágásos próbája mind az öt méreten 0 eltérés.
Következetes szál: a trend/lendület irányába. Legegyszerűbb: 1 órás gyertya, az utolsó 16 óra mozgása > 1,2 × ATR14 × 4, arra belépni, stop 2 ATR, cél 2x (mom.txt): FTMO díjjal +86 / +67 / +63 (keresés / érintetlen / 2026), 1231 kötés 15 év alatt t 1,9. NEM bizonyított, és utólag kiválasztott: legfeljebb laborba.
Laborba betéve: lib/push16.ts, kulcs push16, tizedkockázat (Ádám: „Letehetjük, ja."). 2026 mind a 3042 belépő óráján ugyanaz a jel, mint itt. Áttekintés 40 lezárt kötés után.
