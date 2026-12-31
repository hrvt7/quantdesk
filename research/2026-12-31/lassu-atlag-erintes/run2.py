import numpy as np,pandas as pd,numba
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t');m=a.set_index(pd.to_datetime(a.t,unit='s',utc=True))
mid=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp()
@numba.njit
def out(H,L,C,i,p,R,k,hold):
  for j in range(i+1,min(i+1+hold,len(C))):
    if H[j]>=p+R: return -1.
    if L[j]<=p-k*R: return k
  return (p-C[min(i+hold,len(C)-1)])/R
@numba.njit
def run(H,L,C,ma,A,ok,fall,mode,pool,seed):
  np.random.seed(seed);n=len(C);T=[];free=0;i=250
  while i<n-120:
    if i<free or not ok[i] or not fall[i]: i+=1;continue
    e=-1;top=0.
    if mode==0:
      if H[i]>=ma[i] and C[i]<ma[i]: e=i;top=max(H[i],ma[i])
    elif C[i]>ma[i]:
      top=H[i]
      for j in range(i+1,i+11):
        top=max(top,H[j])
        if C[j]<ma[j]: e=j;break
    if e<0: i+=1;continue
    p=C[e];R=top+.5*A[e]-p
    if not R>0 or not A[e]>0: i+=1;continue
    r=out(H,L,C,e,p,R,2.,96)-.35/3600*abs(p)/R;v=0.
    for _ in range(5):
      z=pool[np.random.randint(len(pool))];q=C[z];d=R/A[e]*A[z]
      if not d>0: continue
      v+=(out(H,L,C,z,q,d,2.,96)-.35/3600*abs(q)/d)/5
    T.append((e,r,v,R/abs(p)*3600));free=e+1
    hit=e+96
    for j in range(e+1,min(e+97,n)):
      if H[j]>=p+R or L[j]<=p-2*R: hit=j;break
    free=hit+1;i+=1
  return T
@numba.njit
def back(C,ma,ok,cond):
  n=len(C);c=0;b=0
  for i in range(250,n-40):
    if ok[i] and cond[i] and C[i]>ma[i]:
      c+=1
      for j in range(i+1,i+31):
        if C[j]<ma[j]: b+=1;break
  return c,b
print('idosik atlag belepo | kotes nyero% stop$ | R dijjal t | felido1 felido2 2022-tol | dij nelkul | kontroll | vetel eladas')
for tf in('1min','5min','15min'):
  d=m if tf=='1min' else m.resample(tf).agg(dict(o='first',h='max',l='min',c='last')).dropna();ts=(d.index.as_unit('s').asi8 if tf!='1min' else d.t.values.astype(np.int64))
  for kind in('SMA','EMA'):
    for P in(100,200):
      for mode in(0,1):
        T=[]
        for s in(-1,1):
          H,L,C=(d.h.values,d.l.values,d.c.values) if s<0 else (-d.l.values,-d.h.values,-d.c.values);H=H.astype(float);L=L.astype(float);C=C.astype(float)
          cs=pd.Series(C);ma=(cs.rolling(P).mean() if kind=='SMA' else cs.ewm(span=P,adjust=False).mean()).values;pc=np.r_[C[0],C[:-1]];A=pd.Series(np.maximum(H,pc)-np.minimum(L,pc)).rolling(14).mean().bfill().values
          ok=np.nan_to_num(pd.Series((C<ma).astype(float)).rolling(20).sum().shift(1).values)==20;fall=np.r_[np.zeros(20,bool),ma[20:]<ma[:-20]];pool=np.flatnonzero(fall&(C<ma));pool=pool[(pool>250)&(pool<len(C)-120)]
          x=run(H,L,C,ma,A,ok,fall,mode,pool,7);T+=[(ts[e],s,r,v,u) for e,r,v,u in x]
          if mode==1 and s<0: bk=(back(C,ma,ok,fall),back(C,ma,ok,~fall))
        D=pd.DataFrame(T,columns='t s r v u'.split());g=D.groupby(D.t//86400).r.sum();t=g.mean()/g.std()*np.sqrt(len(g));raw=D.r+.35/D.u
        print(f"{tf:5} {kind}{P:3} {'AB'[mode]} | {len(D):6} {100*(raw>0).mean():.0f}% {D.u.median():.1f} | {D.r.mean():+.3f} {t:+.1f} | {D[D.t<mid].r.mean():+.3f} {D[D.t>=mid].r.mean():+.3f} {D[D.t>=y22].r.mean():+.3f} | {raw.mean():+.3f} | {D.v.mean():+.3f} | {D[D.s>0].r.mean():+.3f} {D[D.s<0].r.mean():+.3f}"+(f" | visszazar 30 gyertyan belul: eso atlagnal {100*bk[0][1]/bk[0][0]:.0f}% ({bk[0][0]}), emelkedonel {100*bk[1][1]/max(1,bk[1][0]):.0f}% ({bk[1][0]})" if mode==1 else ''))
