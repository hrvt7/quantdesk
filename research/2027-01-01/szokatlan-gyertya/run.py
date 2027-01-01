import numpy as np, pandas as pd, pickle, glob
def agg(d, s):
    d = d.assign(g=d.t // s * s); a = dict(o=('o', 'first'), h=('h', 'max'), l=('l', 'min'), c=('c', 'last'))
    if 'v' in d: a['v'] = ('v', 'sum')
    return d.groupby('g').agg(**a).reset_index().rename(columns={'g': 't'})
def gold():
    d = pd.read_csv('/tmp/goldutc.csv', header=None).iloc[:, :5]; d.columns = list('tohlc'); return d.drop_duplicates('t').sort_values('t')
def coin(k): return pd.concat([pickle.load(open(f, 'rb')) for f in sorted(glob.glob(f'/tmp/bn/{k}USDT-*.pkl'))]).drop_duplicates('t').sort_values('t')[list('tohlcv')]
def test(name, d, sec, day):
    x = agg(d, sec); t, o, h, l, c = (x[k].values for k in 'tohlc'); n = len(x); out = []
    tr = np.r_[h[0] - l[0], np.maximum(h[1:], c[:-1]) - np.minimum(l[1:], c[:-1])]; M = pd.Series(tr).rolling(96).median().shift(1).values
    vr = (x.v / x.v.rolling(96).median().shift(1)).values if 'v' in x else np.full(n, np.nan)
    hr = pd.to_datetime(t + sec, unit='s', utc=True).tz_convert('Europe/Vienna').hour; ok = (M > 0) & (np.ones(n, bool) if not day else (hr >= 8) & (hr < 22)) & (np.r_[np.diff(t), sec] == sec)
    sg = np.sign(c - o); rng = np.maximum(h - l, 1e-12); pos = np.where(sg > 0, (c - l) / rng, (h - c) / rng)   # 1 = closed at the far end of its own direction
    nx = pd.Series(tr[::-1]).rolling(12).mean().values[::-1]; nx = np.r_[nx[1:], np.nan] / M
    def rows(mask, gap):
        R = []; last = -99
        for i in np.where(mask & ok & (sg != 0))[0]:
            if i - last <= gap or i + 25 >= n or t[i + 24] - t[i] > 24 * sec * 6: continue
            last = i; m = M[i]; f = 0
            for q in range(i + 1, i + 25):
                up, dn = sg[i] * (h[q] if sg[i] > 0 else l[q]) >= sg[i] * c[i] + m, (l[q] <= c[i] - m) if sg[i] > 0 else (h[q] >= c[i] + m)
                if up and dn: break
                if up: f = 1; break
                if dn: f = -1; break
            R.append((t[i], *(sg[i] * (c[i + H] - c[i]) / m for H in (4, 12, 24)), f, nx[i], pos[i]))
        return pd.DataFrame(R, columns=['t', 'm4', 'm12', 'm24', 'f', 'nx', 'pos'])
    def line(nm, r):
        if len(r) < 30: return f"  {nm:34} n {len(r)}"
        d_ = r.groupby(r.t // 86400).m12.sum(); tt = d_.mean() / d_.std() * len(d_) ** .5; hh = len(r) // 2; w = r[r.f != 0]
        return f"  {nm:34} n {len(r):6d} | irányba 4: {r.m4.mean():+.2f} 12: {r.m12.mean():+.2f} 24: {r.m24.mean():+.2f} M (t {tt:+.1f}, felek {r.m12[:hh].mean():+.2f}/{r.m12[hh:].mean():+.2f}) | előbb az irányba {100*(w.f>0).mean():.1f}% | utána a mozgás {r.nx.mean():.2f}× (felek {r.nx[:hh].mean():.2f}/{r.nx[hh:].mean():.2f})"
    out.append(f"{name} {sec//60} perces"); out.append(line("ALAP minden gyertya", rows(np.ones(n, bool), 0)))
    big = tr >= 3 * M; B = rows(big, 4); out.append(line("NAGY GYERTYA (TR >= 3×)", B)); out.append(line("  erős zárás", B[B.pos >= .75])); out.append(line("  visszautasított", B[B.pos < .5]))
    if 'v' in x:
        V = rows(vr >= 3, 4); out.append(line("FORGALOMUGRÁS (>= 3×)", V)); BV = rows(big & (vr >= 3), 4); out.append(line("MINDKETTŐ", BV)); out.append(line("  erős zárás", BV[BV.pos >= .75])); out.append(line("  visszautasított", BV[BV.pos < .5]))
    return out
out = []; G = gold()
for s in (900, 3600): out += test('ARANY', G, s, True)
del G
for k, nm in (('BTC', 'BITCOIN'), ('ETH', 'ETHEREUM')):
    C = coin(k)
    for s in (900, 3600): out += test(nm, C, s, False)
open('research/2027-01-01/szokatlan-gyertya/eredmeny.txt', 'w').write("\n".join(out) + "\n"); print("\n".join(out))
