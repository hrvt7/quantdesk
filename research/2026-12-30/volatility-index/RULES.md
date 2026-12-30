# Volatility Index (Wilder ATR stop-and-reverse) on gold M15, written before the first run
Line = highest close since the last flip minus k x ATR (up), lowest close plus k x ATR (down). Flip when a 15M candle closes beyond it. ATR 7, 10, 14, 20; k 2, 3.
Trade each flip at the next open, out at the next flip. Result in % of price and in units of the first stop. Cost 0.02 %. Also: share of flips that are still right after 1 and 4 hours.
Accept: > +0.05R, both halves positive, t >= 2.5.
