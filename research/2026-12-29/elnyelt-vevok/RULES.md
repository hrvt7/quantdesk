# Absorbed buyers on gold (written 2026-12-29 12:35, before any result was seen)

Idea: on 2026-12-29 11:00-11:20 takers bought 3.4 times what they sold on OKX XAU-USDT-SWAP while the price fell; a 22 $ drop followed.
Question: does a fall follow more often than after an equal price drop WITHOUT dominant buyers?

Data: OKX official daily trade archive, XAU-USDT-SWAP, first listed day to 2026-12-28 (the day that gave the idea is left out).
1-minute bars with taker buy and sell volume. Weekends (Fri 23:00 to Mon 00:00 Vienna) and bars without 95% coverage left out.

Signal, checked at every closed 5-minute bar, window = last 20 minutes, B/S = taker buy / taker sell volume:
- short: B/S >= X and close - window open <= -D * ATR (ATR = 14 bars of 15 minutes, closed)
- long, mirror: S/B >= X and rise >= D * ATR
- window volume at least the median 20-minute volume of the last 5 trading days times 0.5
Cells: X 2 or 3; D 0 (any fall) or 0.5; hours all or 8-22 Vienna. Two sides. 16 cells.
After a signal the same side is silent for 60 minutes.

Measures
1. Move in the signal's direction after 15, 30, 60, 120 minutes in ATR; share with a move of 3 ATR or more within 60 minutes.
2. Baseline: same price condition and volume floor, same hours, but B/S (S/B) below 1. The difference is what the buyers' absorption adds.
3. Trade: next minute's open, stop 1.5 ATR, target 3 ATR, out after 4 hours; stop first if both in one minute. Cost 0.60 $ round trip.
Accept for the journal: mean > +0.05R, at least 100 trades, both halves positive, t >= 3 (16 cells).
A warning light (no trade) needs: 60-minute move better than baseline with t >= 3 and in both halves.

Result (2026-12-29): the archive starts on 2026-01-15, so 11.5 months. No cell passes. Closest: short, X 3, any fall, all hours: 149 trades, +0.27R, t 2.6 (needed 3), both halves positive; 60-minute move against the baseline t 1.9.
The long mirror loses in all eight cells. A move of 3 ATR within an hour is not more frequent than after an ordinary fall. res-extra.txt was run after the result and decides nothing.
