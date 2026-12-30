# What gives a breakout away before the candle? Written before the first run
Data: gold 15 minutes 2009-2026 (UTC), BTC 15 minutes 2020-2026 with volume and taker side (orderflow).
Box = high and low of the last 16 candles (4 hours). Looked at every 4th candle, at its close, only if the close is inside the box. ATR = mean range of the last 96 candles.
BREAKOUT = in the next 4 candles (1 hour) one closes at least 0.5 ATR outside the box. Direction = the side of the first one.
A. Signs that it comes: narrow box, quiet last hour, big last candle, inside candle, close near an edge, hour of the day, volume rise (BTC).
B. Signs of the side: place in the box, last hour's drift, 24-hour trend, higher lows / lower highs, wicks of the last 8 candles, last swept side, number of touches of an edge, taker delta (BTC).
Each sign: best and worst fifth, 2009-17 and 2018-26 apart (BTC: 2020-22, 2023-26).
For B two numbers: share of breakouts on the named side, and money: mean move in the named direction over the next hour and four hours in ATR, before cost, for ALL cases, not only for breakouts. Place in the box names the nearer edge by geometry, so only the money counts as proof.
All signs together: gradient boosting trained on the first half, judged on the second half (AUC; 0.5 = coin).
A sign counts if both halves agree and |t| >= 3.

Addition after the first run: Vienna hours, and the side signs only where the close is in the middle 30 % of the box, because the nearer edge explains the rest (res2.txt).
