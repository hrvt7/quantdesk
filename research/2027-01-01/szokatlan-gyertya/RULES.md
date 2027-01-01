# Szokatlanul nagy gyertya vagy forgalomugrás: mond-e valamit a folytatásról? (leírva a mérés ELŐTT, 2027-01-01 18:25)
Előzmény: Ádám a „figyelő motor” listát küldte (forgalomugrás, ATR-mozgás, Z-score anomália); „Igen” a mérésre. Ez tényellenőrzés: ha van hatás, a Coach tényként írja ki, jelzés nem lesz belőle külön mérés nélkül.
ADAT: arany 1 perces 2009–2026 (/tmp/goldutc.csv; forgalom nincs), Bitcoin és Ethereum 5 perces 2020–2026 forgalommal (/tmp/bn). 15 perces és 1 órás gyertyák. Arany 8–22 Bécs, a kriptók egész nap.
MÉRCE: a megelőző 96 gyertya valódi terjedelmének (TR) mediánja = M; forgalomnál a megelőző 96 gyertya forgalmának mediánja.
NAGY GYERTYA: TR >= 3 × M. FORGALOMUGRÁS: forgalom >= 3 × medián (csak kripto). MINDKETTŐ együtt külön sor. Egymást követő jeleknél csak az első számít (utána 4 gyertya szünet).
IRÁNY: a gyertya teste (záró − nyitó). ERŐS ZÁRÁS: a záró a gyertya irány szerinti szélső negyedében. VISSZAUTASÍTOTT: a záró a gyertya belső felében vagy az ellenoldalon.
MÉRÉS a gyertya zárójától: (1) mozgás a gyertya irányába 4, 12 és 24 gyertya múlva, M egységben; (2) melyik jön előbb 24 gyertyán belül: 1 M a gyertya irányába vagy ellene; (3) a következő 12 gyertya átlagos TR-je / M (nő-e a mozgás).
ALAP: ugyanez minden gyertyára (irány a test szerint).
HATÁS VAN, ha az irányított mozgás 12 gyertyán mindkét félidőben azonos előjelű és a napi t abszolút értéke >= 3, ÉS az „előbb éri el” arány legalább 3 ponttal eltér az 50%-tól. A (3) külön: igaz, ha az arány >= 1,3 és mindkét félidőben az.

# EREDMÉNY (2027-01-01)
IRÁNY: egyetlen cella felel meg az előre leírt feltételnek: Bitcoin, 1 órás, nagy gyertya ÉS forgalomugrás együtt: 12 gyertya múlva +0,50 M a gyertya irányába, 1380 eset, t 3,9, felek +0,62/+0,39, előbb az irányba 53,4%. Az Ethereum ugyanarra mutat, de gyengébben (+0,28 M, t 2,3), az arany 1 órás is (+0,17 M, t 2,1). 15 percen sehol nincs irány (|t| < 2,4). A „visszautasított” gyertya sem fordít megbízhatóan.
Kis hatás: 0,5 M a Bitcoin szokásos órás mozgásának fele, díjak előtt. Jelzés nem lesz belőle, a Coach tényként írja ki.
MOZGÁS NAGYSÁGA: az előre leírt 1,3-as küszöb hibás volt, mert az alap is 1,25–1,41 (az átlag mindig nagyobb a mediánnál). Az alaphoz mérve: arany 15p 1,40×, Bitcoin 15p 1,56×, Ethereum 15p 1,49×, Bitcoin 1ó 1,41×, Ethereum 1ó 1,38×, arany 1ó 1,13×; mindkét félidőben ugyanígy. A nagy gyertya után tehát nagyobb mozgás jön, irány nélkül.
COACH (Ádám: „Igen”): lib/szokatlan.ts, a naplóba és a privát Telegramjára is (18:38: „Kell Telegramra is”). Ezüstön és EUR/USD-n a tényt kiírja, statisztikát nem, mert ott nem mértük.
