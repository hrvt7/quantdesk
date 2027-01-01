# RULES.md. Buys are coded, sells by mirrored prices. python3 run.py -> eredmeny.txt
import numpy as np, pandas as pd, numba, glob
@numba.njit
def atr14(h, l, c):
    n = len(c); tr = np.zeros(n); out = np.full(n, np.nan); s = 0.
    for i in range(1, n):
        tr[i] = max(h[i], c[i-1]) - min(l[i], c[i-1]); s += tr[i]
        if i > 14: s -= tr[i-14]
        if i >= 14: out[i] = s / 14
    return out
@numba.njit
def breaks(t, o, h, l, c):
    # hourly breaks: known time, dir (1 up, -1 down), W flag, zone lo, zone hi, leg low   (zone only for up breaks)
    n = len(c); out = []; sh = -1; sl = -1; last = 0
    for i in range(6, n):
        k = i - 4                      # confirmed by bar i-1
        if h[k] > max(h[k-3:k].max(), h[k+1:k+4].max()) if k >= 3 else False: sh = k
        if l[k] < min(l[k-3:k].min(), l[k+1:k+4].min()) if k >= 3 else False: sl = k
        if sh >= 0 and c[i] > h[sh]:
            p = sh + int(np.argmin(l[sh:i+1])); z = -1
            for q in range(p, max(-1, p - 11), -1):
                if c[q] < o[q]: z = q; break
            if z >= 0: out.append((float(t[i] + 3600), 1., (1. if last == 1 else 0.), l[z], h[z], l[p]))
            else: out.append((float(t[i] + 3600), 1., (1. if last == 1 else 0.), 0., np.nan, 0.))
            last = 1; sh = -1
        elif sl >= 0 and c[i] < l[sl]:
            out.append((float(t[i] + 3600), -1., 0., 0., np.nan, 0.)); last = -1; sl = -1
    return out
@numba.njit
def sim(o, h, l, c, x, e, R, k):
    # from bar x (entry inside or at its open) -> r, exit bar
    n = len(c); stop = e - R; tg = e + k * R
    if l[x] <= stop: return -1., x
    for y in range(x + 1, min(n, x + 289)):
        if l[y] <= stop: return (min(o[y], stop) - e) / R, y
        if h[y] >= tg: return k, y
    y = min(n - 1, x + 288); return (c[y] - e) / R, y
@numba.njit
def run(t, o, h, l, c, atr, ok, B):
    n = len(c); res = []; nb = len(B); b = 0; busy = np.full((3, 4), -1); pvt = np.zeros(n, np.int64); np_ = 0
    d = 0; w = 0; zl = 0.; zh = -1.; leg = 0.; zt = 0.; live = False; vis = -1; lo = 0.; lb = 0; kd = -1
    for i in range(30, n - 300):
        k = i - 3
        if h[k] > h[k-3:k].max() and h[k] > h[k+1:i+1].max(): pvt[np_] = k; np_ += 1
        while b < nb and B[b, 0] <= t[i]:
            d = int(B[b, 1]); w = int(B[b, 2]); live = d == 1 and not np.isnan(B[b, 4]); zl = B[b, 3]; zh = B[b, 4]; leg = B[b, 5]; zt = B[b, 0]; vis = -1; b += 1
        a = atr[i]
        if not a > 0: continue
        for src in range(2):                     # 0 = with the zone, 1 = K control, no zone
            if src == 0:
                if not live: continue
                if vis < 0:
                    if t[i] - zt > 432000: live = False; continue
                    if l[i] <= zh: vis = i; lo = l[i]; lb = i
                    else: continue
                if l[i] < lo: lo = l[i]; lb = i
                if c[i] < leg or i - vis > 96: live = False; continue
                L = lo; P = lb
            else:
                if d != 1 or w != 1: continue
                P = i - 24 + int(np.argmin(l[i-24:i+1])); L = l[P]
                if P == kd: continue
            q = np_ - 1
            while q >= 0 and pvt[q] >= P: q -= 1
            if q < 0 or P == i or not c[i] > h[pvt[q]] or i - pvt[q] > 300: continue
            if src == 0: live = False
            else: kd = P
            cls = (1 if w else 0) if src == 0 else 2
            for en in range(2):
                if en == 0: x = i + 1; e = o[x]; R = max(e - L + .1 * a, .5 * a)
                else:
                    e = (L + c[i]) / 2; R = max(e - L + .1 * a, .5 * a); x = -1
                    for y in range(i + 1, i + 25):
                        if l[y] <= e: x = y; e = min(e, o[y]); break
                        if h[y] >= c[i] + R: break
                    if x < 0: continue
                if not ok[x] or not R > 0: continue
                for g in range(2):
                    cell = en * 2 + g; kk = 3. if g else 2.
                    if busy[cls, cell] >= x: continue
                    r, y = sim(o, h, l, c, x, e, R, kk); busy[cls, cell] = y; v = np.nan
                    if cls == 1 and x + 2016 < n - 300:
                        j = np.searchsorted(t, t[x] + 604800)
                        if j < n - 300: v, _ = sim(o, h, l, c, j, o[j], R * abs(o[j] / e), kk)
                    res.append((float(x), float(cls), float(cell), r, abs(e) / R, v))
    return res
def bars(d, s):
    x = d.copy(); x["g"] = x.t // s * s; return x.groupby("g").agg(o=("o","first"), h=("h","max"), l=("l","min"), c=("c","last")).reset_index().rename(columns={"g":"t"})
def market(name, m5, cost):
    h1 = bars(m5, 3600); rows = []; hr = pd.to_datetime(m5.t, unit="s", utc=True).dt.tz_convert("Europe/Vienna").dt.hour.values; ok = (hr >= 8) & (hr < 22)
    for s in (1, -1):
        f = lambda d: [d[k].values.astype(float) * s for k in ("ohlc" if s > 0 else "olhc")]
        H = f(h1); M = f(m5); B = np.array(breaks(h1.t.values.astype(np.int64), *H)); t = m5.t.values.astype(np.int64)
        for x, cl, ce, r, inv, v in run(t, *M, atr14(*M[1:]), ok, B): rows.append((name, t[int(x)], s, int(cl), int(ce), r, r - cost * inv, v - cost * inv))
    return pd.DataFrame(rows, columns="m t s cls cell raw r v".split())
g = pd.read_csv("/tmp/goldutc.csv", header=None, names=list("tohlc")).drop_duplicates("t").sort_values("t"); T = [market("arany", bars(g, 300), .35 / 3600)]
for s in ("BTC", "ETH"): T.append(market(s, pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f"/tmp/bn/{s}USDT-*.pkl"))]).drop_duplicates("t").sort_values("t")[list("tohlc")].reset_index(drop=True), .001))
T = pd.concat(T); T.to_pickle("/tmp/tz.pkl"); out = []
def st(x):
    if len(x) < 5: return f"n {len(x)}"
    x = x.sort_values("t"); d = x.groupby(x.t // 86400).r.sum(); h = len(x) // 2
    return f"n {len(x):5d} dijjal {x.r.mean():+.3f} dij nelkul {x.raw.mean():+.3f} nyero {100*(x.r>0).mean():4.1f}% felek {x.r[:h].mean():+.3f}/{x.r[h:].mean():+.3f} t {d.mean()/d.std()*len(d)**.5:+.1f}"
for m in ("arany", "BTC", "ETH"):
    out.append(f"== {m}")
    for c in range(4):
        y = T[(T.m == m) & (T.cell == c)]; w = y[y.cls == 1]
        out += [f"E{c//2+1} T{c%2+2} W {st(w)} | V {w.v.mean():+.3f}", f"      G {st(y[y.cls==0])}", f"      K {st(y[y.cls==2])}"]
w = T[(T.cls == 1) & (T.cell == 3)]; out.append("== fo proba iranyonkent: vetel " + st(w[w.s == 1]) + " | eladas " + st(w[w.s == -1]))
open("eredmeny.txt", "w").write("\n".join(out) + "\n"); print("\n".join(out))
