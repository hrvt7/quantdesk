#!/usr/bin/env python3
"""BTC-ETH paired perpetuals: residual z-score, frozen hedge, two-leg execution, funding, broken hedges.
Research only: reads files, writes files, has no network code and cannot place orders. Rules: RULES.md, inputs: SCHEMA.md."""
import argparse, csv, json, math, os, sys
from dataclasses import dataclass, replace
import numpy as np

BAR = 900
class Missing(Exception): pass

@dataclass(frozen=True)
class Cfg:
    entry: float = 2.0; exit: float = 0.4; stop: float = 3.5; max_bars: int = 16; window: int = 672
    b_lo: float = 0.3; b_hi: float = 3.0; r2_min: float = 0.5; split_max: float = 0.5
    notional: float = 50_000.0; capital: float = 100_000.0; fee: float = 0.0005; cost_bp: float = 1.0
    hedge: str = "beta"        # beta | dollar
    z_mode: str = "frozen"     # frozen | rolling
    delay: int = 0             # bars by which the BTC leg is late, at entry and at exit
    fail_p: float = 0.0        # chance that the BTC leg never fills; ETH is closed on the next bar
    seed: int = 7

# ---------- input
def load(folder, need_quotes=True):
    p = {n: os.path.join(folder, n) for n in ("bars.csv", "funding.csv", "contracts.json")}
    gone = [n for n, f in p.items() if not os.path.exists(f)]
    if gone: raise Missing("Missing files: " + ", ".join(gone) + ". See SCHEMA.md. No results were produced.")
    with open(p["bars.csv"]) as f: cols = f.readline().strip().split(",")
    base = ["ts"] + [f"{s}_{k}" for s in ("btc", "eth") for k in ("open", "high", "low", "close")]
    lack = [c for c in base if c not in cols]
    if lack: raise Missing("bars.csv lacks columns: " + ", ".join(lack) + ". No results were produced.")
    a = np.loadtxt(p["bars.csv"], delimiter=",", skiprows=1, ndmin=2); D = {c: a[:, i] for i, c in enumerate(cols)}
    q = [f"{s}_{k}" for s in ("btc", "eth") for k in ("bid", "ask")]; D["quotes"] = all(c in cols for c in q)
    if need_quotes and not D["quotes"]: raise Missing("bars.csv has no recorded quotes (" + ", ".join(q) + "). Supply them, or accept a cost assumption with --no-quotes-assume-bp. No results were produced.")
    t = D["ts"]
    if (np.diff(t) <= 0).any() or (t % BAR != 0).any(): raise Missing("bars.csv: ts must rise strictly and fall on 15-minute marks.")
    if not np.isfinite(a).all() or (a[:, 1:] <= 0).any(): raise Missing("bars.csv: empty or non-positive prices.")
    F = {"BTC": {}, "ETH": {}}
    for r in csv.DictReader(open(p["funding.csv"])): F[r["symbol"]][int(float(r["ts"]))] = float(r["rate"])
    if not F["BTC"] or not F["ETH"]: raise Missing("funding.csv must hold both BTC and ETH.")
    D["funding"] = F; D["spec"] = json.load(open(p["contracts.json"])); return D

# ---------- model
def fit(D, c):
    """Rolling OLS on the `window` bars BEFORE each bar. Everything at index t is known at the close of bar t."""
    x, y, n, w = np.log(D["btc_close"]), np.log(D["eth_close"]), len(D["ts"]), c.window
    mx, my = x.mean(), y.mean(); x, y = x - mx, y - my          # centred only for numerical accuracy
    cs = [np.concatenate([[0], np.cumsum(v)]) for v in (x, y, x * x, x * y, y * y)]
    def ols(a, b):                                              # window [t-a, t-b)
        out = np.full((4, n), np.nan); t = np.arange(a, n); m = a - b
        sx, sy, sxx, sxy, syy = (v[t - b] - v[t - a] for v in cs)
        vx, vy, vxy = sxx - sx * sx / m, syy - sy * sy / m, sxy - sx * sy / m
        with np.errstate(all="ignore"): B = vxy / vx; rss = np.maximum(vy - B * vxy, 0); r2 = 1 - rss / vy
        out[:, t] = B, (sy - B * sx) / m, np.sqrt(rss / (m - 2)), r2; return out
    h = w // 2; B, A, S, R = ols(w, 0); b1 = ols(w, h)[0]; b2 = ols(h, 0)[0]
    Z = (y - A - B * x) / S; whole = np.zeros(n, bool); whole[w:] = (D["ts"][w:] - D["ts"][:-w]) == w * BAR
    with np.errstate(invalid="ignore"): good = whole & (S > 0) & (B >= c.b_lo) & (B <= c.b_hi) & (R >= c.r2_min) & (np.abs(b1 - b2) <= c.split_max)
    return dict(x=x, y=y, a=A, b=B, s=S, r2=R, z=Z, good=good, whole=whole, db=np.abs(b1 - b2))

def floor(q, sp): s = sp["step"]; q = math.floor(q / s + 1e-9) * s; return round(q, 10) if q >= sp["min"] - 1e-12 else 0.0

def run(D, c, lo=0, hi=None, M=None):
    """Trades whose signal falls in [lo, hi). Returns the trades and the account's change bar by bar."""
    M = M or fit(D, c); ts, n = D["ts"], len(D["ts"]); hi = min(hi or n, n); F, sp = D["funding"], D["spec"]; rng = np.random.default_rng(c.seed)
    P = {"BTC": D["btc_open"], "ETH": D["eth_open"]}; quotes = D["quotes"]; pnl = np.zeros(n); T = []; skipped = dict(unstable=0, beyond_stop=0, gap=0, too_small=0, end=0)
    def fill(sym, i, side):                                     # side +1 buys, at the ask; returns price paid and the loss against mid
        k = sym.lower()
        if quotes: b, a = D[k + "_bid"][i], D[k + "_ask"][i]; mid = (a + b) / 2; px = (a if side > 0 else b) * (1 + side * c.cost_bp / 1e4)
        else: mid = P[sym][i]; px = mid * (1 + side * c.cost_bp / 1e4)
        return px, abs(px - mid)
    armed, t = True, max(lo, c.window)
    while t < hi:
        z = M["z"][t]
        if not np.isfinite(z) or abs(z) <= c.entry: armed = True; t += 1; continue
        if not armed: t += 1; continue
        if not M["good"][t]: skipped["unstable"] += 1; armed = False; t += 1; continue
        if abs(z) >= c.stop: skipped["beyond_stop"] += 1; armed = False; t += 1; continue
        e = t + 1; last = e + c.max_bars + c.delay + 1
        if last >= n or last >= hi: skipped["end"] += 1; break       # a trade may not reach into the next split
        if ts[last] - ts[t] != (last - t) * BAR: skipped["gap"] += 1; armed = False; t += 1; continue
        side = -1 if z > 0 else 1; b = M["b"][t]                     # side of the ETH leg
        qe = floor(c.notional / P["ETH"][e], sp["ETH"]); qb = floor((b if c.hedge == "beta" else 1.0) * c.notional / P["BTC"][e], sp["BTC"])
        if not qe or not qb: skipped["too_small"] += 1; armed = False; t += 1; continue
        def zat(j): return ((M["y"][j] - M["a"][t] - b * M["x"][j]) / M["s"][t]) if c.z_mode == "frozen" else M["z"][j]
        fail = c.fail_p > 0 and rng.random() < c.fail_p
        if fail: why, x = "second leg failed", e + 1
        else:
            why = "time"; k = e + c.max_bars - 1
            for j in range(e, e + c.max_bars):
                q = -side * zat(j)
                if q < c.exit: why, k = "converged", j; break
                if q > c.stop: why, k = "stop", j; break
            x = k + 1
        legs = [("ETH", side, qe, e, x)] + ([] if fail else [("BTC", -side, qb, e + c.delay, x + c.delay)])
        fees = slip = fund = gross = 0.0; L = []; naked = 0.0
        for sym, s, q, i0, i1 in legs:
            p0, d0 = fill(sym, i0, s); p1, d1 = fill(sym, i1, -s); f = (p0 + p1) * q * c.fee; mid = P[sym]
            g = s * q * ((p1 + s * d1) - (p0 - s * d0)); fu = 0.0
            m = s * q * np.diff(mid[i0:i1 + 1]); pnl[i0:i1] += m; pnl[i0] -= p0 * q * c.fee + q * d0; pnl[i1] -= p1 * q * c.fee + q * d1
            if quotes: pnl[i1 - 1] += g - m.sum()                # mid of the quotes against the traded open
            for u in range(i0 + 1, i1 + 1):
                r = F[sym].get(int(ts[u]))
                if r is not None: v = -s * q * mid[u] * r; fu += v; pnl[u] += v
            fees += f; slip += q * (d0 + d1); fund += fu; gross += g
            L += [(i0, sym, "buy" if s > 0 else "sell", q, p0, p0 * q * c.fee, "open"), (i1, sym, "sell" if s > 0 else "buy", q, p1, p1 * q * c.fee, "close")]
        # what the position without its hedge did: the bars in which only one leg was on
        if fail: naked = gross
        elif c.delay: naked = side * qe * (P["ETH"][e + c.delay] - P["ETH"][e]) - side * qb * (P["BTC"][x + c.delay] - P["BTC"][x])
        # had the BTC leg failed on this trade: ETH alone for one bar, two ETH fills
        pe0, de0 = fill("ETH", e, side); pe1, de1 = fill("ETH", e + 1, -side); r = F["ETH"].get(int(ts[e + 1])); orphan = side * qe * (pe1 - pe0) - (pe0 + pe1) * qe * c.fee - (side * qe * P["ETH"][e + 1] * r if r is not None else 0)
        end = x + (0 if fail else c.delay)
        T.append(dict(id=len(T) + 1, signal=t, entry=e, exit=x, end=end, side="short ETH / long BTC" if side < 0 else "long ETH / short BTC", z=z, z_exit=zat(x - 1), beta=b, a=M["a"][t], s=M["s"][t], r2=M["r2"][t], qe=qe, qb=0.0 if fail else qb, why=why, bars=x - e, gross=gross, fees=fees, slip=slip, funding=fund, net=gross - fees - slip + fund, naked=naked, orphan=orphan, legs=L))
        armed = False; t = max(x - 1, t + 1)                        # the exit candle itself may re-arm
        while t < min(end, hi):
            if abs(M["z"][t]) <= c.entry: armed = True
            t += 1
    return T, pnl, skipped

def stats(T, pnl, c, ts, lo, hi):
    n = len(T); r = np.array([x["net"] for x in T]); eq = np.cumsum(pnl[lo:hi]); dd = float((np.maximum.accumulate(np.maximum(eq, 0)) - eq).max()) if len(eq) else 0.0
    s = lambda k: float(sum(x[k] for x in T)); day = pnl[lo:hi][: (hi - lo) // 96 * 96].reshape(-1, 96).sum(1); sd = day.std(ddof=1) if len(day) > 1 else 0
    return dict(trades=n, win=float((r > 0).mean()) if n else None, gross=s("gross"), fees=s("fees"), slip=s("slip"), funding=s("funding"), net=s("net"), avg=float(r.mean()) if n else None, avg_gross=s("gross") / n if n else None,
        t=float(r.mean() / (r.std(ddof=1) / math.sqrt(n))) if n > 2 and r.std() > 0 else None, dd=dd, dd_pct=dd / c.capital * 100, sharpe=float(day.mean() / sd * math.sqrt(365)) if sd > 0 else None, years=(ts[hi - 1] - ts[lo]) / 31557600, why={k: sum(x["why"] == k for x in T) for k in ("converged", "stop", "time", "second leg failed")})

def splits(n): a, b = int(n * .5), int(n * .7); return dict(train=(0, a), validation=(a, b), holdout=(b, n))

# ---------- report
def write_log(path, T, ts):
    iso = lambda i: np.datetime64(int(ts[i]), "s").item().strftime("%Y-%m-%d %H:%M")
    with open(path, "w", newline="") as f:
        w = csv.writer(f); w.writerow("trade,split,leg_time_utc,market,action,side,quantity,fill_price,fee_usd,signal_time_utc,z_signal,beta,exit_reason,trade_gross_usd,trade_fees_usd,trade_slippage_usd,trade_funding_usd,trade_net_usd,loss_if_second_leg_failed_usd".split(","))
        for x in T:
            for i, sym, sd, q, p, fee, act in sorted(x["legs"], key=lambda l: (l[0], l[6] != "open")): w.writerow([x["id"], x.get("split", ""), iso(i), sym, act, sd, q, round(p, 4), round(fee, 4), iso(x["signal"]), round(x["z"], 4), round(x["beta"], 4), x["why"]] + [round(x[k], 4) for k in ("gross", "fees", "slip", "funding", "net", "orphan")])

def study(D, c, out):
    ts, n = D["ts"], len(D["ts"]); S = splits(n); M = fit(D, c); os.makedirs(out, exist_ok=True)
    def ev(cfg, name, M_=None): lo, hi = S[name] if name in S else (0, S["validation"][1]); T, p, k = run(D, cfg, lo, hi, M_); return T, p, k, stats(T, p, cfg, ts, lo, hi)
    R = dict(quotes=D["quotes"], cost_bp=c.cost_bp, fee=c.fee, contracts=D["spec"], splits={k: [int(ts[a]), int(ts[b - 1])] for k, (a, b) in S.items()}, base={}, variants={}, broken={}, tuning={}); log = []; curve = np.zeros(n)
    for k in S:
        T, p, sk, st = ev(c, k, M); st["skipped"] = sk; R["base"][k] = st; curve += p
        for x in T: x["split"] = k; log.append(x)
    for i, x in enumerate(log): x["id"] = i + 1
    V = {"dollar-neutral pair": replace(c, hedge="dollar"), "hedge 15 minutes late": replace(c, delay=1), "2% of second legs fail": replace(c, fail_p=.02), "rolling z during the trade": replace(c, z_mode="rolling"), "3 bp per fill": replace(c, cost_bp=3.0), "no costs at all": replace(c, cost_bp=0.0, fee=0.0)}
    curves = {"beta": np.cumsum(curve)}
    for name, cfg in V.items():
        R["variants"][name] = {}; q = np.zeros(n)
        for k in S: T, p, _, st = ev(cfg, k, M); st["naked"] = sum(x["naked"] for x in T); st["naked_loss"] = sum(min(x["naked"], 0) for x in T); st["failed"] = [round(x["net"], 2) for x in T if x["why"] == "second leg failed"]; R["variants"][name][k] = st; q += p
        curves[name] = np.cumsum(q)
    for k in S:
        o = np.array([x["orphan"] for x in log if x["split"] == k])
        if len(o): R["broken"][k] = dict(n=len(o), mean=float(o.mean()), p5=float(np.percentile(o, 5)), p1=float(np.percentile(o, 1)), worst=float(o.min()), losing=float((o < 0).mean()))
    yr = {}
    for x in log: y = str(np.datetime64(int(ts[x["entry"]]), "s"))[:4]; a = yr.setdefault(y, [0, 0.0, 0.0]); a[0] += 1; a[1] += x["gross"]; a[2] += x["net"]
    R["years"] = yr
    # small grid: ranked on train, checked on validation; the holdout is opened once, for the winner
    g = []
    for w in (288, 672, 1344):
        Mw = fit(D, replace(c, window=w))
        for en in (1.5, 2.0, 2.5, 3.0):
            for ex in (0.0, 0.4, 0.8):
                for mb in (16, 32, 96):
                    cfg = replace(c, window=w, entry=en, exit=ex, max_bars=mb); a = ev(cfg, "train", Mw)[3]; v = ev(cfg, "validation", Mw)[3]; g.append(dict(window=w, entry=en, exit=ex, max_bars=mb, train=a, validation=v))
    ok = [x for x in g if x["train"]["trades"] >= 100]; ok.sort(key=lambda x: -(x["train"]["t"] or -99)); best = ok[0] if ok else None
    R["tuning"] = dict(tried=len(g), positive_train=sum(x["train"]["net"] > 0 for x in g), positive_both=sum(x["train"]["net"] > 0 and x["validation"]["net"] > 0 for x in g), best=best)
    if best: cfg = replace(c, **{k: best[k] for k in ("window", "entry", "exit", "max_bars")}); best["holdout"] = ev(cfg, "holdout")[3]
    write_log(os.path.join(out, "trades.csv"), log, ts); json.dump(R, open(os.path.join(out, "report.json"), "w"), indent=1); return R, log, M, curves

if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__); a.add_argument("data"); a.add_argument("--out", default="out"); a.add_argument("--no-quotes-assume-bp", type=float); a.add_argument("--extra-slippage-bp", type=float, default=0.0); a.add_argument("--fee", type=float, default=0.0005); a.add_argument("--dashboard", action="store_true"); o = a.parse_args()
    try: D = load(o.data, need_quotes=o.no_quotes_assume_bp is None)
    except Missing as e: print(e, file=sys.stderr); sys.exit(2)
    c = Cfg(fee=o.fee, cost_bp=o.extra_slippage_bp if D["quotes"] else o.no_quotes_assume_bp); R, log, M, cv = study(D, c, o.out)
    for k, s in R["base"].items(): print(f"{k:11s} trades {s['trades']:5d}  gross {s['gross']:10.0f}  fees {s['fees']:9.0f}  slippage {s['slip']:8.0f}  funding {s['funding']:7.0f}  net {s['net']:10.0f}  drawdown {s['dd']:9.0f}  t {s['t'] or float('nan'):.2f}")
    if o.dashboard: import dashboard; print(dashboard.build(D, c, R, log, M, cv, o.out))
