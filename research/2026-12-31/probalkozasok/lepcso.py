import numpy as np,sys
d=np.loadtxt('/tmp/goldutc.csv',delimiter=',',max_rows=None); T=d[:,0].astype(np.int64);O,H,L,C=d[:,1],d[:,2],d[:,3],d[:,4]
k=T//900; st=np.r_[0,np.flatnonzero(np.diff(k))+1]; en=np.r_[st[1:],len(T)]
o=O[st];c=C[en-1];h=np.maximum.reduceat(H,st);l=np.minimum.reduceat(L,st);n=len(st);print(n,'gyertya')
pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);cs=np.cumsum(tr);atr=np.full(n,np.nan);atr[14:]=(cs[14:]-cs[:-14])/14
from numpy.lib.stride_tricks import sliding_window_view as sw
day=T[st]//86400;mid=T[st[n//2]];W=32
def first(mask): j=mask.argmax(); return j if mask[j] else 10**9

r4=np.full(n,-np.inf)
def tst(r,t):
  u,iv=np.unique(t//86400,return_inverse=True);q=np.bincount(iv,r-r.mean());return r.mean()/(np.sqrt((q**2).sum())/len(r))
bar=np.searchsorted(st,np.arange(len(T)),side='right')-1
out={}
for sg in (1,-1):
  hh,ll,cc=(h,l,c) if sg>0 else (-l,-h,-c); HH,LL,CC,OO=(H,L,C,O) if sg>0 else (-L,-H,-C,-O)
  win=sw(ll,W);F=np.full(n,np.nan);age=np.zeros(n,int);F[W:]=win[:-1].min(1);age[W:]=W-win[:-1].argmin(1)
  a=np.r_[np.nan,atr[:-1]];cnt=np.zeros(n,int);cnt[W:]=(win[:-1]<=(F[W:]+.4*a[W:])[:,None]).sum(1)
  top=np.full(n,np.nan);top[8:]=sw(hh,8)[:-1].max(1); tl=np.full(n,-np.inf);tl[4:]=sw(ll,4)[:-1].min(1)   # low of the four bars before this one
  base=(a>c*2e-4)&(age>=3)&(cnt>=4)
  def exits(b,p,risk,tp1,fillbar):
    z=np.searchsorted(T,T[b]+5*86400);s1=first(LL[b:z]<=p-risk);t1=first(HH[b+fillbar:z]>=tp1)+fillbar
    if s1<=t1 or t1>=10**9:
      R=-1. if s1<10**9 else (CC[z-1]-p)/risk; return [R]*4,b+min(s1,z-1-b)
    g=(tp1-p)/risk; m=b+t1+1; A_=slice(m,z)
    tr=np.maximum.accumulate(np.maximum(p,tl[bar[A_]])) if m<z else np.array([p]); x=first(LL[A_]<=tr) if m<z else 10**9
    rh=((min(tr[x],OO[m+x])-p)/risk) if x<10**9 else (CC[z-1]-p)/risk
    y=first(LL[A_]<=p) if m<z else 10**9; w=first(HH[A_]>=p+40/3600*abs(p)) if m<z else 10**9
    rn=0. if y<=w and y<10**9 else 40/3600*abs(p)/risk if w<10**9 else (CC[z-1]-p)/risk
    return [.5*g+.5*rh,.75*g+.25*rh,.5*g+.5*rn,rh],m+(max(x if x<10**9 else z-1-m,0))
  cand={'Z':[],'M':[],'L':[]}
  for i in np.flatnonzero(base[:-2]):
    f,x=F[i],a[i]
    if ll[i]<=f+.4*x and cc[i]>f and top[i]>cc[i]+.1*x: cand['Z'].append((en[i],i,None,min(ll[i],f)))
    if ll[i]<=f:
      j=st[i]+first(LL[st[i]:en[i]]<=f)
      if j<en[i]: cand['L'].append((j,i,min(f,OO[j]),f))
    if ll[i]<f:
      j=st[i]+first(LL[st[i]:en[i]]<f); r=first(CC[j:j+31]>f)
      if r<31 and T[min(j+r,len(T)-1)]-T[j]<=1800: cand['M'].append((j+r+1,i,None,LL[j:j+r+1].min()))
  for e,cs_ in cand.items():
    cs_.sort()
    for stp in 'KT':
      busy=0;flr=None;tries=0;done=False
      for b,i,p,lo in cs_:
        if b+8000>=len(T) or T[b]-T[b-1]>600 or T[b]<busy: continue
        x=a[i];p=OO[b] if p is None else p
        if flr is None or abs(F[i]-flr)>.4*x: tries=0;done=False
        flr=F[i]
        if done or tries>=4: continue
        risk=.25*x if stp=='T' else .5*x if e=='L' else max(p-lo+.05*x,.1*x)
        if top[i]<=p+.1*x: continue
        R,q=exits(b,p,risk,top[i],1 if e=='L' else 0);busy=T[q];tries+=1;done=R[0]>0
        c0=abs(p)/3600/risk; b2=np.searchsorted(T,T[b]+7*86400); K,_=exits(b2,OO[b2],risk,OO[b2]+top[i]-p,0) if b2+8000<len(T) else ([np.nan]*4,0)
        for v in range(4): out.setdefault((e,stp,v),[]).append((T[b],R[v],c0,K[v],risk/abs(p)*3600))
nm=['50%+huz','75%+huz','50%+40$','egesz huz']
print('D) be stop kilepes | db nyero% dijnelkul 0.20$ 0.35$ t felidok kontroll | nyero/buko atlag EUR(200) legnagyobb')
for key,v in sorted(out.items()):
  v=np.array(sorted(v));r=v[:,1]-.35*v[:,2];f=v[:,0]<mid;w=r>0
  print(*key[:2],nm[key[2]],'|',len(r),f"{100*w.mean():.0f}% {v[:,1].mean():+.3f} {(v[:,1]-.2*v[:,2]).mean():+.3f} {r.mean():+.3f} t{tst(r,v[:,0]):+.1f} {r[f].mean():+.3f}/{r[~f].mean():+.3f} k{np.nanmean(v[:,3]-.35*v[:,2]):+.3f} | {200*r[w].mean():+.0f}/{200*r[~w].mean():+.0f} max {200*r.max():+.0f} kock {np.median(v[:,4]):.1f}$ | legjobb 1% nelkul {np.sort(r)[:int(.99*len(r))].mean():+.3f}")
