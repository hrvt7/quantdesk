# Hozzáad-e az AI véleménye a kódhoz? – rögzítve az első AI-vélemény ELŐTT (2027-01-02)
Visszatesztelni nem lehet: a modell a múltbeli híreket és árakat már ismerheti. Ezért előre mérjük, élő jeleken.
Minden jelnél megmarad a kód ítélete (code.w) és a végső (w). Modell: claude-haiku-5-5.
Mérték: a lezárt laborkötés eredménye 100 € kockázatra × súly. Különbség = (w − code.w) × eredmény.
Az AI csak lejjebb mehet, ezért akkor ér valamit, ha amit csökkent vagy kihagy, az átlagban veszteséges.
Ítélet 100 olyan jel után, ahol w < code.w: ezek átlaga (100 € kockázatra, súly nélkül) < −5 €, és rosszabb, mint a változatlanul hagyottaké, t ≥ 2. Ha nem, az AI ítélete csak szöveg marad, a kockázatot a kód adja.
A „várj” külön: a jel árához képest a várt esemény után elérhető ár jobb-e; csak leírás.
Modellváltásnál újrakezdjük a számolást.
