import json, numpy as np, pandas as pd
def load(k):
    a = pd.DataFrame(json.load(open(f'/tmp/bt/{k}.json')), columns=list('tohlc')); a['g'] = a.t // 14400 * 14400
    return a.groupby('g').agg(o=('o', 'first'), h=('h', 'max'), l=('l', 'min'), c=('c', 'last')).reset_index().rename(columns={'g': 't'})
def run(k, cost, tp=2., pull='both', pat='both'):
    d = load(k); out = []; pip = 1e-4; hr = pd.to_datetime(d.t + 14400, unit='s', utc=True).dt.tz_convert('Europe/Vienna').dt.hour.values; t = d.t.values
    for sg in (1, -1):
        o, h, l, c = (d.o.values, d.h.values, d.l.values, d.c.values) if sg > 0 else (-d.o.values, -d.l.values, -d.h.values, -d.c.values); n = len(c)
        ema = pd.Series(c).ewm(span=50, adjust=False).mean().values; tr = np.r_[np.nan, np.maximum(h[1:], c[:-1]) - np.minimum(l[1:], c[:-1])]; atr = pd.Series(tr).rolling(14).mean().values; sw = np.nan; busy = -1
        for i in range(60, n - 1):
            p = i - 3
            if l[p] < l[p-3:p].min() and l[p] < l[p+1:i+1].min(): sw = l[p]
            if i <= busy or not c[i] > ema[i] or not atr[i] > 0 or not (8 <= hr[i] < 22): continue
            lo = min(l[i], l[i-1]); A = atr[i]; nearE = lo - ema[i] <= .5 * A and lo >= ema[i] - .5 * A; nearS = sw == sw and abs(lo - sw) <= .25 * A
            if not ((pull in ('both', 'ema') and nearE) or (pull in ('both', 'sw') and nearS)): continue
            body = abs(c[i] - o[i]); rng = h[i] - l[i]
            eng = c[i] > o[i] and c[i-1] < o[i-1] and c[i] >= o[i-1] and o[i] <= c[i-1]; pin = rng > 0 and min(o[i], c[i]) - l[i] >= 2 * body and c[i] >= l[i] + rng * 2 / 3
            if pat != 'none' and not ((pat in ('both', 'eng') and eng) or (pat in ('both', 'pin') and pin)): continue
            e = c[i]; st = l[i-2:i+1].min() - 7.5 * pip; R = e - st
            if R < 5 * pip: continue
            tg = e + tp * R; r = None; j = i
            for j in range(i + 1, min(i + 61, n)):
                if l[j] <= st: r = (min(o[j], st) - e) / R; break
                if h[j] >= tg: r = tp; break
            if r is None: r = (c[j] - e) / R
            busy = j; out.append((t[i], k, sg, r - cost * pip / R))
    return out
def st(x):
    x = pd.DataFrame(x, columns=['t', 'k', 's', 'r']).sort_values('t'); n = len(x)
    if n < 5: return f"n {n}"
    w = x.groupby(x.t // 604800).r.sum(); h = n // 2; return f"n {n:4d} átlag {x.r.mean():+.3f}R nyerő {100*(x.r>0).mean():2.0f}% felek {x.r[:h].mean():+.3f}/{x.r[h:].mean():+.3f} t {w.mean()/w.std()*len(w)**.5:+.1f}"
C = dict(EURUSD=1.0, GBPUSD=1.4); out = []
both = lambda **kw: sum((run(k, c, **kw) for k, c in C.items()), [])
out.append("FŐ (két pár, 2R): " + st(both()))
for k, c in C.items(): out.append(f"  {k}: " + st(run(k, c)))
out.append("cél 3R: " + st(both(tp=3.)))
for nm, kw in (("csak EMA-visszahúzás", dict(pull='ema')), ("csak mélypont", dict(pull='sw')), ("csak elnyelő", dict(pat='eng')), ("csak tűgyertya", dict(pat='pin')), ("KONTROLL gyertyaminta nélkül", dict(pat='none'))): out.append(f"{nm}: " + st(both(**kw)))
m = pd.DataFrame(both(), columns=['t', 'k', 's', 'r']); out.append("vétel: " + st(m[m.s > 0].values.tolist()) + " | eladás: " + st(m[m.s < 0].values.tolist()))
open('research/2027-01-01/trend-pullback-4h/eredmeny.txt', 'w').write("\n".join(out) + "\n"); print("\n".join(out))
