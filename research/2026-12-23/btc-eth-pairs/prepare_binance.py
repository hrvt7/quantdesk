#!/usr/bin/env python3
"""Turns raw Binance USDT-M files (data.binance.vision, header lines removed) into the inputs of SCHEMA.md.
usage: prepare_binance.py RAW_FOLDER OUT_FOLDER   (RAW: BTCUSDT-15m.csv, ETHUSDT-15m.csv, BTCUSDT-fund.csv, ETHUSDT-fund.csv)"""
import csv, json, os, sys
raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); END = 1796083200   # 2026-12-01: funding is published up to November
def bars(s): return {int(r[0]) // 1000: r[1:5] for r in csv.reader(open(f"{raw}/{s}-15m.csv")) if int(r[0]) // 1000 < END}
b, e = bars("BTCUSDT"), bars("ETHUSDT"); both = sorted(b.keys() & e.keys())
with open(f"{out}/bars.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["ts"] + [f"{s}_{k}" for s in ("btc", "eth") for k in ("open", "high", "low", "close")]); w.writerows([t] + b[t] + e[t] for t in both)
with open(f"{out}/funding.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["ts", "symbol", "rate"])
    for s, n in (("BTCUSDT", "BTC"), ("ETHUSDT", "ETH")): w.writerows([round(int(r[0]) / 1000), n, r[2]] for r in csv.reader(open(f"{raw}/{s}-fund.csv")))
json.dump({k: {"step": .001, "min": .001, "source": "ASSUMED 0.001 coin: Binance exchangeInfo could not be read from this location; replace with the real file"} for k in ("BTC", "ETH")}, open(f"{out}/contracts.json", "w"), indent=1)
print(len(both), "aligned bars; only in one market:", len(b.keys() ^ e.keys()), "; gaps:", sum(y - x != 900 for x, y in zip(both, both[1:])))
