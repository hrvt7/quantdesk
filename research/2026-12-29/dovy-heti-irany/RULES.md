# "Trade only with the weekly bias" (written 2026-12-29 15:32, before any result was seen)

Source: a trader's talk ("i made 110k", 2025): weekly candle gives the bias (example: bullish engulfing), daily structure must agree, never against it, and stay away while the market consolidates.
Data: Yahoo daily bars, from 2004 (or the first day) to 2026-12-25: gold, silver, oil, EURUSD, EURJPY, GBPUSD, USDJPY, AUDUSD, QQQ, S&P 500, DAX, BTC. Weeks Monday to Friday (BTC Monday to Sunday).

Bias at the end of a week
- E engulfing: the week closes the other way than the week before, and its close is beyond that week's open
- B body: body at least half of the week's range
- +D: the last broken daily swing (2 bars on both sides, by close) points the same way
Consolidation: the last 4 weeks together are at most 2 average weekly ranges (12 weeks) tall.

Measures
1. Next week's move in the bias direction, in average weekly ranges, minus the market's own average week (so a market that only rose gives no credit). Share of weeks in the right direction.
2. Trade in the bias direction, one a week: M = Monday's open, or P = limit 0.5 daily ATR14 better than Monday's open, valid all week. Stop 1 daily ATR, target 3 ATR, out at the week's last close. Stop first if both on one day. Cost 0.02 % (currencies), 0.04 % (others). The same trades AGAINST the bias as the control.
3. The same trades split by consolidation.
Cells: E, B, E+D, B+D times M, P = 8. Significance on weekly averages over the markets, since they move together.
Accept: > +0.05R, 100+ trades, both halves positive, t >= 3, and better than against.
4. "Cut it off": on the best cell's trades in order, stop after giving back 20 % of the peak gain until the shadow result makes a new 10-trade high. Description only.

Result (2026-12-29): REJECTED, 0 of 8. The weekly candle does not point to the next week: right 48.8 to 50.5 % of the time, nothing left once the market's own drift is taken out (t -1.4 to 0). With the bias -0.01 to -0.09R, against it about the same. Consolidation did not separate good trades from bad ones. Positive on BTC, silver and gold, negative or about zero elsewhere. The cut-off test ran on a losing series and shows nothing useful.
