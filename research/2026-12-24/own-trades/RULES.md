# Learning from our own trades (Dec 24, 2026). Method, written before the numbers were seen

Question (Ádám): why did our winners win and our losers lose, by the situation at entry, not only by rule?

Sample: account `lab`, every closed trade (open ones counted separately). `eur500`, `eur500x`, `alpaca` and `elo` copy the same signals,
so adding them would count one trade twice. Archived sets (1m, 5m, night, weekend gold) are only reported as a total.
Period: Dec 20-24, 2026. That is five calendar days, two of them a weekend or a holiday eve.

Context at entry, only from candles closed before `opened_at`:
1. trend 1h (close vs SMA200), 4h (close vs SMA50), daily (close vs SMA50), and how many of the three agree with the trade
2. ADX(14) on 1h: <20, 20-30, >30. 3. ATR(14) 1h against its own average over 100 bars: <0.8, 0.8-1.2, >1.2
4. session (Vienna): 8-12, 12-15, 15-18, 18-22, other. 5. day. 6. market, class, timeframe, side
7. cost share: costs / money at risk: <5%, 5-10%, 10-20%, >20%. 8. stop distance in ATR 1h: <0.5, 0.5-1, 1-2, >2
9. place in the day's range so far, seen in the trade's direction: bottom third, middle, top third, beyond it. 10. beyond the previous day's high/low in its direction
11. move of the last 3 hours in the trade's direction, in ATR: <-1, -1..0, 0..1, >1 (chasing)
12. crowd: other lab trades on the same market and side opened within the hour before: 0, 1-2, 3+
13. kind of rule: breakout/trend, reversal, candle pattern
After the fact (explains, cannot be traded): holding time, best and worst point (MFE, MAE) in R.

Result: net R x 1000 = euro at 1000 € risk, and the same before costs.
Test: difference of a group to the rest, with errors clustered by market x side x day (such trades are one bet), and the sign in
Dec 20-22 and Dec 23-24 separately. About 50 groups are tried: chance alone gives 2-3 with t > 2, so |t| >= 3 and the same sign in both parts
counts as "separates", everything else is luck of the week. A lesson is only what also holds on the multi-year data
(gold M15 2022->, H1 2015->; silver; BTC 15m 2020->) with the same rules and costs, by the same definition, again in both halves.

## How to run again (only new trades are added)
From any working folder that keeps the downloaded data: `npx tsx <this folder>/fetch.mts`, then `min.mts` (fetches only the missing minutes),
`live.mts` (context, groups), `near.mts` (targets; adds the new trades to `features.json`, keyed by trade id, closed ones are never rewritten).
`long.mts <GOLD|SILVER|BTC|ETH|EURUSD>`, `longcmp.mts`, `persist.mts`: the multi-year check. `bt.mts` is a copy of the research back-tester.

## Results (Dec 24, 09:55)
818 closed trades, 41% winners, **−176 € per trade at 1000 € risk, −7 € before costs**. They are about 118 separate bets (market x side x day), not 818.
Open: 120, together +11R. Context for 726: no candles for the four shares (92 trades).
A leak was found and closed on the way: the booked cost depends on how a trade ended (a target does not slip), so the cost groups use the cost known at entry.

Of about 50 groups one passes the bar written above (|t| >= 3, same sign in both parts): **cost over 20% of the risk: −472 € a trade (270 trades), t −3.2**.
Under 5%: +103 € (108 trades, t 1.7, not proven). Reversal rules +22 €, breakout/trend rules −282 €: t about 2, luck is possible.
Trend agreement, ADX, volatility, hour, place in the day's range, chasing: nothing (|t| < 2.2).

| Multi-year check (net € per trade) | Gold 2015-> | Silver 2015-> | BTC 2020-> | ETH 2020-> | EUR/USD 2022-> |
|---|---|---|---|---|---|
| all rules, before costs | −2 | −20 | −8 | +4 | −10 |
| all rules, after costs | −73 | −278 | −257 | −1107 | −157 |
| cost < 5% of risk | −13 | −20 | −61 | −173 | −99 |
| cost > 20% of risk | −306 | −435 | −536 | −1269 | −262 |
| breakout minus the rest, before costs (t) | +37 (2.8) | +14 (0.9) | +48 (4.3) | +42 (3.6) | **−85 (−6.3)** |
| with the 1h trend minus against (t) | +81 (4.3) | +51 (2.4) | +42 (2.7) | +35 (2.2) | −12 (−0.6) |

(One spread for all years, so ETH costs in the early years are overstated.)
"What works now": last week's lead of breakout over reversal rules says nothing about this week (correlation −0.08, −0.03, −0.06, 0.00, +0.09; all inside noise).
Gold breakout rules with three trends agreeing and cost < 5%: +50 € over 6752 trades, but halves −11 / +88. Not proven.

### How near the losers came to the target (726 trades with candles; 539 on 1m, 187 currency trades on 1h; stop first if a candle touches both)
431 losers: 27% got half way, 13% got 70%, 9% (37) got 80%, 4% (17) got 90%.
Target at 50/60/70/80/90/100% of the distance, all trades, winners included: −195 / −185 / −195 / −192 / −201 / **−205 €**.
At 80% it saves 83R on losers and gives up 74R on the winners. The two parts disagree (−99 vs −136, then −356 vs −326), and on 1m candles alone 80% is worse (−186 vs −158).
Multi-year, target at 70/80/90/100%: gold −81/−78/−76/−73, silver −279/−278/−280/−278, BTC −255/−256/−256/−257, ETH −1078/−1088/−1099/−1107, EUR/USD −167/−163/−159/−157: no gain.
Agrees with research/2026-12-23/exits: on the gold rules nearer or split targets lowered the result (+114 € with one target, +80 € with 0.7/2/3).
