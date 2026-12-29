# Liquidity sweep on 1-minute gold with a displacement entry (written 2026-12-29 12:38, before any result was seen)

Follow-up to 2026-12-23/sweep-4h (15-minute bars, rejected). Source: picture of @unprofitrader, 1-minute gold, 2026-12-28: sweep of a higher-time-frame low, entry after a strong candle, stop under that candle, about 4R.
Data: OKX XAU-USDT-SWAP 1-minute candles, 2025-04-09 to 2026-12-27 (the day of the picture and today are left out). Weekends left out.
Level: last confirmed swing low / high (2 bars each side) of 4-hour or 1-hour candles, not touched since it was confirmed; each level once.
Long (short is the mirror): a 1-minute low goes under the level; within 30 minutes a 1-minute close is back above it; within 30 minutes after that a green candle with body >= 2 x ATR(14, 1 min, before it) closes above the level. Entry at the next minute's open.
Stop: K under that candle, or S under the lowest price since the sweep, both minus 0.10 $; risk below 1.50 $ is skipped. Target 2R or 4R. Out after 8 hours. Stop first if both in one minute. Cost 0.60 $ round trip. One position at a time.
Hours: all or 8-22 Vienna. 2 x 2 x 2 x 2 = 16 cells, both sides pooled.
Accept: > +0.05R, 100+ trades, both halves positive, t >= 3.

Result (2026-12-29): REJECTED, 0 of 16. Best cell: 1-hour level, stop under the candle, 4R, all hours: 591 trades, +0.018R, t 0.2 (+0.201R before costs). The 4-hour level loses in all eight cells, 8-22 loses in all eight.
