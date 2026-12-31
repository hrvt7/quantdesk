import glob,numpy as np,pandas as pd,numba
mid=pd.Timestamp('2023-07-01').timestamp();y25=pd.Timestamp('2025-01-01').timestamp()
@numba.njit
def trade(H,L,C,i,p,R,hold):   # sell at p (mirrored arrays); stop 1.5R-unit = R above, target 2R below
  for j in range(i,min(i+hold,len(C))):
    if H[j]>=p+R: return -1.
    if L[j]<=p-2*R: return 2.
  return (p-C[min(i+hold-1,len(C)-1)])/R
def load(sym):
  d=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f'/tmp/bn/{sym}-20*.pkl'))]).drop_duplicates('t').sort_values('t').reset_index(drop=True);return d
print('piac ablak eros ar oldal | jel | elmozdulas ATR-ben 1o 4o 12o | alap 4o | kulonbseg 4o t | kotes nyero% R dijjal t | felido1 felido2 2025-tol | dij nelkul')
ok=0;n=0
for sym,fee in(('BTCUSDT',.0007),('ETHUSDT',.0020)):
  d=load(sym);t=d.t.values;O,H,L,C,V,B=[d[k].values.astype(float) for k in 'ohlcvb'];N=len(d);print(sym,N,pd.to_datetime(t[[0,-1]],unit='s'),'hiany',int((np.diff(t)!=300).sum()))
  h=d.set_index(pd.to_datetime(d.t,unit='s')).resample('1h').agg(dict(h='max',l='min',c='last')).dropna();pc=h.c.shift();A1=(np.maximum(h.h,pc)-np.minimum(h.l,pc)).rolling(14).mean().shift(1)
  A=A1.reindex(pd.to_datetime(t,unit='s').floor('1h')).values     # ATR of closed hours
  delta=2*B-V
  for W in(12,48):
    imb=pd.Series(delta).rolling(W).sum().values/np.maximum(pd.Series(V).rolling(W).sum().values,1e-9);mv=C-np.r_[np.full(W-1,np.nan),O[:N-W+1]]
    S=pd.Series(imb);P=8640;q=lambda x:S.rolling(P).quantile(x).shift(1).values;q90,q97,q10,q03,q40,q60=q(.9),q(.97),q(.1),q(.03),q(.4),q(.6);typ=pd.Series(np.abs(mv)).rolling(P).median().shift(1).values
    for X,(hi,lo) in(('X90',(q90,q10)),('X97',(q97,q03))):
      for F in('F1','F2'):
        for side,nm in((-1,'eladas'),(1,'vetel')):
          strong=(imb>=hi) if side<0 else (imb<=lo);price=(np.abs(mv)<=.25*typ) if F=='F1' else ((mv<=0) if side<0 else (mv>=0));neutral=(imb>=q40)&(imb<=q60)
          def pick(m):
            idx=np.flatnonzero(m&np.isfinite(A)&(A>0));out=[];last=-10**9
            for i in idx:
              if i-last>=W and i+150<N: out.append(i);last=i
            return np.array(out)
          sg=pick(strong&price);bs=pick(neutral&price)
          fw=lambda ix,k:side*(C[ix+k]-O[ix+1])/A[ix]
          f1,f4,f12=fw(sg,12).mean(),fw(sg,48),fw(sg,144).mean();b4=fw(bs,48)
          dd=pd.concat([pd.Series(f4).groupby(t[sg]//86400).mean(),-pd.Series(b4).groupby(t[bs]//86400).mean()*0]);
          se=np.sqrt(f4.var()/len(f4)+b4.var()/len(b4));td=(f4.mean()-b4.mean())/se
          Hh,Ll,Cc=(H,L,C) if side<0 else (-L,-H,-C)
          r=np.array([trade(Hh,Ll,Cc,i+1,(O[i+1] if side<0 else -O[i+1]),1.5*A[i],144) for i in sg]);cost=fee*O[sg+1]/(1.5*A[sg]);rn=r-cost;T=t[sg]
          g=pd.Series(rn).groupby(T//86400).sum();tt=g.mean()/g.std()*np.sqrt(len(g));h1,h2=rn[T<mid].mean(),rn[T>=mid].mean()
          good=rn.mean()>.05 and len(rn)>=100 and h1>0 and h2>0 and tt>=3.5 and td>=3;ok+=good;n+=1
          print(f"{sym[:3]} {W*5//60}o {X} {F} {nm:6} | {len(sg):5} | {f1:+.2f} {f4.mean():+.2f} {f12:+.2f} | {b4.mean():+.2f} | {f4.mean()-b4.mean():+.2f} {td:+.1f} | {len(rn):5} {100*(r>0).mean():.0f}% {rn.mean():+.3f} {tt:+.1f} | {h1:+.3f} {h2:+.3f} {rn[T>=y25].mean():+.3f} | {r.mean():+.3f}{'  ATMENT' if good else ''}")
print('atment',ok,'/',n)
