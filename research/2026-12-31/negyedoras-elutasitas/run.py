import sys,numpy as np,pandas as pd
sys.path.insert(0,'../kisopres-choch-fvg');sys.argv=sys.argv[:1]
import run as K
mt,M=K.mt,K.M;N=len(mt);BIG=10**9
first=lambda m:(lambda j:int(j) if len(m) and m[j] else BIG)(m.argmax() if len(m) else 0)
vh=pd.to_datetime(mt,unit='s',utc=True).tz_convert('Europe/Vienna').hour.values;OK=(vh>=8)&(vh<22)
d1,ix1,v1,A1=K.run('1h',12);d15,ix15,v15,A15=K.run('15min',20);n1=len(d1);n15=len(d15)
rows=[]
def trade(o,h,l,c,b,p,stop,tgt,end,same):
  R=p-stop;sl=first(l[b:end]<=stop);z=0 if same else 1;tp=first(h[b+z:end]>=tgt);tp=tp+z if tp<BIG else BIG
  r=((min(stop,o[b+sl])-p)/R if sl>0 or same else -1.) if sl<=tp and sl<BIG else (tgt-p)/R if tp<BIG else (c[end-1]-p)/R
  return r-.35/3600*abs(p)/R,r
def wait(x15,M_,touch,lev,limit,stop,cap):   # first rising quarter-hour candle closing above the level; (minute index of entry, lowest price since the touch, atr)
  o,h,l,c=M_;O,H,L,C=x15;q=int(np.searchsorted(ix15,touch,'right')-1)
  while q<n15 and ix15[q+1]<=limit:
    e=ix15[q+1];lo=l[touch:e].min()
    if stop is not None and lo<=stop: return None
    if cap is not None and h[touch+1:e].size and h[touch+1:e].max()>=cap: return None
    if C[q]>O[q] and C[q]>lev: return (int(e),lo,A15[q]) if e<N else None
    q+=1
def put(rule,s,t,sid,cells): 
  for k,x in cells.items(): rows.append((rule,k,s,t,sid,*(x if x else (np.nan,np.nan,np.nan,np.nan))))
e200=pd.Series(v1[3]).ewm(span=200,adjust=False).mean().values;uday=(d1.index.as_unit('s').asi8//86400)
for s in(1,-1):
  M_=tuple(M) if s==1 else K.T(M);o,h,l,c=M_;x1=tuple(v1) if s==1 else K.T(v1);x15=tuple(v15) if s==1 else K.T(v15);O,H,L,C=x1
  for sid,S in enumerate(K.signals(H,L,C,A1,12,480)):
    i,b1,t1,_,_,lo,top,A=S;i=int(i)
    if i+100>=n1: continue
    a=ix1[i+1];last=ix1[i+50];stop=b1-.1*A
    def fin(b,p,st,tgt,hold,same,mn=.25):
      if p-st<mn*A or tgt-p<.5*(p-st) or not OK[b]: return None
      end=ix1[min(np.searchsorted(ix1,b,'right')-1+hold,n1)];r=trade(o,h,l,c,b,p,st,tgt,end,same);return (*r,p-st,mt[b])
    # A
    res={'alap':None,'W1':None,'W2':None};tc=False
    for j in range(i+1,i+50):
      if L[j]<=t1: tc=True
      if C[j]<stop: break
      if tc and C[j]>O[j] and C[j]>H[j-1]: b=ix1[j+1];p=o[b];res['alap']=fin(b,p,stop,p+2*(p-stop),96,True);break
    t=first(l[a:last]<=t1)
    if t<BIG:
      w=wait(x15,M_,a+t,t1,last,stop,None)
      if w: b,lw,q=w;p=o[b];res['W1']=fin(b,p,stop,p+2*(p-stop),96,True);st=lw-.1*q;res['W2']=fin(b,p,st,p+2*(p-st),96,True)
    put('A',s,mt[a],sid,res)
    # B
    f0=max(0,i-60);hi=H[f0:i+1][L[f0:i+1].argmin():].max();z=ix1[i+49];rh=np.maximum.accumulate(np.r_[hi,h[a:z]])[1:];hf=first(l[a:z]<=(lo+rh)/2)
    if hf<BIG:
      g=a+hf;Hh=rh[hf];leg=Hh-lo;en=min(t1,Hh-.62*leg)
      if leg>=A and en>max(b1,Hh-.79*leg) and .15*leg>=.25*A:
        res={'alap':None,'W1':None,'W2':None};end0=ix1[min(np.searchsorted(ix1,g,'right')-1+48,n1-1)];fl=first(l[g:end0]<=en);nh=first(h[g+1:end0]>Hh);st=en-.15*leg
        if fl<BIG and fl<=nh:
          b=g+fl;res['alap']=fin(b,en,st,Hh,96,False)
          w=wait(x15,M_,b,en,end0,st,Hh)
          if w: bb,lw,q=w;p=o[bb];res['W1']=fin(bb,p,st,Hh,96,True)
          w=wait(x15,M_,b,en,end0,None,Hh)
          if w: bb,lw,q=w;p=o[bb];res['W2']=fin(bb,p,lw-.1*q,Hh,96,True)
        put('B',s,mt[a],sid,res)
  # C
  ds=np.r_[0,np.flatnonzero(np.diff(uday))+1];de=np.r_[ds[1:],n1]
  for k in range(1,len(ds)):
    if ds[k]<220 or uday[ds[k]]-uday[ds[k-1]]!=1: continue
    lev=L[ds[k-1]:de[k-1]].min();j=first(L[ds[k]:de[k]]<lev)
    if j>=BIG: continue
    j+=ds[k]
    if j+60>=n1 or not (e200[j]-e200[j-10])*s>0: continue
    A=A1[j];res={'alap':None,'W2':None}
    def fin(b,p,st,mn):
      if p-st<=mn*A or not OK[b]: return None
      end=ix1[min(np.searchsorted(ix1,b,'right')-1+48,n1)];r=trade(o,h,l,c,b,p,st,p+2*(p-st),end,True);return (*r,p-st,mt[b])
    if C[j]>lev: b=ix1[j+1];res['alap']=fin(b,o[b],L[j],.25)
    t=ix1[j]+first(l[ix1[j]:ix1[j+1]]<lev);w=wait(x15,M_,t,lev,ix1[de[k]],None,None)
    if w: b,lw,q=w;res['W2']=fin(b,o[b],lw-.1*q,.25)
    put('C',s,mt[ix1[j]],k,res)
D=pd.DataFrame(rows,columns='rule cell s t sid r raw usd tb'.split());D.to_pickle('/tmp/neg.pkl');D['d']=D.t//86400
mid=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp()
def tst(d,x): g=x.groupby(d).sum();g=g[g!=0];return g.mean()/g.std()*np.sqrt(len(g)) if len(g)>2 else 0
print('szabaly cella | felallas kotes nyero% | R/kotes t | felido1 felido2 2022-tol | felallasonkent | kulonbseg az alaphoz t fel1 fel2')
for R,g in D.groupby('rule'):
  P=g.pivot(index=['s','sid','t','d'],columns='cell',values='r');Z=P.fillna(0).reset_index()
  for k in [x for x in('alap','W1','W2') if x in P]:
    x=g[(g.cell==k)&g.r.notna()];q=Z[k]-Z.alap
    print(f"{R} {k:4} | {len(P):4} {len(x):4} {100*(x.raw>0).mean():.0f}% | {x.r.mean():+.3f} {tst(x.d,x.r):+.1f} | {x[x.t<mid].r.mean():+.3f} {x[x.t>=mid].r.mean():+.3f} {x[x.t>=y22].r.mean():+.3f} ({(x.t>=y22).sum()}) | {Z[k].mean():+.3f} | {q.mean():+.3f} {tst(Z.d,q) if k!='alap' else 0:+.1f} {q[Z.t<mid].mean():+.3f} {q[Z.t>=mid].mean():+.3f}")
  for k in('W1','W2'):
    if k in P:
      b=P.alap;w=P[k];print(f"   {k}: alap nyert, a varo kimaradt {(b.gt(0)&w.isna()).sum()}; alap bukott, a varo kimaradt {(b.lt(0)&w.isna()).sum()}; csak a varo lepett be {(b.isna()&w.notna()).sum()}")
