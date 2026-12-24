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
