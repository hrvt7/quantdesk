import numpy as np,pandas as pd
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t');mt=a.t.values.astype(np.int64);M=[a[k].values.astype(float) for k in 'ohlc'];N=len(mt)
m=a.set_index(pd.to_datetime(a.t,unit='s',utc=True));first=lambda x:int(x.argmax()) if len(x) and x.any() else 10**9
rng=np.random.default_rng(7);mid=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp();rows=[]
def trade(o,h,l,c,b,end,p,R,k):   # sell at p (mirrored arrays: always "sell" = prices go down)
  sl=first(h[b:end]>=p+R);tp=first(l[b:end]<=p-k*R);r=-1. if sl<=tp and sl<10**9 else k if tp<10**9 else (p-c[end-1])/R;return r-.35/3600*abs(p)/R
print('idosik atlag | kotes nyero% | R(2R cel) t | felido1 felido2 2022-tol | kontroll | 3R cellal | vetel eladas | leiro: 2 ATR eses elobb %')
for tf,sec in(('1h',3600),('4h',14400)):
  d=m.resample(tf).agg(dict(o='first',h='max',l='min',c='last')).dropna();ts=d.index.as_unit('s').asi8;ix=np.append(np.searchsorted(mt,ts),N);n=len(d)
  for kind in('SMA','EMA'):
    for P in(100,200):
      T=[]
      for s in(-1,1):
        O,H,L,C=(d.o.values,d.h.values,d.l.values,d.c.values) if s<0 else (-d.o.values,-d.l.values,-d.h.values,-d.c.values);o,h,l,c=M if s<0 else (-M[0],-M[2],-M[1],-M[3])
        cs=pd.Series(C);ma=(cs.rolling(P).mean() if kind=='SMA' else cs.ewm(span=P,adjust=False).mean()).values;pc=np.r_[C[0],C[:-1]];A=pd.Series(np.maximum(H,pc)-np.minimum(L,pc)).rolling(14).mean().values
        below=pd.Series((C<ma).astype(float)).rolling(20).sum().shift(1).values==20;fall=ma<np.r_[np.full(20,np.nan),ma[:-20]]
        sig=np.flatnonzero(below&fall&(H>=ma)&(C<ma));sig=sig[(sig>P+30)&(sig<n-100)];pool=np.flatnonzero(fall&(C<ma));pool=pool[(pool>P+30)&(pool<n-100)];free=0
        for i in sig:
          if ix[i+1]<free: continue
          p=C[i];R=max(H[i],ma[i])+.5*A[i]-p;b=ix[i+1];end=ix[i+97];r2=trade(o,h,l,c,b,end,p,R,2);r3=trade(o,h,l,c,b,end,p,R,3)
          e24=ix[i+25];dn=first(l[b:e24]<=p-2*A[i]);up=first(h[b:e24]>=ma[i]+A[i]);v=[]
          for z in rng.choice(pool,5): q=C[z];v.append(trade(o,h,l,c,ix[z+1],ix[z+97],q,R/A[i]*A[z],2))
          T.append((ts[i],s,r2,r3,np.mean(v),dn<up));sl=first(h[b:end]>=p+R);tp=first(l[b:end]<=p-2*R);x=min(sl,tp);free=b+x if x<10**9 else end
      D=pd.DataFrame(T,columns='t s r r3 v dn'.split());g=D.groupby(D.t//86400).r.sum();t=g.mean()/g.std()*np.sqrt(len(g))
      print(f"{tf} {kind}{P:3} | {len(D):4} {100*(D.r>0).mean():.0f}% | {D.r.mean():+.3f} {t:+.1f} | {D[D.t<mid].r.mean():+.3f} {D[D.t>=mid].r.mean():+.3f} {D[D.t>=y22].r.mean():+.3f} ({(D.t>=y22).sum()}) | {D.v.mean():+.3f} | {D.r3.mean():+.3f} | {D[D.s>0].r.mean():+.3f} {D[D.s<0].r.mean():+.3f} | {100*D.dn.mean():.0f}%")
