import numpy as np, pandas as pd, numba
def load(p):
    d = pd.read_csv(p, header=None).iloc[:, :5]; d.columns = list('tohlc'); d = d.drop_duplicates('t').sort_values('t').reset_index(drop=True)
    ts = pd.to_datetime(d.t, unit='s', utc=True); ny = ts.dt.tz_convert('America/New_York') + pd.Timedelta(hours=7); vi = ts.dt.tz_convert('Europe/Vienna')
    d['day'] = ((ny.dt.tz_localize(None) - pd.Timestamp('1970-01-01')) // pd.Timedelta('1D')).values.astype('int64'); d['min'] = (vi.dt.hour * 60 + vi.dt.minute).values; return d
@numba.njit
def sim(t, o, h, l, c, day, mn, side, m0, m1, win, spr, kk, mode):
    # prices mirrored for sells (side -1): then the spread is paid at the exit instead of the entry
    n = len(t); out = []; i = 0; pdl = np.nan
    while i < n:
        j = i
        while j < n and day[j] == day[i]: j += 1
        lo = l[i:j].min(); cnt = j - i
        if pdl == pdl and cnt > 300:
            b = -1
            for q in range(i, j):
                if l[q] < pdl: b = q; break
            if b >= 0 and m0 <= mn[b] < m1:
                # walk on from the breach: lowest point so far, last 2-2 high before it, shift
                L = b; sh = -1; e = np.nan; at = -1; stop_ref = np.nan
                for q in range(b, min(j, b + win + 1)):
                    if l[q] < l[L]: L = q
                    if q == L: continue
                    k = L - 1; ref = np.nan   # last 2-2 swing high before the low
                    while k >= max(i + 2, L - 240):
                        if k + 2 <= L and h[k] > h[k-1] and h[k] > h[k-2] and h[k] > h[k+1] and h[k] > h[k+2]: ref = h[k]; break
                        k -= 1
                    if ref == ref and c[q] > ref and c[q] > pdl - 1e9: sh = q; break
                if sh >= 0:
                    low = l[L]; stop = low - 1e-4 * abs(c[sh])
                    if mode == 0:   # the last rising gap of the leg, closed up to 2 candles after the shift
                        g = np.nan; ga = -1
                        for k in range(L + 2, min(j, sh + 3)):
                            if l[k] > h[k-2]: g = l[k]; ga = k
                        if ga >= 0:
                            R = g - stop; lim = g - spr if side > 0 else g
                            if R >= 5e-4 * abs(c[sh]):
                                for q in range(max(sh, ga) + 1, min(j, sh + 31)):
                                    if l[q] <= lim: e = g; at = q; break
                                    if h[q] >= g + kk * R: break
                    elif mode == 1: e = c[sh] + (spr if side > 0 else 0.); at = sh
                    else:
                        for q in range(b, min(j, b + win + 1)):
                            if c[q] > pdl: e = c[q] + (spr if side > 0 else 0.); at = q; low = l[b:q+1].min(); stop = low - 1e-4 * abs(c[q]); break
                    if at >= 0:
                        R = e - stop
                        if R >= 5e-4 * abs(c[at]):
                            sx = 0. if side > 0 else spr; st = stop + sx; tg = e + kk * R + sx; r = np.nan; first = at if mode == 0 else at + 1
                            if mode == 0 and l[at] <= st: r = -1. - .05 / R
                            else:
                                y = max(first, at + 1) if mode != 0 else at + 1
                                while y < n and t[y] <= t[at] + 240 * 60:
                                    if l[y] <= st: r = (min(o[y], st) - sx - e - .05) / R; break
                                    if h[y] >= tg: r = kk; break
                                    y += 1
                                if r != r: y = min(y, n - 1); r = (o[y] - sx - e) / R
                            out.append((t[at], side, r - .07 / R, R))
        if cnt > 300: pdl = lo
        i = j
    return out
def go(D, m0=480, m1=780, win=60, spr=.30, kk=2., mode=0):
    R = []
    for s in (1, -1):
        o, h, l, c = (D.o.values, D.h.values, D.l.values, D.c.values) if s > 0 else (-D.o.values, -D.l.values, -D.h.values, -D.c.values)
        R += sim(D.t.values, o.astype(float), h.astype(float), l.astype(float), c.astype(float), D.day.values, D['min'].values, s, m0, m1, win, spr, kk, mode)
    return pd.DataFrame(R, columns=['t', 's', 'r', 'R']).sort_values('t')
def st(x):
    if len(x) < 20: return f"n {len(x)}"
    d = x.groupby(x.t // 86400).r.sum(); h = len(x) // 2; y = x[x.t >= 1546300800]
    return f"n {len(x):5d} átlag {x.r.mean():+.3f}R nyerő {100*(x.r>0).mean():4.1f}% felek {x.r[:h].mean():+.3f}/{x.r[h:].mean():+.3f} t {d.mean()/d.std()*len(d)**.5:+.1f} | 2019-től {y.r.mean():+.3f} ({len(y)}) | medián kockázat {x.R.median():.2f} $"
A = load('/tmp/goldutc.csv'); out = []
for spr in (.12, .30, .50): out.append(f"London 2R spread {spr:.2f}{' FŐ' if spr==.30 else '   '}: {st(go(A, spr=spr))}")
m = go(A); out.append("  vétel: " + st(m[m.s > 0]) + "\n  eladás: " + st(m[m.s < 0])); m['y'] = pd.to_datetime(m.t, unit='s').dt.year; out.append("  évek: " + "  ".join(f"{y}:{v:+.2f}" for y, v in m.groupby('y').r.mean().items()))
out.append("KONTROLL A (forduló zárója, rés nélkül): " + st(go(A, mode=1))); out.append("KONTROLL B (első zárás a PDL fölött):    " + st(go(A, mode=2)))
out.append("cél 3R: " + st(go(A, kk=3.)))
for nm, a, b in (("New York 14:30–18", 870, 1080), ("egész nap 8–22", 480, 1320)): out.append(f"{nm}: " + st(go(A, m0=a, m1=b)))
for w in (30, 120): out.append(f"forduló-ablak {w} perc: " + st(go(A, win=w)))
B = load('/tmp/m1.csv'); out.append("másik forrás 2023-06-tól, 0,30: " + st(go(B)))
open('eredmeny.txt', 'w').write("\n".join(out) + "\n"); print("\n".join(out))
