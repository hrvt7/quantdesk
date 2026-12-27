# Követő stop: eredmény (2026-12-27)
Euró kötésenként, 1000 € kockázatnál, a mai beállításhoz (1 kockázatnál indul, 2-vel mögötte) képest. BTC 1 perces, 2020 – 2026-12-22, 32 086 kötés, díjjal, cél nélkül.
- nincs húzás +34 (t 2,0; mind a 6 félben jobb); csak költség fölé, követés nélkül +26 (t 2,2); 3-nál indul, 3-mal mögötte +25 (t 1,5)
- 1,5-nél indul −6, 2-nél −2 (azonos távolsággal); 1-gyel mögötte −34 … −22
- kiszállás a stop 75 %-ánál −11, 90 %-ánál +1
- 3 kockázatnyi céllal alig van különbség (−3 … 0), a szoros követés −26 (t −2,8)
Egyik sem éri el az előre leírt t ≥ 3 küszöböt: nem bizonyított.

A mai 34 lezárt kézi kötés újrajátszása (mai.txt) csak leírás: a kézi zárások nélkül számol, egy nap, szabály nem jön belőle.

## Az 50 182,3-as eladás (1,5 lot)
MT5 napló (szerveridő = bécsi): 19:38 a követő az akkori stopból 126,41 $ kockázatot jegyzett meg. A stop később 50 449-re került (267 $), a program ezt nem vette át. 21:03-kor, kb. 126 $ nyereségnél költség fölé húzta, 21:12-kor 50 141,42-re, 21:20-kor ott zárt, közel nullán. 267 $-ral számolva addig nem mozdult volna (a legjobb kb. 160 $ volt), és a 49 810-es cél később teljesült: kb. +480 €.
Javítás: HRVT_Follow 1.14, a távolabb tett stop lesz az új kockázat; a közelebb húzott nem csökkenti.
