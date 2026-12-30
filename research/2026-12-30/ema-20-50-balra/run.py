import numpy as np,pandas as pd
from numba import njit
d=pd.read_csv('/tmp/goldutc.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype(np.int64);P=[d[k].to_numpy() for k in(1,2,3,4)];N=len(t);hr=pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Vienna').hour.to_numpy()
@njit
def ex(j,en,k,lad,first,t,o,h,l,c):
  st=en-k;left=1.;got=0.;n=5 if lad else 1;q=0;i=j
  while i<len(t) and t[i]<t[j]+259200:
    if l[i]<=st:return i,got+left*((min(st,o[i])-en)/k if i>j else -1.)
    while q<n and (i>j or first):
      lv=1+.5*q if lad else 3.
      if h[i]>=en+lv*k:got+=lv/n;left-=1./n;q+=1
      else:break
    if q==n:return i,got
    i+=1
  return i-1,got+left*(c[i-1]-en)/k
@njit
def core(t,o,h,l,c,s,e,H,L,C,f,g,at,pv,hr,mode,m,lad):
  out=[];busy=-1;x=-1;away=False
  for b in range(300,len(C)-1):
    if f[b]>g[b] and f[b-1]<=g[b-1]:x=b;away=False;continue
    if f[b]<=g[b]:x=-1
    if x<0:continue
    k=m*at[b];j=-1;en=0.
    if mode==1:
      if away:
        k=m*at[b-1];lv=f[b-1]+.5*at[b-1]
        for i in range(s[b],e[b]):
          if l[i]<=lv:j=i;en=min(lv,o[i]);break
    elif mode==2:
      if C[b]-f[b]>k:j=e[b]
    elif away and L[b]<=f[b]:j=e[b]
    if L[b]>f[b]:away=True
    if j<0:
      if mode==1 and L[b]<=f[b]:x=-1
      continue
    cr=x;x=-1
    if j>=len(t) or j<=busy or hr[j]<8 or hr[j]>=22 or t[j]-t[e[b]-1]>1800:continue
    if mode!=1:en=o[j]
    if k<=0:continue
    blk=False
    for i in range(max(5,b-300),cr-5):
      if pv[i] and H[i]>en and H[i]<en+3*k:blk=True;break
    z,r=ex(j,en,k,lad,mode!=1,t,o,h,l,c);busy=z;out.append((j,r,k/abs(en),blk))
  return out
R=[]
for sec in(300,900,3600):
  for sd in(1,-1):
    o,h,l,c=P if sd>0 else(-P[0],-P[2],-P[1],-P[3]);K=t//sec;s=np.flatnonzero(np.append(True,K[1:]!=K[:-1]));e=np.append(s[1:],N)
    H=np.maximum.reduceat(h,s);L=np.minimum.reduceat(l,s);C=c[e-1];S=pd.Series;f=S(C).ewm(span=20,adjust=False).mean().to_numpy();g=S(C).ewm(span=50,adjust=False).mean().to_numpy()
    pc=np.r_[C[0],C[:-1]];at=S(np.maximum(H,pc)-np.minimum(L,pc)).rolling(14).mean().to_numpy();pv=(S(H).rolling(11,center=True).max()==H).to_numpy()
    for mode in(0,1,2):
      for m in(2.,4.):
        for lad in(1,0):
          for j,r,rk,bl in core(t,o,h,l,c,s,e,H,L,C,f,g,at,pv,hr,mode,m,lad):R.append((sec//60,mode,m,lad,sd,1970+int(t[j]/31556952),r,rk,bl))
r=pd.DataFrame(R,columns='tf mode m lad s y r rk bl'.split());r['n']=r.r-.0002/r.rk
def w(x,nm):
  if len(x)<5:return
  u=x[x.y>=2022];print(nm,'%6d netto %+.3f t %+5.2f brutto %+.3f | 09-17 %+.3f 18-26 %+.3f 22-26 %+.3f (%d) | nyer %2.0f%% stop %.2f%% vetel %+.3f eladas %+.3f'%(len(x),x.n.mean(),x.n.mean()/x.n.std()*len(x)**.5,x.r.mean(),x[x.y<2018].n.mean(),x[x.y>=2018].n.mean(),u.n.mean(),len(u),(x.n>0).mean()*100,x.rk.median()*100,x[x.s>0].n.mean(),x[x.s<0].n.mean()))
for tf in(5,15,60):
  for m in(2.,4.):
    for lad in(1,0):
      a=r[(r.tf==tf)&(r.m==m)&(r.lad==lad)];q='M%-2d %dATR %s '%(tf,m,'LADDER' if lad else '3R    ');x=a[a['mode']==0]
      w(x,q+'CLEAN mind   ');w(x[~x.bl],q+'CLEAN OPEN   ');w(x[x.bl],q+'CLEAN BLOCKED');w(a[a['mode']==1],q+'EARLY        ');w(a[a['mode']==2],q+'CHASE        ')
