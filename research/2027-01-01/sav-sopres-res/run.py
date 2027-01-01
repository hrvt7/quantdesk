# Range with equal highs and lows, quick sweep, gap break and retest (RULES.md). python3 run.py -> eredmeny.txt
import numpy as np, pandas as pd, numba, json, glob, sys
@numba.njit
def atr14(h, l, c):
    n = len(c); tr = np.zeros(n); out = np.full(n, np.nan)
    for i in range(1, n): tr[i] = max(h[i], c[i-1]) - min(l[i], c[i-1])
    s = 0.0
    for i in range(1, n):
        s += tr[i]
        if i > 14: s -= tr[i-14]
        if i >= 14: out[i] = s / 14
    return out
@numba.njit
def run(o, h, l, c, atr, trend, ok, costA, costP):
    # buys only; the caller mirrors prices for sells. Returns rows: entry bar, cell (gap*4+stop*2+target), class (1 with, -1 against, 0 none), r, setup counter
    n = len(c); res = []; busy = np.full(8, -1); nset = 0; i = 60
    while i < n - 130:
        a = atr[i-1]
        if not (a > 0): i += 1; continue
        rlo = l[i-40:i].min(); rhi = h[i-40:i].max()
        if not (l[i] < rlo) or h[i] > rhi or rhi - rlo > 4 * a: i += 1; continue
        nl = 0; nh = 0
        for k in range(i-38, i-2):
            if l[k] < min(l[k-2], l[k-1]) and l[k] <= min(l[k+1], l[k+2]) and l[k] - rlo <= 0.25 * a: nl += 1
            if h[k] > max(h[k-2], h[k-1]) and h[k] >= max(h[k+1], h[k+2]) and rhi - h[k] <= 0.25 * a: nh += 1
        if nl < 2 or nh < 2: i += 1; continue
        j = -1
        for q in range(i, i + 4):
            if c[q] > rlo: j = q; break
        if j < 0: i += 1; continue
        lb = i; sw = l[i]
        for q in range(i, j + 1):
            if l[q] < sw: sw = l[q]; lb = q
        nset += 1; cls = trend[i]
        for g in range(2):
            top = 0.0; bot = 0.0; start = -1
            if g == 0:   # I: the last down gap before the sweep low, broken by a close above it
                k = lb
                while k >= i - 10:
                    if l[k-2] - h[k] >= 0.1 * a: break
                    k -= 1
                if k < i - 10: continue
                top = l[k-2]; bot = h[k]
                for m in range(j, j + 25):
                    if c[m] > top: start = m + 1; break
            else:        # F: the first up gap in the push after the sweep low
                for k in range(lb + 2, lb + 13):
                    if l[k] - h[k-2] >= 0.1 * a and k > j - 1: top = l[k]; bot = h[k-2]; start = k + 1; break
            if start < 0: continue
            for s in range(2):
                stop0 = (bot if s == 0 else sw) - 0.1 * a; e = top; R = max(e - stop0, 0.25 * a); stop = e - R
                x = -1
                for q in range(start, start + 24):
                    if l[q] <= e: x = q; break
                    if h[q] >= e + 2 * R: break
                if x < 0 or not ok[x]: continue
                for tg in range(2):
                    cell = g * 4 + s * 2 + tg
                    if busy[cell] >= x: continue
                    target = e + (2.0 if tg == 0 else 4.0) * R; r = np.nan; y = x
                    if l[x] <= stop and o[x] > e: r = -1.0     # fills and stops in the same bar
                    else:
                        for y in range(x + 1, min(n, x + 97)):
                            if l[y] <= stop: r = (min(o[y], stop) - e) / R; break
                            if h[y] >= target: r = (target - e) / R; break
                        if np.isnan(r): y = min(n - 1, x + 96); r = (c[y] - e) / R
                    busy[cell] = y
                    res.append((float(x), float(cell), float(cls), r - (costA + costP * abs(e)) / R, float(nset)))
        i = j + 1
    return res
def bars(t, o, h, l, c, sec):
    d = pd.DataFrame(dict(t=t, o=o, h=h, l=l, c=c)); d["g"] = d.t // sec * sec
    return d.groupby("g").agg(o=("o", "first"), h=("h", "max"), l=("l", "min"), c=("c", "last")).reset_index().rename(columns={"g": "t"})
def trend_1h(h1):
    s = h1.c.rolling(200).mean(); tr = np.where((h1.c > s) & (s > s.shift(24)), 1, np.where((h1.c < s) & (s < s.shift(24)), -1, 0)); return pd.Series(tr, index=h1.t + 3600)   # known once the hour has closed
def one(name, group, b, sec, h1, costA, costP, hours):
    tr = trend_1h(h1); idx = np.searchsorted(tr.index.values, b.t.values + sec, side="right") - 1; trend = np.where(idx >= 0, tr.values[np.clip(idx, 0, None)], 0).astype(np.int64)
    if hours: hr = pd.to_datetime(b.t, unit="s", utc=True).dt.tz_convert("Europe/Vienna").dt.hour.values; ok = (hr >= 8) & (hr < 22)
    else: ok = np.ones(len(b), np.bool_)
    o, h, l, c = [b[k].values.astype(float) for k in "ohlc"]; rows = []
    for side in (1, -1):
        O, H, L, C = (o, h, l, c) if side > 0 else (-o, -l, -h, -c)
        for x, cell, cls, r, ns in run(O, H, L, C, atr14(H, L, C), trend * side, ok, costA, costP): rows.append((name, group, sec, int(b.t.values[int(x)]), int(cell), int(cls), r, side))
    return rows
R = []
g = pd.read_csv("/tmp/goldutc.csv", header=None, names=list("tohlc")).drop_duplicates("t").sort_values("t"); gh = bars(g.t, g.o, g.h, g.l, g.c, 3600)
for sec in (900, 3600): R += one("GOLD", "arany", bars(g.t, g.o, g.h, g.l, g.c, sec), sec, gh, 0.0, 0.35 / 3600, True)
for s in ("BTC", "ETH"):
    d = pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f"/tmp/bn/{s}USDT-*.pkl"))]).drop_duplicates("t").sort_values("t"); dh = bars(d.t, d.o, d.h, d.l, d.c, 3600)
    for sec in (900, 3600): R += one(s, "kripto", bars(d.t, d.o, d.h, d.l, d.c, sec), sec, dh, 0.0, 0.001, False)
COST = {"i_US30": 3, "i_US100": 2, "i_US500": 0.6, "i_DAX": 2, "i_CL": 0.04, "i_BZ": 0.04, "i_NG": 0.008, "SILVER": 0.03, "i_XPT": 1.5, "i_XCU": 0.004}
for f in sorted(glob.glob("/tmp/bt/*.json")):
    k = f.split("/")[-1][:-5]
    if k in ("GOLD", "BTC", "ETH"): continue
    a = np.array(json.load(open(f)), float); b = pd.DataFrame(dict(t=a[:, 0].astype(np.int64), o=a[:, 1], h=a[:, 2], l=a[:, 3], c=a[:, 4])); b = b[b.h > b.l]
    R += one(k, "egyeb", b, 3600, b, COST.get(k, 0.015 if "JPY" in k else 0.00015), 0.0, True)
T = pd.DataFrame(R, columns=["m", "grp", "sec", "t", "cell", "cls", "r", "side"]); T.to_pickle("/tmp/ssr.pkl")
def stat(x):
    if len(x) == 0: return "n 0"
    x = x.sort_values("t"); half = len(x) // 2; d = x.groupby(x.t // 86400).r.sum(); t = d.mean() / (d.std() / np.sqrt(len(d))) if len(d) > 2 and d.std() > 0 else 0
    return f"n {len(x):5d}  atl {x.r.mean():+.3f}R  nyero {100 * (x.r > 0).mean():4.1f}%  1.fel {x.r[:half].mean():+.3f}  2.fel {x.r[half:].mean():+.3f}  t {t:+.1f}"
NM = lambda c: ("I" if c < 4 else "F") + (" S1" if (c // 2) % 2 == 0 else " S2") + (" T2" if c % 2 == 0 else " T4")
out = []
for grp in ("arany", "kripto", "egyeb"):
    for sec in (900, 3600):
        x = T[(T.grp == grp) & (T.sec == sec)]
        if not len(x): continue
        out.append(f"\n== {grp}, {'15 perc' if sec == 900 else '1 ora'}  (piacok: {x.m.nunique()})")
        for cell in range(8):
            y = x[x.cell == cell]; out.append(f"{NM(cell)}  W: {stat(y[y.cls == 1])}"); out.append(f"{'':8}  A: {stat(y[y.cls == -1])}")
open("eredmeny.txt", "w").write("\n".join(out) + "\n"); print("\n".join(out))
