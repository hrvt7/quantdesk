import numpy as np, pandas as pd, json
SEC={'15m':900,'1h':3600,'4h':14400}; UP={'15m':3600,'1h':14400,'4h':86400}
def load(s):
    a=np.fromfile(f'/tmp/sf/{s}.f64').reshape(-1,7); x=pd.DataFrame(a[:,:5],columns=list('tohlc')); x['t']=x.t.astype('int64'); return x
def agg(x,sec,off=0):
    k=(x.t-off)//sec; g=x.groupby(k); return pd.DataFrame({'end':(g.t.first()-off)//sec*sec+off+sec,'o':g.o.first(),'h':g.h.max(),'l':g.l.min(),'c':g.c.last()}).reset_index(drop=True)
def last(tbl,col,t):   # value of the last candle closed at or before t
    i=np.searchsorted(tbl.end.values,t,side='right')-1; v=tbl[col].values[np.clip(i,0,None)].astype(float); v[i<0]=np.nan; return v
def dayt(a,b):
    a=a.groupby('day').adj.mean(); b=b.groupby('day').adj.mean()
    return (a.mean()-b.mean())/np.sqrt(a.var(ddof=1)/len(a)+b.var(ddof=1)/len(b)) if len(a)>2 and len(b)>2 else 0
N={'F1':'nagyobb idősík','F2':'heti irány','F3':'elutasító gyertya','F4':'legalább 1:2','F5':'New York-i órák','F6':'széles stop'}
for sym in('BTC','ETH','GOLD'):
    x=load(sym); T=pd.read_csv(f'/tmp/sf/out/{sym}.csv',usecols=['tf','key','t0','side','ann','dpct','r1_E0','e','d'])
    tg=[]
    for tf in SEC:
        for k,t0,sd,e,st,tgt,mb,ee in json.load(open(f'/tmp/sf/out/{sym}-{tf}.json'))['trades']: tg.append((tf,k,t0,abs(tgt-e)/abs(e-st)))
    T=T.merge(pd.DataFrame(tg,columns=['tf','key','t0','rr']).drop_duplicates(['tf','key','t0']),on=['tf','key','t0'],how='left')
    B={s:agg(x,s) for s in(900,3600,14400,86400)}; Wk=agg(x,7*86400,4*86400)
    for s in(3600,14400,86400): B[s]['ema']=B[s].c.ewm(span=50,adjust=False).mean(); B[s].loc[:59,'ema']=np.nan
    f1=np.full(len(T),np.nan); f3=np.zeros(len(T),bool)
    for tf in SEC:
        m=(T.tf==tf).values; t0=T.t0.values[m]; sd=T.side.values[m]; u=B[UP[tf]]
        f1[m]=np.sign(last(u,'c',t0)-last(u,'ema',t0))*sd
        b=B[SEC[tf]]; i=np.searchsorted(b.end.values,t0,side='right')-1; ok=(b.end.values[i]==t0)&(i>0)
        o,h,l,c=(b[q].values[i]*sd for q in 'ohlc'); hh=np.maximum(h,l); ll=np.minimum(h,l); po=b.o.values[i-1]*sd; pc=b.c.values[i-1]*sd
        pin=(np.minimum(o,c)-ll>=np.abs(c-o))&(c>=(hh+ll)/2); eng=(c>o)&(c>np.maximum(po,pc))&(o<np.minimum(po,pc)); f3[m]=ok&(pin|eng)
    T['F1']=f1>0; T['F2']=(np.sign(last(Wk,'c',T.t0.values)-last(Wk,'o',T.t0.values))*T.side.values)>0; T['F3']=f3; T['F4']=T.rr>=1.95
    hr=pd.to_datetime(T.t0,unit='s',utc=True).dt.tz_convert('Europe/Vienna').dt.hour; T['F5']=(hr>=14)&(hr<22)
    T['F6']=T.dpct>T[T.ann==1].dpct.median(); T['day']=T.t0//86400; mid=(T.t0.min()+T.t0.max())/2; T['h']=(T.t0>=mid).astype(int); T['r']=T.r1_E0
    print(f"\n==================== {sym}")
    passed=[]
    for name,q in(('BEJELENTETT',T[T.ann==1].copy()),('MIND',T.copy())):
        q['adj']=q.r-q.groupby(['tf','key']).r.transform('mean')
        print(f"-- {name}: {len(q)} kötés, átlag {100*q.r.mean():+.1f} €")
        for F in N:
            a=q[q[F]]; b=q[~q[F]]; eff=[a[a.h==k].adj.mean()-b[b.h==k].adj.mean() for k in(0,1)]; e=a.adj.mean()-b.adj.mean(); t=dayt(a,b)
            ok=name=='BEJELENTETT' and min(eff)>0 and t>=3
            if ok: passed.append(F)
            print(f"{F} {N[F]:17s} a kötések {100*len(a)/len(q):3.0f}%-a | vele {100*a.r.mean():+6.1f} € nélküle {100*b.r.mean():+6.1f} € | hatás szabályon belül {100*e:+5.1f} € felek {100*eff[0]:+5.1f}/{100*eff[1]:+5.1f} t {t:+5.1f}{'  <- jelölt' if ok else ''}")
        if name=='MIND':
            keep=[F for F in passed if q[q[F]].adj.mean()-q[~q[F]].adj.mean()>0]; print('ÁTMENT:',', '.join(f"{F} {N[F]}" for F in keep) or 'egyik sem')
            if keep:
                for nm,z in(('BEJELENTETT',T[T.ann==1]),('MIND',T)):
                    w=z[np.logical_and.reduce([z[F] for F in keep])]; print(f"  együtt ({nm}): n={len(w)} átlag {100*w.r.mean():+.1f} € felek {100*w[w.h==0].r.mean():+.1f}/{100*w[w.h==1].r.mean():+.1f} nyerő {100*(w.r>0).mean():.0f}% | idősíkonként "+' '.join(f"{tf} n={len(w[w.tf==tf])} {100*w[w.tf==tf].r.mean():+.1f}" for tf in SEC))
