# HRVT Proven: the six measured rules as an MT5 Expert Advisor

- `HRVT_Proven.mq5` the robot, `HRVT_Rules.mqh` the rules as plain arithmetic. Fixed stop and target, no grid, no averaging. Demo accounts only: it refuses to start on any other account.
- `test/` compiles the same rules file with g++ and compares every signal with the TypeScript system: `g++ -O2 -o port test/port.cpp && ./port gold15.csv` against `npx tsx mt5/test/ref.ts gold15.csv`. Dec 23, 2026: 3,769 signals on four years of 15m gold bars, all identical (side, stop, target, time limit, trend count).
- Not compared: the Nasdaq rule (the system measured it on QQQ shares in the cash session; the robot reads the broker's index CFD) and order handling, which only a demo run can show.
- Differences from the public account by design: no AI decision, no test rules.
