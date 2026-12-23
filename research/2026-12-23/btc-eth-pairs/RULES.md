# BTC–ETH paired perpetuals: rules, written before the first run (2026-12-23 12:55)

Given by the brief
- log ETH = a + b·log BTC, ordinary least squares on the previous 672 closed 15m bars (7 days), the current bar excluded. s = residual standard deviation on the same window (n−2). z = (log ETH − a − b·log BTC)/s.
- z > 2: short ETH, buy b × the ETH notional in BTC. z < −2: the reverse. Fills on the next quotes. Quantities frozen.
- Close both legs when the trade's z is back under 0.4, beyond 3.5, or after 16 bars.

Choices the brief leaves open (fixed here, not tuned)
- z during a trade uses the a, b, s frozen at entry: that is the spread actually held. Sensitivity: rolling a, b, s.
- "Under 0.4" is measured in the trade's direction, so jumping past zero also closes.
- No entry when |z| ≥ 3.5 already. After an exit, |z| must first come back under 2 before a new entry.
- Unstable hedge = skip: b ≤ 0, b outside 0.3–3, R² < 0.5, or b of the two window halves differs by more than 0.5. A gap in either market inside the window also skips.
- ETH leg 50,000 USD, BTC leg b × that. Capital 100,000 USD, no compounding. Quantities rounded down to the contract step.
- Fees 0.05% taker on each of the four fills. Without recorded quotes: half spread + slippage assumed 1.0 bp per fill (stress 3 bp).
- Funding: rate × quantity × price at every funding timestamp T with entry < T ≤ exit.
- Delayed hedge: the BTC leg fills one bar (15 minutes) after the ETH leg, at entry and at exit.
- Failed second leg: ETH fills, BTC does not; ETH is closed at the next bar's open. Measured on every trade, and in a random run where 2% of the trades fail (seed 7).
- Comparison: same signals, BTC notional = ETH notional (dollar-neutral).

Splits by time: train 50%, validation 20%, holdout 30%.
Tuning: the brief's rule is judged as it is. A small grid (entry 1.5/2/2.5/3, exit 0/0.4/0.8, time stop 16/32/96, window 3/7/14 days) may be ranked on train and checked on validation; only the single winner is run once on the holdout.
Acceptance (house rule): net positive in train+validation and in holdout, at least 100 trades, t ≥ 2 on net trade results, both halves positive. Otherwise it is not traded, not even in the lab.

Data end: 2026-11-30, the last month whose funding file is published.
