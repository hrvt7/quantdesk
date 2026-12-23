# BTC–ETH paired perpetuals: replay and test

    python3 pairs.py DATA_FOLDER --no-quotes-assume-bp 1 --out out --dashboard     # needs only numpy
    python3 -m pytest -q test_pairs.py                                             # synthetic fixtures, code checks only

Open `out/dashboard.html` from disk. `out/trades.csv` has one row per fill (four per trade), `out/report.json` all totals.
Inputs: SCHEMA.md. Rules fixed before the first run: RULES.md. Real data: Binance USDT-M files from data.binance.vision, turned into inputs by `prepare_binance.py`.
With recorded quotes in bars.csv, leave `--no-quotes-assume-bp` out. No network code, no wallet, no orders.

## Result, 2020-01 to 2026-11 (50,000 USD ETH leg)

| split | trades | before costs | net | t |
|---|---|---|---|---|
| train | 552 | −20,615 | −93,085 | −6.9 |
| validation | 201 | −4,686 | −27,878 | −6.2 |
| holdout | 315 | +844 | −43,080 | −5.5 |

Rejected. Gross is about 3 USD a trade on the holdout, costs are about 140 USD. None of 108 parameter sets was positive on train.

## Still missing
- best bid/ask for BTCUSDT and ETHUSDT perpetuals at each 15-minute mark for the whole period (Binance publishes `bookTicker` for a part of 2023–2024 only); on one recorded day, 2023-10-18, the half spread was 0.02–0.03 bp
- Binance `exchangeInfo` (contract steps); 0.001 coin is assumed
