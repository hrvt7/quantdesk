# Díjszűrő a laborban (2026-12-24, Ádám igenje 10:11-kor)
Szabály: kimarad az a jel, ahol a belépéskor számolt várható díj (spread + jutalék + becsült csúszás, be és ki; lib/costs.ts costShare) a kockázat (belépő–stop távolság × méret) 20%-ánál több.
Mérés: a labor minden jelet tovább köt; a szűrt eredményt mellette számoljuk, csak a 2026-12-24 10:30 (Bécs) UTÁN nyitott kötésekből. A korábbi 818 kötés (−143 919 € → a tényleges díjjal szűrve −11 546 €) az ötlet forrása, nem bizonyíték.
Értékelés 300 új lezárt kötésnél: a kihagyott kötések átlaga legyen egyértelműen rosszabb a megtartottakénál (t ≥ 2). A szűrő csak akkor ad nyereséget, ha a megtartottak átlaga is pozitív; enélkül éles számlára nem kerül.
