# The jump before the 15-minute close (Adam: "a zárás előtti 1-2 percben brutálisan megugrik valamelyik irányba"), written before the first run
Gold M1, 2009-2026, full 15-minute candles, 8:00-22:00 Vienna.
1. Size: the average range of each minute 0..14 of the candle against the average minute of the same candle. Also the share of minutes with more than 3x the average.
2. Direction of the last two minutes (open of minute 13 to close of minute 14) with: TREND = 20 EMA of the 15m closes rising / falling over 4 closed candles; CANDLE = the candle's own direction up to minute 13; STRONG = the candle so far moved more than one ATR14; BIG = 50 EMA of 1h over 5 candles; PREV = colour of the last candle. Share in that direction and average move in ATR and in percent. The same for the first two minutes of the next candle.
3. Trade: enter at the open of minute 13 in that direction, out at the close. Cost 0.02 %.
Something is there if the share is at least 52 %, the same sign in 2009-2017 and 2018-2026, and t >= 4. A trade only if the move beats the cost.

## Result
No jump before the close: minutes 13-14 are average in size (0.95-0.98x), the first minute AFTER the close is the biggest (1.17x). Direction: trend 49.9 %, big trend 50.4 %; slightly against the candle so far (48.5 %, 46.3 % after a strong candle, weaker lately). Far below the cost. After a big last-minute jump the next two minutes go on in the same direction only 44 % of the time (0.04 ATR back). No trade.
