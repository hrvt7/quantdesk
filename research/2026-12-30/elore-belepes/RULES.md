# Early entry, before the candle closes (written before the run, Dec 30, Ádám)
Question: "lehet, hogy pont azért esik 10 dollárt a szabályig… hol a határ, ami még jól működhet?"
Gold, 1-minute path 2009–2026-12, entries 8:00–22:00 Vienna, one position per rule, cost 0.02 % of price per trade.
Rules: donchian 4h (stop 1 ATR, target 1.5), turtle55 1h (2 / 4), macd_cross 1h (1.5 / 2.5).
Base: enter at the close beyond the level. Early: the first minute the price comes within d ATR of the level inside a candle, d = 0 (touch), 0.1, 0.25, 0.5, 1.
Exits: H = same stop and target distances from the entry; Z = as H, but out at the candle's close when it did not close beyond the level; T = stop and target stay where the level would put them.
45 cells. Accepted only if the average beats the base by > 0.05R, average > +0.05R, both halves (to 2017, from 2018) positive and t >= 3. Otherwise nothing changes.
