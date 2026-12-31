import numpy as np,sys
d=np.loadtxt('/tmp/goldutc.csv',delimiter=',',max_rows=None); T=d[:,0].astype(np.int64);O,H,L,C=d[:,1],d[:,2],d[:,3],d[:,4]
k=T//900; st=np.r_[0,np.flatnonzero(np.diff(k))+1]; en=np.r_[st[1:],len(T)]
o=O[st];c=C[en-1];h=np.maximum.reduceat(H,st);l=np.minimum.reduceat(L,st);n=len(st);print(n,'gyertya')
pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);cs=np.cumsum(tr);atr=np.full(n,np.nan);atr[14:]=(cs[14:]-cs[:-14])/14
from numpy.lib.stride_tricks import sliding_window_view as sw
day=T[st]//86400;mid=T[st[n//2]];W=32
def first(mask): j=mask.argmax(); return j if mask[j] else 10**9

for frm in (4,5):
 for stp in 'KT':
  for tgt in ('10$',5,10):
   camp=[];ct=[];single=[];wins=0;risks=[]
   for sg in (1,-1):
    hh,ll,cc=(h,l,c) if sg>0 else (-l,-h,-c); HH,LL,CC,OO=(H,L,C,O) if sg>0 else (-L,-H,-C,-O)
    win=sw(ll,W);F=np.full(n,np.nan);age=np.zeros(n,int);F[W:]=win[:-1].min(1);age[W:]=W-win[:-1].argmin(1)
    a=np.r_[np.nan,atr[:-1]];cnt=np.zeros(n,int);cnt[W:]=(win[:-1]<=(F[W:]+.4*a[W:])[:,None]).sum(1)
    go=(a>c*2e-4)&(ll<=F+.4*a)&(cc>F)&(cnt+1>=frm)
    fl=None;busy=0;pnl=0;k=0;t0=0
    def close():
      global fl
    i=W
    idx=np.flatnonzero(go[:-2])
    dead=-1
    cur=None
    for i in idx:
      if i<=dead: continue
      if cur and (abs(F[i]-cur[0])>.4*a[i] or i-cur[4]>96 or (cc[cur[4]+1:i]<cur[0]).any()):
        camp.append(cur[1]);ct.append(cur[3]);cur=None
      b=en[i]
      if b+1500>=len(T) or T[b]-T[b-1]>600 or T[b]<busy: continue
      lo=min(ll[i],F[i]);x=a[i];p=OO[b];risk=max(p-lo+.05*x,.1*x) if stp=='K' else .25*x
      if cur is None: cur=[F[i],0.,0,T[b],i]
      z=np.searchsorted(T,T[b]+86400);sl=first(LL[b:z]<=p-risk);dist=10*abs(p)/3600 if tgt=='10$' else tgt*risk;tp=first(HH[b:z]>=p+dist)
      R=(-1 if sl<=tp and sl<10**9 else dist/risk if tp<10**9 else (CC[z-1]-p)/risk)-.35/3600*abs(p)/risk
      q=b+min(sl,tp,z-1-b);busy=T[q];single.append(R);risks.append(risk/abs(p)*3600);cur[1]+=200*R;cur[2]+=1;cur[4]=i;cur[0]=min(cur[0],lo)
      if R>0 or cur[2]>=4:
        wins+=R>0;camp.append(cur[1]);ct.append(cur[3]);cur=None;dead=np.searchsorted(st,q)+(W if R<=0 else 0)
    if cur: camp.append(cur[1]);ct.append(cur[3])
   x=np.array(camp);tt=np.array(ct);o_=np.argsort(tt);x=x[o_];tt=tt[o_];f=tt<mid;run=m=0
   for v in x: run=run+1 if v<0 else 0;m=max(m,run)
   print(f"{frm}.-tol {stp} cel {tgt}: {len(x)} sorozat, atlag {x.mean():+.1f} EUR, t {x.mean()/(x.std()/len(x)**.5):+.1f}, felidok {x[f].mean():+.1f}/{x[~f].mean():+.1f}, nyero sorozat {100*wins/len(x):.0f}%, nyerok atlaga {x[x>0].mean():+.0f}, bukok atlaga {x[x<0].mean():+.0f}, kotes {len(single)}, nyero kotes {100*(np.array(single)>0).mean():.0f}%, leghosszabb bukosor {m}, kockazat {np.median(risks):.1f}$")
