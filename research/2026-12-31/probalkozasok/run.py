import numpy as np,sys
d=np.loadtxt('/tmp/goldutc.csv',delimiter=',',max_rows=None); T=d[:,0].astype(np.int64);O,H,L,C=d[:,1],d[:,2],d[:,3],d[:,4]
k=T//900; st=np.r_[0,np.flatnonzero(np.diff(k))+1]; en=np.r_[st[1:],len(T)]
o=O[st];c=C[en-1];h=np.maximum.reduceat(H,st);l=np.minimum.reduceat(L,st);n=len(st);print(n,'gyertya')
pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);cs=np.cumsum(tr);atr=np.full(n,np.nan);atr[14:]=(cs[14:]-cs[:-14])/14
from numpy.lib.stride_tricks import sliding_window_view as sw
day=T[st]//86400;mid=T[st[n//2]];W=32
def first(mask): j=mask.argmax(); return j if mask[j] else 10**9
A={0:{},1:{}};trades=[];bounce={};brk={}
for sg in (1,-1):
  hh,ll,cc=(h,l,c) if sg>0 else (-l,-h,-c); HH,LL,CC,OO=(H,L,C,O) if sg>0 else (-L,-H,-C,-O)
  win=sw(ll,W); 
  F=np.full(n,np.nan);age=np.zeros(n,int);F[W:]=win[:-1].min(1);age[W:]=W-win[:-1].argmin(1)
  a=np.r_[np.nan,atr[:-1]]; cnt=np.zeros(n,int); cnt[W:]=(win[:-1]<=(F[W:]+.4*a[W:])[:,None]).sum(1)
  ok=(age>=3)&(a>0)&np.isfinite(a)&(a>c*2e-4)
  lastL=None; lb=None
  for i in np.flatnonzero(ok[:-2]):
    f,x=F[i],a[i]
    if ll[i]>f+.4*x: continue
    swp=ll[i]<f
    if cc[i]>f:
      e=cc[i]; s=slice(i+1,i+49); u=first(hh[s]>=e+x); v=first(ll[s]<=e-x)
      if u!=v: A[int(swp)].setdefault(min(cnt[i]+(0 if swp else 1),9),[]).append(1 if u<v else 0)
    if f!=lb:                      # a floor counted once: how many tries until the bounce or the break
      lb=f; m=cnt[i]
      for q in range(i,min(i+200,n)):
        if cc[q]<f: brk[min(m,9)]=brk.get(min(m,9),0)+1; break
        if ll[q]<=f+.4*x and q>i: m+=1
        if q>i and hh[q]>=f+2*x: bounce[min(m+0,9)]=bounce.get(min(m,9),0)+1; break
    if not swp or f==lastL: continue
    lastL=f; ent=[]
    if cc[i]>f: ent.append(('Z',en[i],ll[i]))
    s0=st[i]; e0=min(s0+45,len(T)); j=s0+first(LL[s0:e0]<f)
    if j<e0:
      r=first(CC[j:min(j+31,len(T))]>f)
      if r<31 and T[j+r]-T[j]<=1800: ent.append(('M',j+r+1,LL[j:j+r+1].min()))
    for typ,b,lo in ent:
      if b+1500>=len(T) or T[b]-T[b-1]>600: continue
      for ctl in (0,1):
        bb=b; 
        if ctl:
          bb=np.searchsorted(T,T[b]+7*86400)
          if bb+1500>=len(T): continue
        for stp in 'KT':
          risk=max(OO[b]-lo+.05*x,.1*x) if stp=='K' else .25*x
          if risk>4*x: continue
          p=OO[bb]; z=np.searchsorted(T,T[bb]+86400); sl=first(LL[bb:z]<=p-risk); cost=.35/3600*abs(p)/risk
          for tg in (2,5,10):
            tp=first(HH[bb:z]>=p+tg*risk)
            R=(-1 if sl<=tp and sl<10**9 else tg if tp<10**9 else (CC[z-1]-p)/risk)
            trades.append((typ,stp,tg,min(cnt[i],9),ctl,T[bb],R-cost,R,risk/abs(p)*3600))
print('A) +1 ATR elobb mint -1 ATR, probalkozas szerint')
for w,nm in ((0,'erintes, folotte zar'),(1,'alaszur, folotte zar')):
  print(nm,'  '.join(f"{q}{'+' if q==9 else ''}: {100*np.mean(v):.1f}% ({len(v)})" for q,v in sorted(A[w].items())))
tb=sum(bounce.values());print('pattanas ennyi proba utan','  '.join(f"{q}: {100*bounce[q]/tb:.0f}%" for q in sorted(bounce)),tb)
print('ebbol pattant (nem letort)','  '.join(f"{q}: {100*bounce.get(q,0)/(bounce.get(q,0)+brk.get(q,0)):.0f}% ({bounce.get(q,0)+brk.get(q,0)})" for q in sorted(set(bounce)|set(brk))))
t=np.array(trades,dtype=[('e','U1'),('s','U1'),('g','i4'),('n','i4'),('k','i4'),('t','i8'),('r','f8'),('b','f8'),('d','f8')]);np.save('/tmp/prob.npy',t)
def tst(x):
  d=x['t']//86400;u,iv=np.unique(d,return_inverse=True);s=np.bincount(iv,x['r']-x['r'].mean());return x['r'].mean()/(np.sqrt((s**2).sum())/len(x))
print('B) be stop cel n | db R t felido1 felido2 nyero% dijnelkul kontroll kock$')
for e in 'ZM':
 for s in 'KT':
  for g in (2,5,10):
   for a0,b0 in ((1,2),(3,4),(5,6),(7,9),(5,9),(1,9)):
    m=(t['e']==e)&(t['s']==s)&(t['g']==g)&(t['n']>=a0)&(t['n']<=b0);x=t[m&(t['k']==0)];y=t[m&(t['k']==1)]
    if len(x)<30: continue
    f=x['t']<mid
    print(e,s,g,f'{a0}-{b0}',len(x),f"{x['r'].mean():+.3f} {tst(x):+.1f} {x['r'][f].mean():+.3f} {x['r'][~f].mean():+.3f} {100*(x['b']>0).mean():.0f}% {x['b'].mean():+.3f} {y['r'].mean():+.3f} {np.median(x['d']):.1f}")
