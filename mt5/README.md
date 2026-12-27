# HRVT Proven: the six measured rules as an MT5 Expert Advisor

- `HRVT_Proven.mq5` the robot, `HRVT_Rules.mqh` the rules as plain arithmetic. Fixed stop and target, no grid, no averaging. Demo accounts only: it refuses to start on any other account.
- `test/` compiles the same rules file with g++ and compares every signal with the TypeScript system: `g++ -O2 -o port test/port.cpp && ./port gold15.csv` against `npx tsx mt5/test/ref.ts gold15.csv`. Dec 23, 2026: 3,769 signals on four years of 15m gold bars, all identical (side, stop, target, time limit, trend count).
- Not compared: the Nasdaq rule (the system measured it on QQQ shares in the cash session; the robot reads the broker's index CFD) and order handling, which only a demo run can show.
- Differences from the public account by design: no AI decision, no test rules.

# HRVT Stream: the public AI account copied to an MT5 demo (Dec 24, 2026, Ádám)

- `HRVT_Stream.mq5` decides nothing itself. Every 3 seconds it reads the public account's gold trades (database function `stream_mirror`, read only) and opens and closes the same trades: same ounces, stop and target moved by the difference between the gold contract and spot. So the AI's half sizes and skips are in it.
- Opens a trade only while it is at most 180 s old and price is within a quarter of the risk; never opens the same trade twice (each trade has its own magic number). Stop and target sit at the broker, so they work without a connection too. Never risks more than 2 % on one trade. Demo accounts only.
- Prices and costs are the broker's own, so results differ slightly from the page.
- Do not run it next to HRVT Proven on the same account: both would trade the same signals.
- Check of the reading and entry logic: `test/stream.cpp`. Order handling can only be seen on a demo run.

# HRVT FTMO: the five gold rules for a prop exam (Dec 24, 2026, Ádám)

- `HRVT_FTMO.mq5` + `HRVT_Rules.mqh` (signals, unchanged) + `HRVT_Guard.mqh` (limits). Starts only on simulated accounts whose server or company says FTMO.
- Risk 0.75 % of the starting balance, one position at a time, same signals, stops, targets and time limits as HRVT Proven. No Nasdaq.
- 1.80 (Dec 26, 2026, Ádám: "De tegyük rá azt is a robotra."): found gold rule `push16` (`HRVT_Push.mqh`, lib/push16.ts), 0.1 % risk, stop 2 ATR14, target 2 risks (both at the broker), at most 48 hours. Its own place beside the morning rule and the big gold rules; its losses do not stop their day, the exam limits count all. Picked out of about 525,000 variants: NOT proven, review after 40 closed trades. Check: `test/push.cpp`.
- 1.70 (Dec 26, 2026, Ádám: "felrakhatjuk"): found gold rule `m_morning` (`HRVT_Morning.mqh`, lib/mined.ts), 0.1 % risk, half out at 3 risks and the stop to the entry (the robot), the rest at 5 risks (target at the broker), at most 48 hours. It may be open beside one of the big gold rules, does not block them, and its losses do not stop their day; the exam limits count both. Found on 2015-2025, positive on 2007-2014 which it had never seen (+179 per 1000 risked, 600 trades, t 2.3), 32 % winners: small and under review after 40 closed trades. Check: `test/morning.cpp`, 2,091 of 2,091 signals identical with the lab.
- 1.60 (Dec 25, 2026, Ádám: "Tedd be a robotra is."): Bitcoin 20/200 average cross on 4h candles (`HRVT_Cross.mqh`, lib/macross.ts `ma_cross_4h`), 0.25 % risk, stop 3 ATR at the broker, no target, out (and round) at the next cross. Bitcoin only. Never next to the 20-day breakout: one position per market. A candidate, not proven (research/2026-12-25/ma-cross-btc: 158 trades, t 2.2 with financing). Check: `test/cross.cpp`.
- 1.51 (Dec 25, 2026, Ádám: "naplózzuk, csak ne jöjjön róla értesítés, de figyeljük"): every signal that is not taken goes to the journal and to `robot_events` (kind `skip`, with the reason, stored as already sent, at most 200 a day, counted apart from the trades); never a message. The four-hourly Bitcoin check is written to the journal too.
- 1.50 (Dec 25, 2026, Ádám: "Úgyhogy azt tegyük be."): rebound rule on ten coins (HRVT_Rebound.mqh), 0.2 % risk per coin down to an emergency stop 40 % below, at most 5 at once, sold after 24 hours by the clock, no new signal of a coin for 14 days (kept in a terminal global variable). Coins the server does not have are listed in the log.
- 1.40 (Dec 25, 2026, Ádám: "Jó, akkor optimalizáljuk így."): gold trades only flag, 55-bar breakout with the 100-day trend and early range entry; night-range breakout and New York opening are off (0 and -53 per 1000 risked in 2012-2022, research/2026-12-25/old-years). After a fall of 2 % of the start from the peak of the closed balance every new trade risks half, until half of the fall is won back and less than 2 % is missing. Rebuilt from the account history, so a restart changes nothing.
- Telegram (Dec 25, 2026, Ádám): every opening, closing and guard stop goes to his private chat through the database function `robot_event` (numbers only, first FTMO login wins, at most 80 a day) and the minute job. Needs WebRequest allowed for the data address in Tools, Options, Expert Advisors.
- Turtle breakout only with the 100-day gold trend (Dec 25, 2026, Ádám): `HRVT_Trend.mqh`, switch `InpTurtleTrend`. A candidate, not proven (research/2026-12-25/team). Check: `test/trend.cpp`.
- Bitcoin (Dec 25, 2026, Ádám): `HRVT_Btc.mqh`, the 20-day breakout of lib/btcbreak.ts at 0.25 % risk, any hour, stop at the broker, no target, out at the 4h close beyond the opposite 10-day extreme. A candidate, not proven (research/2026-12-25/btc-strategy). 4h and daily candles are built from hourly ones on UTC borders. Can be open next to a gold trade; the exam limits count both. Check: `test/btc.cpp`.
- Daily limit default 3 %: since Dec 17, 2026 paid 2-Step Swing accounts have 3 % for traders of some countries, others 5 %. Counted from the balance at midnight CE(S)T with open trades included. The robot steps in 0.4 % before a limit: closes its own positions and stops for the day, or for good at the total limit.
- A new trade needs room for its whole risk plus 15 % before the guard. Positions opened by hand count too; one without a stop blocks new trades. The robot never closes a position it did not open.
- No new trade: spread above 1.00 $ or 10 % of the risk, quote older than 60 s, market closed or closing within the hour (holidays included), 2 h before to 1 h after key news, outside 8 to 22 Vienna.
- Stops for good when the profit target is reached and the trading days are done.
- Checked: `test/guard.cpp` (limits, 200,000 random exams, dates, holidays); trading hours identical with lib/hours.ts for every quarter hour from Dec 20, 2026 to the end of 2027. Not checked: order handling, only a trial run can show it.

# HRVT Follow: looks after the stops of trades opened by hand (Dec 26, 2026, Ádám: "azt lenne jó, hogy ezt egy robot csinálná nekem")

- `HRVT_Follow.mq5` + `HRVT_Follow.mqh`. Only trades with magic number 0 (opened by hand), never those of a robot. At a gain of one risk the stop goes to the entry plus costs; from there it stays two risks behind the best price. Only ever closer. Opens nothing, closes nothing, targets stay. Demo accounts only.
- 1.10 also sends the trades opened by hand (magic 0, opened from Dec 27, 2026) to the private journal at `/naplo` through `hand_sync`: open and close, prices, stop, target, result, costs. It needs the data address among the allowed WebRequest addresses. The rows are readable only with the journal password (`naplo_open`, `naplo_data`); nothing from the older trades is used (Ádám, Dec 26).
- 1.11 (Dec 27, Ádám: „nem csak a kézi kötéseimet akarom naplózni"): the journal gets every position of the account with its magic number; the stop-following still touches hand trades only. On the page habits and discipline are counted from hand trades alone.
- Risk = the stop he set when the program first sees the trade; without one, or with one already in profit, 3 × ATR(14) of 15-minute candles. A trade without a stop gets none unless `InpFirst` is switched on.
- Needs its own chart: one chart holds one Expert Advisor.
- Settings from research/2026-12-26/stop-kiseres: on entries without an edge no variant earns; following two risks behind keeps more of the big winners than one or half.
- Checked: `test/follow.cpp` (6,112 trades on real minutes). Not compiled in MetaEditor yet, order handling not seen.
