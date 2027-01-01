import numpy as np,pandas as pd
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t');mt=a.t.values.astype(np.int64);M=[a[k].values.astype(float) for k in 'ohlc'];N=len(mt)
m=a.set_index(pd.to_datetime(a.t,unit='s',utc=True));vh=m.index.tz_convert('Europe/Vienna').hour.values;BIG=10**9
first=lambda x:int(x.argmax()) if len(x) and x.any() else BIG
mid=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp();rows=[];cnt={}
def tr(o,h,l,c,b,end,p,R,rr,skip=0):
  sl=first(l[b:end]<=p-R);tp=first(h[b+skip:end]>=p+rr*R);tp=tp+skip if tp<BIG else BIG
  return -1. if sl<=tp and sl<BIG else rr if tp<BIG else (c[end-1]-p)/R
for tf,sec in(('5min',300),('15min',900)):
  d=m.resample(tf).agg(dict(o='first',h='max',l='min',c='last')).dropna();ts=d.index.as_unit('s').asi8;ix=np.append(np.searchsorted(mt,ts),N);n=len(d)
  for s in(1,-1):
    O,H,L,C=(d.o.values,d.h.values,d.l.values,d.c.values) if s>0 else (-d.o.values,-d.l.values,-d.h.values,-d.c.values);o,h,l,c=M if s>0 else (-M[0],-M[2],-M[1],-M[3])
    pc=np.r_[C[0],C[:-1]];A=pd.Series(np.maximum(H,pc)-np.minimum(L,pc)).rolling(14).mean().values
    mx=lambda x,w:pd.Series(x).rolling(2*w+1,center=True).max().values
    ph=H>=mx(H,3);pl=L<=-mx(-L,3);sh=np.flatnonzero(H>=mx(H,2));PL=np.flatnonzero(pl)
    for i in np.flatnonzero(ph):
      if i<60 or i>n-400: continue
      k=i-36+int(L[i-36:i+1].argmin());leg=(H[i]-L[k])/A[k] if A[k]>0 else 0
      kind='ERO' if leg>=6 else 'K' if 2<=leg<4 else None
      if not kind: continue
      q=np.searchsorted(PL,i+1);j=PL[q]
      if j>i+100 or H[i+1:j+4].max()>H[i] or H[i]-L[j]>.6*(H[i]-L[k]): continue
      w=slice(j+4,i+151);sw=first(L[w]<L[j]);up=first(H[w]>H[i])
      if sw>=BIG or up<=sw: continue
      z=j+4+sw;low=z;hit=-1;lev=0
      for x in range(z,z+37):
        if L[x]<L[low]: low=x
        if L[low]<=L[k] or H[x]>H[i]: break
        u=sh[np.searchsorted(sh,low-1)-1]
        if x>low and u+2<=x and C[x]>H[u]: hit=x;lev=H[u];break
      if hit<0: continue
      cnt[tf,kind]=cnt.get((tf,kind),0)+1;At=A[hit];stop=L[low]-.1*At;b=ix[hit+1];T=H[i];ent=[('E1',b,o[b],0)]
      e=ix[min(hit+37,n)];t=first(l[b:e]<=lev);g=first(h[b:e]>=T)
      if t<BIG and t<=g: ent.append(('E2',b+t,min(lev,o[b+t]),1))
      for en,bb,p,sk in ent:
        R=p-stop
        if R<.5*At: R=.5*At
        if not 8<=vh[bb]<22: continue
        end=ix[min(hit+187,n)]
        for tg in('TB','T2'):
          rr=(T-p)/R if tg=='TB' else 2.
          if rr<1: continue
          r=tr(o,h,l,c,bb,end,p,R,rr,sk);cost=.35/3600*abs(p)/R
          b2=np.searchsorted(mt,mt[bb]+604800);e2=min(b2+end-bb,N);v=np.nan
          if e2-b2>60: v=tr(o,h,l,c,b2,e2,o[b2],R,rr)-cost
          rows.append((tf,kind,en,tg,s,mt[bb],r-cost,r,v,rr,R/abs(p)*3600,i))
D=pd.DataFrame(rows,columns='tf kind en tg s t r raw v rr usd i'.split()).drop_duplicates(['tf','kind','en','tg','s','t']);print(cnt)
print('tf belepo cel | kotes nyero% veletlen% cel_R stop$ | R dijjal t | felido1 felido2 2022-tol | dij nelkul | V | K (n) | vetel eladas')
for tf in('5min','15min'):
  for en in('E1','E2'):
    for tg in('TB','T2'):
      x=D[(D.tf==tf)&(D.en==en)&(D.tg==tg)];y=x[x.kind=='K'];x=x[x.kind=='ERO'];g=x.groupby(x.t//86400).r.sum();t=g.mean()/g.std()*np.sqrt(len(g));h1,h2=x[x.t<mid].r.mean(),x[x.t>=mid].r.mean()
      ok=x.r.mean()>.05 and len(x)>=100 and h1>0 and h2>0 and t>=3 and x.r.mean()>max(x.v.mean(),y.r.mean())
      print(f"{tf:5} {en} {tg} | {len(x):4} {100*(x.raw>0).mean():.0f}% {100*(1/(1+x.rr)).mean():.0f}% {x.rr.median():.1f} {x.usd.median():.1f} | {x.r.mean():+.3f} {t:+.1f} | {h1:+.3f} {h2:+.3f} {x[x.t>=y22].r.mean():+.3f} ({(x.t>=y22).sum()}) | {x.raw.mean():+.3f} | {x.v.mean():+.3f} | {y.r.mean():+.3f} ({len(y)}) | {x[x.s>0].r.mean():+.3f} {x[x.s<0].r.mean():+.3f}{'  ATMENT' if ok else ''}")
