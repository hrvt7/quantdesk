# Percoco "Elite Trader Playbook" (INEVITRADE), written down before the test, 2026-12-23

Source: 8-page PDF. The two private indicators are not disclosed and cannot be tested. Everything below is what the PDF states, plus the choices needed to make it a rule (marked *).

## A. Reversal model
- 15m bias: long when the last confirmed 15m swing break was upwards (close above the last swing high), short when downwards. Swing = 3 bars each side*.
- Key area: price has touched, within the last 4 h*, an untested-until-then 15m fair value gap in the bias direction (at most 24 h old*).
- 1m change of character: after the touch, a 1m close beyond the last confirmed 1m swing (3 bars each side*) in the bias direction. The leg runs from the extreme since the touch to the highest (long) price reached up to that close.
- A 1m fair value gap must exist inside that leg. Entry: limit at the midpoint of the largest such gap, only if it lies between the 50% and 61.8% retracement, widened to 38.2%–78.6%* because an exact hit is rare; variant "strict" keeps 50–61.8%.
- Stop just beyond the leg's start. Order valid 60 min*. Target 2R* (the PDF gives none); variants 1R and 3R. Break-even move when the leg's end is broken (as drawn) is a variant.
- At most 6 h in the trade*. One position per market. Same bar: stop counts first.
## B. Continuation model with the ladder from the PDF's sheet
- 15m: EMA 20 > 50 > 200* (aligned averages); 1m: EMA 20 crosses above EMA 50* (the "EMA flip"). Range = last low before the flip to the high after it, confirmed when price pulls back.
- Entry 0.618, add at 0.382 and 0.17, sizes 6.1 : 18.3 : 30.5, stop -0.05. Target of the first 1.272, moved after each add so that the gain equals the sheet's (1.75% and 2.12% of the account against 10% risk).
- 1R = the full loss with all three filled. This adds to a loser with growing size, so it could never go live here (no martingale); measured only for information.
## Markets, costs, acceptance
BTC and ETH perpetual, 1m, 2020-01 to 2026-12-22. Cost per side 0.05% taker, 0.02% maker for limit entries and targets, no slippage added; a zero-cost run is shown next to it.
Accepted only if mean > +0.05R after costs, at least 100 trades, both halves positive, t >= 2, on the main variant. Other variants are for information.
