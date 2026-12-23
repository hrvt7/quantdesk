# Input files

`bars.csv` — one row per 15-minute bar, both markets on the same row, oldest first, no duplicates.

| column | meaning |
|---|---|
| `ts` | bar open, Unix seconds, UTC, divisible by 900 |
| `btc_open, btc_high, btc_low, btc_close` | BTC perpetual, traded prices |
| `eth_open, eth_high, eth_low, eth_close` | ETH perpetual, traded prices |
| `btc_bid, btc_ask, eth_bid, eth_ask` | optional: best quotes in force at `ts` (first quote at or after the bar open) |

`funding.csv` — one row per funding event and market.

| column | meaning |
|---|---|
| `ts` | funding timestamp, Unix seconds, UTC |
| `symbol` | `BTC` or `ETH` |
| `rate` | decimal, positive = longs pay shorts |

`contracts.json`

```json
{"BTC": {"step": 0.001, "min": 0.001, "source": "…"}, "ETH": {"step": 0.001, "min": 0.001, "source": "…"}}
```
Step and minimum are in coins (contract size × lot step).

Missing bars are allowed, the engine sees the gap and does not trade over it. A missing file stops the run and nothing is filled in.
Without the four quote columns the engine refuses to run unless `--no-quotes-assume-bp X` is given: every fill then costs X basis points around the bar's open, and the report says so.
