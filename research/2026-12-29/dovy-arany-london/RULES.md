# Dovy's gold setup as one package (written 2026-12-29 before any result was seen)

Source: end of "i made 110k and went for a 2am night ride" (gold, 2025-02-04, entry 2812.65, stop 2805.21, target 2854.33; he did not take it himself).
Data: XAUUSD 1-minute, 2009, 2010, 2012, 2014-2025 (2011 and 2013 missing; clock = New York time) plus OKX XAU swap 2026-01-01 to 2026-12-27.
Day = 17:00 to 17:00 New York. Buy side described, sell side is the mirror.
1. Bias: last finished week closed up AND yesterday's close is above the 20-day average of closes. (Compared with: no bias.)
2. Zone: in the previous day's New York session (07:00-17:00 NY) the first 15-minute up candle with body >= 1.5 x ATR(14, 15 min, before it) whose session then makes a new session high at or after it. Zone = low to high of the two 15-minute candles before it. Untouched is not required (Asia touched it in his example too).
3. No trade in Asia (17:00 NY to 08:00 London). Asian low = lowest price from 19:00 NY to 08:00 London.
4. London 08:00-12:00 London time: price trades at or under the top of the zone; it may not have a 15-minute close further than one zone height under the zone. SWEEP version: it must also go under the Asian low. FREE version: no sweep needed.
5. Confirmation (he does not define it, two readings): A = 15-minute close above the open of the last down 15-minute candle, and above the zone's low (sweep: also above the Asian low); B = 5-minute close above the last confirmed 5-minute swing high (2 bars each side) formed in the last 2 hours, same extra conditions. Confirmation at the latest 12:00 London. Entry next minute's open. One trade a day a side.
6. Stop: under the London low so far, minus 10% of the zone height. Risk under 0.04% of the price is skipped. Target 2R, 4R or 6R. Out at 17:00 NY. Stop first if both in one minute.
7. Cost: 0.017% of the price, at least 0.30 $ round trip.
Cells: bias 2 x sweep 2 x confirmation 2 x target 3 = 24. The one that is his: bias + sweep + 6R (A and B).
Accept: > +0.05R, 100+ trades, both halves positive, t >= 3.

Correction (after the first run, res.txt): his own example was not reproduced with the sweep, because the spike to 2807 came at 07:25 London time and his London box starts at 07:00 London (11:00 on his UTC+4 chart). Second run res-7h.txt: London 07:00-12:00, Asia until 07:00, everything else unchanged. Both runs count, 48 cells, same acceptance bar.

Result (2026-12-29): REJECTED, 0 of 48. His version (bias + sweep, London from 07:00), confirmation B, 6R: 147 trades, 33% win, +0.204R, t 1.2, halves -0.07/+0.49. With London from 08:00 the same cell is -0.064R, so it does not survive a one-hour shift. The weekly + daily bias helps in most sweep cells but nothing comes near t 3. About 10 trades a year, so it cannot be proven soon on gold alone.
