# Selling the bounce to the 20 average (what Adam does by hand), written before the first run
Gold M15 signals, M1 fills, 2009-2026. Shorts described, longs mirrored. Finished candles only.
State: close under the day's average price (from 0:00 UTC, typical price, equal weights: the data has no volume) and under the 20-candle average, which is lower than 4 candles ago.
Trend filter: NONE, or BIG = the 50 EMA falls on both the 1h and the 4h chart (now against 5 candles ago).
Entries: LIMIT = sell at the average of the last closed candle, valid for the next candle. CLOSE = a candle touches the average and closes red under it: sell its close. CHASE = the close is more than 1.5 ATR14 under the average: sell at once (the opposite of waiting).
Stop 1.5 ATR14. Target 2x the stop, or DAY = the day's low so far if it is at least as far as the stop. Out after 24 hours. Entries 8:00-22:00 Vienna, one position at a time. Stop first in the same minute. Cost 0.02 %, also with none.
Accept: > +0.05R, >= 100 trades, both halves positive, t >= 3 (12 cells).
