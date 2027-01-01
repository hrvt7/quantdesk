import json, numpy as np, pandas as pd
def run(k):
    a = np.array(json.load(open(f'/tmp/bt/{k}.json')), float); t = a[:, 0].astype(int); hr = pd.to_datetime(t, unit='s', utc=True).tz_convert('Europe/Vienna').hour.values; R = []
    for sg in (1, -1):
        o, h, l, c = (a[:, 1], a[:, 2], a[:, 3], a[:, 4]) if sg > 0 else (-a[:, 1], -a[:, 3], -a[:, 2], -a[:, 4]); n = len(c)
        tr = np.maximum(h[1:], c[:-1]) - np.minimum(l[1:], c[:-1]); atr = np.r_[np.nan, pd.Series(tr).rolling(14).mean().values]; lv = -1
        for i in range(20, n - 25):
            p = i - 3   # a 3-3 high is known at the close of i; it becomes the level if untouched since
            if h[p] > h[p-3:p].max() and h[p] > h[p+1:i+1].max(): lv = p
            if lv < 0 or i + 1 - lv > 120: continue
            j = i + 1
            if h[j] > h[lv]:
                L = h[lv]; lv = -1
                if not (8 <= hr[j] < 22) or not atr[j-1] > 0 or t[j+24] - t[j] > 6 * 86400: continue
                A = atr[j-1]; row = dict(t=t[j], close=c[j] > L, **{f'm{H}': (c[j+H] - c[j]) / A for H in (6, 12, 24)}); f = 0
                for q in range(j + 1, j + 25):
                    up, dn = h[q] >= c[j] + A, l[q] <= c[j] - A
                    if up and dn: break
                    if up: f = 1; break
                    if dn: f = -1; break
                row['first'] = f; R.append(row)
    d = pd.DataFrame(R).sort_values('t'); out = [f"{k}: {pd.to_datetime(d.t.min(), unit='s').date()} → {pd.to_datetime(d.t.max(), unit='s').date()}"]
    for nm, x in (('ZÁRÁS a szinten túl', d[d.close]), ('csak KANÓC', d[~d.close])):
        w = x[x['first'] != 0]; out.append(f"  {nm:20} n {len(x):5d} | mozgás a törés irányában (ATR): 6 gy. {x.m6.mean():+.3f}  12 gy. {x.m12.mean():+.3f}  24 gy. {x.m24.mean():+.3f} | előbb 1 ATR a törés irányába: {100*(w['first']>0).mean():.1f}% ({len(w)})")
    a_, b_ = d[d.close].m12, d[~d.close].m12; out.append(f"  különbség 12 gyertyán {a_.mean()-b_.mean():+.3f} ATR, t {(a_.mean()-b_.mean())/np.sqrt(a_.var()/len(a_)+b_.var()/len(b_)):+.1f}")
    return out
out = sum((run(k) for k in ('GOLD', 'BTC', 'EURUSD')), []); open('eredmeny.txt', 'w').write("\n".join(out) + "\n"); print("\n".join(out))
