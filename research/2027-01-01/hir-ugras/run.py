import pickle, numpy as np, pandas as pd
PX = pickle.load(open('/tmp/sp/px.pkl', 'rb')); spy = PX.pop('SPY'); sa = spy.a
iv = pd.read_csv('/tmp/sp/repo/S&P 500 Ticker Intervals.csv', parse_dates=['start_date', 'end_date']); iv['end_date'] = iv.end_date.fillna(pd.Timestamp('2100-01-01'))
days = sa.index[sa.index >= '2006-01-01']; tot = cov = 0; EV = []
for s, g in iv.groupby('ticker'):
    m = pd.Series(False, index=days)
    for _, r in g.iterrows(): m[(days >= r.start_date) & (days < r.end_date)] = True
    tot += m.sum()
    if s not in PX: continue
    d = PX[s]; f = d.a / d.c; d = d.assign(o=d.o * f, h=d.h * f, l=d.l * f, c=d.a); mem = m.reindex(d.index).fillna(False).values; cov += mem.sum()
    ch = d.c.pct_change().values; vr = (d.v / d.v.rolling(50).mean().shift(1)).values; o, h, l, c = (d[k].values for k in 'ohlc'); n = len(d); idx = d.index
    for sign in (1, -1):
        for i in np.where(mem & (sign * ch >= .10) & (vr >= 3))[0]:
            if i + 1 >= n or not (c[i] > 1): continue
            e = o[i + 1]; st = l[i]; row = dict(s=s, t=idx[i], sign=sign, ch=ch[i], i=i, e=e)
            for H in (5, 20, 60):
                j = min(i + H, n - 1); row[f'x{H}'] = c[j] / e - 1 - .002; k = np.searchsorted(sa.index, idx[i + 1]); k2 = min(k + H - 1, len(sa) - 1)
                row[f's{H}'] = sa.values[k2] / spy.o.values[k] * (spy.c.values[k] / sa.values[k]) - 1 if k < len(sa) else np.nan   # SPY from that open to the close H days on
                R = e - st; r = np.nan; end = j
                if sign > 0 and R > .002 * e:
                    r = None
                    for q in range(i + 1, j + 1):
                        if l[q] <= st: r = (min(o[q], st) - e) / R; end = q; break
                    if r is None: r = (c[j] - e) / R
                    r -= .002 * e / R
                row[f'r{H}'] = r; row[f'j{H}'] = end
            EV.append(row)
E = pd.DataFrame(EV).sort_values('t'); E.to_pickle('/tmp/sp/ev.pkl'); out = [f"lefedettség: a tagnapok {100*cov/tot:.0f}%-ára van ár ({len(PX)} részvény)"]
def one(x, H):   # one trade per share at a time
    keep = []; busy = {}
    for a in x.itertuples():
        if busy.get(a.s, -1) >= a.i: continue
        keep.append(a.Index); busy[a.s] = getattr(a, f'j{H}')
    return x.loc[keep]
def tt(v, t): d = v.groupby(t.dt.to_period('W')).sum(); return d.mean() / d.std() * len(d) ** .5
for th in (.10, .15, .25):
    for H in (5, 20, 60):
        x = one(E[(E.sign > 0) & (E.ch >= th) & E[f'r{H}'].notna()], H); r = x[f'r{H}']; h = len(x) // 2; ex = x[f'x{H}'] - x[f's{H}']
        out.append(f"ugrás>={th:.0%} {H:2d} nap{' FŐ' if th==.15 and H==20 else '   '} n {len(x):4d} | R átlag {r.mean():+.3f} nyerő {100*(r>0).mean():2.0f}% felek {r[:h].mean():+.3f}/{r[h:].mean():+.3f} t {tt(r,x.t):+.1f} | stop nélkül {100*x[f'x{H}'].mean():+.1f}% SPY {100*x[f's{H}'].mean():+.1f}% többlet {100*ex.mean():+.1f}% (t {tt(ex,x.t):+.1f}) medián {100*ex.median():+.1f}%")
m = one(E[(E.sign > 0) & (E.ch >= .15) & E.r20.notna()], 20); m = m.assign(y=m.t.dt.year); out.append("évek (n, R): " + "  ".join(f"{y}:{len(g)},{g.r20.mean():+.2f}" for y, g in m.groupby('y')))
out.append("legnagyobb 5 nyerő: " + ", ".join(f"{a.s} {a.t.date()} {a.r20:+.1f}R" for a in m.nlargest(5, 'r20').itertuples()))
w = m.r20.sort_values(); out.append(f"a legjobb 5% nélkül az átlag {w.iloc[:int(len(w)*.95)].mean():+.3f}R")
for th in (.10, .15, .25):
    x = E[(E.sign < 0) & (-E.ch >= th)]; ex = x.x20 - x.s20; out.append(f"TÜKÖR esés>={th:.0%} után vétel, 20 nap, stop nélkül: n {len(x)} átlag {100*x.x20.mean():+.1f}% többlet {100*ex.mean():+.1f}% (t {tt(ex,x.t):+.1f}) medián {100*ex.median():+.1f}% nyerő {100*(x.x20>0).mean():.0f}%")
q = E[(E.s == 'MRNA') & (E.sign > 0)]; out.append("MRNA jelek: " + ", ".join(f"{a.t.date()} {a.ch:+.0%} -> 20 nap {a.x20:+.0%}" for a in q.itertuples()))
open('eredmeny.txt', 'w').write("\n".join(out) + "\n"); print("\n".join(out))
