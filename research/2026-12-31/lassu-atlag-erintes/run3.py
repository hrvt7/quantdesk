import numpy as np,pandas as pd,numba
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t');m=a.set_index(pd.to_datetime(a.t,unit='s',utc=True))
mid=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp()
@numba.njit
def manage(H,L,C,A,i,p,R,mode):   # sell at p after candle i; returns (result in R, index of the last candle)
  n=len(C)
  if mode==0:
    for j in range(i+1,min(i+97,n)):
      if H[j]>=p+R: return -1.,j
      if L[j]<=p-2*R: return 2.,j
    j=min(i+96,n-1);return (p-C[j])/R,j
  stop=p+R;got=0.;left=1.;st=0
  for j in range(i+1,min(i+193,n)):
    if H[j]>=stop: return got+left*(p-stop)/R,j
    if st==0 and L[j]<=p-R: got+=1./3;left-=1./3;st=1;stop=min(stop,p)
    if st==1 and L[j]<=p-2*R: got+=2./3;left-=1./3;st=2
    if st==2:
      t=H[j-9:j+1].max()+.1*A[j]
      if t<stop: stop=t
  j=min(i+192,n-1);return got+left*(p-C[j])/R,j
@numba.njit
def run(H,L,C,O,ma,m20,A,ok,fall,ent,mode,pool,seed):
  np.random.seed(seed);n=len(C);T=[];free=0;i=250
  while i<n-230:
    if i<free or not (ok[i] and fall[i] and C[i]>ma[i]): i+=1;continue
    top=H[i];tb=i;e=-1;dn=0;up=C[i]>m20[i]
    for j in range(i+1,i+31):
      if H[j]>top: top=H[j];tb=j;dn=0;up=C[j]>m20[j];continue
      if top-ma[tb]<.5*A[tb]: continue
      if ent==0:
        if C[j]<L[tb]: e=j;break
      elif ent==2:
        if C[j]>m20[j]: up=True
        elif up: e=j;break
      else:
        if C[j]<O[j] and C[j]<C[j-1]:
          dn+=1
          if dn==2: e=j;break
        else: dn=0
    if e<0: i+=1;continue
    p=C[e];R=top+.5*A[e]-p
    if not R>0 or not A[e]>0: i+=1;continue
    r,x=manage(H,L,C,A,e,p,R,mode);v=0.;k=0
    for _ in range(5):
      z=pool[np.random.randint(len(pool))];q=C[z];d=R/A[e]*A[z]
      if not d>0: continue
      w,_x=manage(H,L,C,A,z,q,d,mode);v+=w-.35/3600*abs(q)/d;k+=1
    T.append((e,r,.35/3600*abs(p)/R,v/max(k,1),R/abs(p)*3600,1. if p>ma[e] else 0.));free=x+1;i=e+1
  return T
print('idosik atlag belepo kilepes | kotes nyero% stop$ atlag_folott% | R dijjal t | felido1 felido2 2022-tol | dij nelkul | kontroll | vetel eladas')
res=[]
for tf in('1min','5min','15min','1h','4h'):
  d=m if tf=='1min' else m.resample(tf).agg(dict(o='first',h='max',l='min',c='last')).dropna();ts=(d.index.as_unit('s').asi8 if tf!='1min' else d.t.values.astype(np.int64))
  for kind,P in(('SMA',200),('EMA',200)):
    pre={}
    for s in(-1,1):
      O,H,L,C=[x.astype(float) for x in((d.o.values,d.h.values,d.l.values,d.c.values) if s<0 else (-d.o.values,-d.l.values,-d.h.values,-d.c.values))]
      cs=pd.Series(C);ma=(cs.rolling(P).mean() if kind=='SMA' else cs.ewm(span=P,adjust=False).mean()).values;pc=np.r_[C[0],C[:-1]];A=pd.Series(np.maximum(H,pc)-np.minimum(L,pc)).rolling(14).mean().bfill().values
      ok=np.nan_to_num(pd.Series((C<ma).astype(float)).rolling(20).sum().shift(1).values)==20;fall=np.r_[np.zeros(20,bool),ma[20:]<ma[:-20]];pool=np.flatnonzero(fall&(C<ma));pool=pool[(pool>250)&(pool<len(C)-230)];pre[s]=(H,L,C,O,ma,cs.rolling(20).mean().values,A,ok,fall,pool)
    for ent in(0,1,2):
      for mode in(0,1):
        T=[]
        for s in(-1,1):
          H,L,C,O,ma,m20,A,ok,fall,pool=pre[s];T+=[(ts[e],s,r-k,r,v,u,ab) for e,r,k,v,u,ab in run(H,L,C,O,ma,m20,A,ok,fall,ent,mode,pool,7)]
        D=pd.DataFrame(T,columns='t s r raw v u ab'.split());g=D.groupby(D.t//86400).r.sum();t=g.mean()/g.std()*np.sqrt(len(g));h1,h2=D[D.t<mid].r.mean(),D[D.t>=mid].r.mean()
        ok_=D.r.mean()>.05 and len(D)>=100 and h1>0 and h2>0 and t>=3.5 and D.r.mean()>D.v.mean();res.append(ok_)
        print(f"{tf:5} {kind}{P:3} F{ent+1} K{mode+1} | {len(D):6} {100*(D.raw>0).mean():.0f}% {D.u.median():.1f} {100*D.ab.mean():.0f}% | {D.r.mean():+.3f} {t:+.1f} | {h1:+.3f} {h2:+.3f} {D[D.t>=y22].r.mean():+.3f} ({(D.t>=y22).sum()}) | {D.raw.mean():+.3f} | {D.v.mean():+.3f} | {D[D.s>0].r.mean():+.3f} {D[D.s<0].r.mean():+.3f}{'  ATMENT' if ok_ else ''}")
print('atment',sum(res),'/',len(res))
