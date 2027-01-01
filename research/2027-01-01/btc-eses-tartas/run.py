import glob,numpy as np,pandas as pd
def load(s):
    x=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f'/tmp/bn/{s}-*.pkl'))]).drop_duplicates('t').sort_values('t').reset_index(drop=True); return x[x.t<1798761600]
def st(r):
    r=np.array(r,float); return f"n {len(r):4d} átlag {r.mean():+.3f}R nyerő {100*(r>0).mean():3.0f}% t {r.mean()/(r.std(ddof=1)/len(r)**.5):+.1f}"
MID=pd.Timestamp('2023-07-01').timestamp()
def sim(o,h,l,c,i,cost,S):   # i: event bar, entry at open of i+1; prices already mirrored so that we always sell
    e=o[i+1]; stop0=h[i-11:i+1].max(); R=max(stop0-e,0.002*abs(e)); stop=e+R; ct=cost*abs(e)/R; end=min(i+145,len(o)-1)
    T=None; half=None; fh=None
    for j in range(i+1,end):
        if h[j]>=stop: T=(e-max(stop,o[j]))/R; last=j; break
        if half is None and l[j]<=e-R: half=1.0
        stop=min(stop,max(h[j-11:j+1].max(),c[j]))
    else: T=(e-c[end-1])/R; last=end-1
    F=T if half is None else .5*half+.5*T
    def inout(w):
        tot,k,j=0.0,0,i+1
        while j<=last:
            en=o[j]; q=j; res=None
            while q<=last:
                if h[q]>=en+w*R: res=-(max(en+w*R,o[q] if q>j else -np.inf)-en)/R; break
                if l[q]<=en-w*R: res=w; break
                q+=1
            if res is None: res=(en-c[last])/R; q=last
            tot+=res-ct; k+=1; j=q+1
        return tot,k
    k1,n1=inout(.25); k2,n2=inout(.5)
    return dict(T=T-ct,F=F-ct*(1 if half is None else 1),K=k1,K2=k2,n1=n1,n2=n2,dur=(last-i)*5,ct=ct)
def run(s,side,cost,verbose=True):
    x=load(s); m=1 if side=='esés' else -1
    o,c=m*x.o.values,m*x.c.values; h,l=(x.h.values,x.l.values) if m==1 else (-x.l.values,-x.h.values); t=x.t.values
    ch=pd.Series(x.c).pct_change(12)*m; sd=ch.shift(12).rolling(5760).std().values; ch=ch.values; lo=pd.Series(l).shift(1).rolling(48).min().values
    gap=np.r_[False,np.diff(t)!=300]; bad=pd.Series(gap).rolling(60).max().values
    ev=[];nxt=0
    for i in np.where((ch<=-3*sd)&(c<lo))[0]:
        if i>=nxt and i>5800 and i<len(o)-150 and not bad[i]: ev.append(i); nxt=i+144
    res=pd.DataFrame([dict(t=t[i],**sim(o,h,l,c,i,cost,s)) for i in ev])
    if not verbose: return res
    print(f'\n== {s} {side}, költség {cost*100:.3f}% | költség R-ben körönként medián {res.ct.median():.3f}, tartás medián {res.dur.median():.0f} perc, körök K {res.n1.mean():.1f} K2 {res.n2.mean():.1f}')
    a,b=res[res.t<MID],res[res.t>=MID]
    for k,nm in(('T','tartás'),('F','félzárás'),('K','ki-be 0,25R'),('K2','ki-be 0,5R')): print(f'{nm:12s}',st(res[k]),'| felek',f"{a[k].mean():+.3f} / {b[k].mean():+.3f}")
    for k in('K','K2','F'):
        d=res['T']-res[k]; print(f'T−{k:3s}',f"{d.mean():+.3f}R t {d.mean()/(d.std(ddof=1)/len(d)**.5):+.1f} felek {(a['T']-a[k]).mean():+.3f} / {(b['T']-b[k]).mean():+.3f}; T jobb {100*(d>0).mean():.0f}%")
    q=res['T'].sort_values(ascending=False); print('a legjobb 10% esemény adja az összes nyereség',f"{100*q.head(len(q)//10).sum()/q[q>0].sum():.0f}%-át; T medián {res['T'].median():+.2f}R")
    rng=np.random.default_rng(7); C=[];n=0
    while len(C)<len(ev)*3:
        i=int(rng.integers(5800,len(o)-150))
        if not bad[i]: C.append(sim(o,h,l,c,i,cost,s)['T'])
    print('kontroll T véletlen időpontban',st(C)); return res
for s in('BTCUSDT','ETHUSDT'): run(s,'esés',.00075)
run('BTCUSDT','emelkedés',.00075)
for cst in(0,.0015):
    r=run('BTCUSDT','esés',cst,False); print(f'\nBTC esés, költség {cst*100:.2f}%:',' | '.join(f"{k} {r[k].mean():+.3f}R" for k in('T','F','K','K2')))
