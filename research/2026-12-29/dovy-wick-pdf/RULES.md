# "Trade Into the Wick" (Dovy's PDF, October 2026), rule by rule (written 2026-12-29 before any result was seen)

Different from 2026-12-26/wick-pontos (30-minute wicks up to 48 candles old, needs a sweep, target = the open): here the wick is 15/30 minutes, at most three candles old, no sweep, the target is the wick itself, the stop is just beyond the gap.
Buy described, sell mirrored:
1. Wick: a closed 15- or 30-minute candle (clock-aligned) with an upper wick longer than its body and at least 0.3 x ATR14 of that timeframe (he says "long", the 0.3 is ours). Zone = from the top of the body to the tip.
2. Fresh: only during the next three candles of the same timeframe. Dead as soon as a later candle of that timeframe closes inside the zone, or the tip is touched.
3. 1-minute fair value gap down after the wick candle closed: high[i] < low[i-2], under the zone. The latest one counts.
4. Entry: a 1-minute close above the gap's top, price still under the zone's target; buy at the next open. Each wick once, one trade at a time.
5. Stop: bottom of the gap minus 0.05 x ATR14 (1 minute). Target: T = tip, M = middle of the wick. Skipped if the target is under 1R or the risk is under 3 x cost. Out at 16:00 New York. Stop first in the same minute.
6. P (his "pressure"), since the wick candle closed: the upper wicks of the 1-minute candles together are longer than the lower ones, and the last strong lower wick (longer than its body, at least 0.5 ATR) was absorbed: a later body closed into it.
7. E (his live bias): the 9:30 opening price is also on the target's side.
Filters: base, P, E, P+E. Windows: NY 9:30-11:00 (his) and DAY 9:30-15:00 (gold also ALL hours). Targets T, M.
Control K: the same inverted gap when there is NO fresh wick on that side, target 2R.
Magnet test, without any trade: after a wick candle closes, is the tip reached within three candles before the price moves the same distance the other way? A magnet needs clearly more than 50 % (of those that reached one of the two).
Data: QQQ 1-minute 2016-01 to 2026-12 (all exchanges), gold 1-minute 2009-2026 (as in dovy-arany-london). Cost round trip: QQQ 0.0041 % (futures), gold 0.013 %.
Accept: > +0.05R, 100+ trades, both halves positive, t >= 3, and better than K. Main cell: QQQ, NY, P+E, T.

Result (2026-12-29): REJECTED. Main cell (QQQ, NY, P+E, tip): 850 trades, 16 % winners, -0.106R, t -1.1. Every valid cell is negative on both markets (QQQ -0.04 to -0.15R, gold NY/DAY -0.07 to -0.26R). Not a magnet: the tip comes first 51.0 % / 50.6 % (QQQ 15m / 30m) and 50.2 % / 49.6 % (gold).
The gold "ALL hours" cells with E are NOT valid: before 9:30 they use that day's opening price, which is not known yet. They are left in res-arany.txt only as a record.
