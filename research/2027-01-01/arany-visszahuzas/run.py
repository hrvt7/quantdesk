import numpy as np, pandas as pd, numba, sys
sys.path.insert(0, ".")
@numba.njit
def atr14(h, l, c):
    n = len(c); tr = np.zeros(n); out = np.full(n, np.nan); s = 0.
    for i in range(1, n):
        tr[i] = max(h[i], c[i-1]) - min(l[i], c[i-1]); s += tr[i]
        if i > 14: s -= tr[i-14]
        if i >= 14: out[i] = s / 14
    return out
@numba.njit
def trend(t, h, l, c):
    n = len(c); T = []; D = []; sh = -1; sl = -1; last = 0
    for i in range(7, n):
        k = i - 4
        if h[k] > max(h[k-3:k].max(), h[k+1:k+4].max()): sh = k
        if l[k] < min(l[k-3:k].min(), l[k+1:k+4].min()): sl = k
        if sh >= 0 and c[i] > h[sh]: T.append(t[i] + 3600); D.append(1 if last == 1 else 0); last = 1; sh = -1
        elif sl >= 0 and c[i] < l[sl]: T.append(t[i] + 3600); D.append(0); last = -1; sl = -1
    return np.array(T), np.array(D)
@numba.njit
def signals(t, h, l, c, atr, T, D, win, piv, ctrl):
    n = len(c); S = []; pv = np.zeros(n, np.int64); q = 0; b = 0; w = 0; kd = -1
    for i in range(60, n):
        k = i - piv
        if h[k] > h[k-piv:k].max() and h[k] > h[k+1:i+1].max(): pv[q] = k; q += 1
        while b < len(T) and T[b] <= t[i]: w = D[b]; b += 1
        if not w or not atr[i] > 0: continue
        P = i - win + int(np.argmin(l[i-win:i+1]))
        if P == kd or P == i: continue
        if ctrl:
            if i - P != 6: continue
        else:
            z = q - 1
            while z >= 0 and pv[z] >= P: z -= 1
            if z < 0 or i - pv[z] > 300 or not c[i] > h[pv[z]]: continue
        kd = P; L = l[P]; e = (L + c[i]) / 2; S.append((float(t[i] + 300), e, max(e - L + .1 * atr[i], .5 * atr[i]), c[i]))
    return S
@numba.njit
def trades(t, o, h, l, c, hr, S, side, spr, kk):
    # prices are mirrored for sells, so the buy side of the spread: buys pay at entry, sells at exit (stop and target shift by spr)
    n = len(t); out = []; busy = -1
    for a in range(len(S)):
        ts, e, R, c0 = S[a]; x = np.searchsorted(t, ts); j = x; f = -1
        if x >= n - 2 or x <= busy: continue
        lim = e - spr if side > 0 else e
        while j < n and t[j] < ts + 7200:
            if l[j] <= lim: f = j; break
            if h[j] >= c0 + R: break
            j += 1
        if f < 0 or hr[f] < 8 or hr[f] >= 22: continue
        sx = 0. if side > 0 else spr; stop = e - R + sx; tg = e + kk * R + sx; r = np.nan; y = f
        if l[f] <= stop: r = -1. - .05 / R
        else:
            y = f + 1
            while y < n and t[y] <= t[f] + 86400:
                if l[y] <= stop: r = (min(o[y], stop) - sx - e - .05) / R; break
                if h[y] >= tg: r = kk; break
                y += 1
            if np.isnan(r): y = min(y, n - 1); r = (o[y] - sx - e) / R
        busy = y; hole = False
        for q in range(f + 1, y + 1):
            if t[q] - t[q-1] > 345600: hole = True
        if not hole: out.append((t[f], side, r - .07 / R, R))
    return out
def bars(d, s):
    x = d.copy(); x["g"] = x.t // s * s; return x.groupby("g").agg(o=("o","first"), h=("h","max"), l=("l","min"), c=("c","last")).reset_index().rename(columns={"g":"t"})
def load(p):
    d = pd.read_csv(p, header=None).iloc[:, :5]; d.columns = list("tohlc"); d = d.drop_duplicates("t").sort_values("t").reset_index(drop=True); return d, bars(d, 300), bars(d, 3600), pd.to_datetime(d.t, unit="s", utc=True).dt.tz_convert("Europe/Vienna").dt.hour.values
def go(A, spr, kk, win=24, piv=3, ctrl=False):
    m1, m5, h1, hr = A; R = []
    for s in (1, -1):
        f = lambda d: [d[k].values.astype(float) * s for k in ("ohlc" if s > 0 else "olhc")]
        a, b, m = f(h1), f(m5), f(m1); T, D = trend(h1.t.values, *a[1:]); S = signals(m5.t.values, *b[1:], atr14(*b[1:]), T, D, win, piv, ctrl); R += trades(m1.t.values, *m, hr, S, s, spr, kk)
    return pd.DataFrame(R, columns=["t", "s", "r", "R"]).sort_values("t")
def st(x):
    d = x.groupby(x.t // 86400).r.sum(); h = len(x) // 2; y = x[x.t >= 1546300800]
    return f"n {len(x):5d} atl {x.r.mean():+.3f} nyero {100*(x.r>0).mean():4.1f}% felek {x.r[:h].mean():+.3f}/{x.r[h:].mean():+.3f} t {d.mean()/d.std()*len(d)**.5:+.1f} | 2019-tol {y.r.mean():+.3f} ({len(y)}) | median R {x.R.median():.2f}$"
out = []; A = load("/tmp/goldutc.csv")
for spr in (.12, .30, .50):
    for kk in (3., 2.): out.append(f"spread {spr:.2f} cel {kk:.0f}R  {st(go(A, spr, kk))}"); out.append(f"      kontroll L   {st(go(A, spr, kk, ctrl=True))}")
m = go(A, .30, 3.); m["y"] = pd.to_datetime(m.t, unit="s").dt.year; out.append("evek: " + "  ".join(f"{y}:{v:+.2f}" for y, v in m.groupby("y").r.mean().items())); out.append(f"vetel {st(m[m.s==1])}\neladas {st(m[m.s==-1])}")
for w in (16, 24, 36):
    for p in (2, 3, 4): out.append(f"szomszed ablak {w} fordulo {p}  {st(go(A, .30, 3., w, p))}")
B = load("/tmp/m1.csv")
for spr in (.12, .30, .50): out.append(f"masik forras 2023-06-tol, spread {spr:.2f}  {st(go(B, spr, 3.))}")
open("eredmeny.txt", "w").write("\n".join(out) + "\n"); print("\n".join(out))
