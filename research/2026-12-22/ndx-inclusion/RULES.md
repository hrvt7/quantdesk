# Nasdaq-100 inclusion: does the stock fall afterwards? (written before looking at any result)
Hypothesis (Ádám, Dec 22): a stock that has just joined the Nasdaq-100 falls, because the buying before the inclusion is over.
Data: Yahoo daily bars, split adjusted. Events: additions 2015-2026 on Wikipedia. Left out: spin-offs, name changes, share-class rows, fewer than 30 bars before the event, ANT itself (it gave the idea).
D = first trading day in the index. Base price = close of D-1.
1. Main: return D-1 close → D+9 close (10 trading days) minus QQQ over the same days. Also 1, 5, 20 days.
2. Subset like ANT: up at least 15% in the 10 trading days before D.
3. Trade: short at the open of D, stop 2×ATR(14), target 4×ATR, out at the close of day 10; stop first if both in one bar; gap through the stop fills at the open; cost 0.1% round trip.
t-values are clustered by date (one mean per event date).
Accept only if: trade > +0.05R, at least 100 trades, both halves positive, t ≥ 2.
