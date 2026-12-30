import numpy as np,pandas as pd
from numba import njit
d=pd.read_csv('/tmp/goldm1.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype(np.int64);P=[d[k].to_numpy() for k in(1,2,3,4)];N=len(t);q=t+7*3600
def agg(k,o,h,l,c):
  i=np.flatnonzero(np.append(True,k[1:]!=k[:-1]));e=np.append(i[1:],N)
  return i,e,o[i],np.maximum.reduceat(h,i),np.minimum.reduceat(l,i),c[e-1]
@njit
def lastpiv(h,w):  # last pivot index known after bar j closed
  n=len(h);r=np.full(n,-1);
  for j in range(1,n):
    r[j]=r[j-1];p=j-w
    if p>=w:
      ok=True
      for k in range(p-w,p+w+1):
        if k!=p and h[k]>=h[p]:ok=False;break
      if ok:r[j]=p
  return r
@njit
def before(pv,h,lo,j):  # last known pivot older than bar lo
  p=pv[j]
  while p>=lo and p>0:p=pv[p-1]
  return p
@njit
def target(en,j,hs,Hh,pvH,h,hidx):
  x=hidx[j];m=-1e18
  for k in range(hs[x],j+1):m=max(m,h[k])
  a=x-1
  while a>=0 and a>x-240:
    if Hh[a]>m:
      m=Hh[a]
      if a<=x-4 and a>=3 and m>en:
        ok=True
        for k in range(a-3,a+4):
          if k!=a and Hh[k]>=Hh[a]:ok=False;break
        if ok:return m
    a-=1
  return np.nan
@njit
def ex(j,en,st,tg,t,o,h,l,c,mk):
  rk=en-st;k=j
  while k<len(t) and t[k]<t[j]+86400:
    if l[k]<=st:return k,(-1. if (o[k]>=st or k==j) else (o[k]-st)/rk-1.)
    if h[k]>=tg and (k>j or mk):return k,(tg-en)/rk
    k+=1
  return k-1,(c[k-1]-en)/rk
@njit
def core(t,o,h,l,c,s5,e5,h5,l5,c5,i5,s15,e15,o15,h15,l15,c15,hs,Hh,hidx):
  pv1=lastpiv(h,2);pv5=lastpiv(h5,2);pv15=lastpiv(h15,2);out=[];used=-1;n=len(t)
  for b in range(10,len(c15)):
    p=pv15[b-1]
    if p<0 or p==used or c15[b]<=h15[p]:continue
    used=p;lo=p+int(np.argmin(l15[p:b+1]));z=lo
    while z>lo-6 and z>0 and c15[z]>=o15[z]:z-=1
    if c15[z]>=o15[z]:continue
    zt,zb=h15[z],l15[z];j=e15[b];lim=t[min(j,n-1)]+5*86400
    while j<n and t[j]<lim and l[j]>zt:j+=1
    if j>=n or t[j]>=lim:continue
    T=j
    # 5 minute
    L=i5[T];lw=L;x=L
    while x<len(c5) and t[s5[x]]<t[T]+8*3600:
      if l5[x]<l5[lw]:lw=x
      if c5[x]<zb:break
      r=before(pv5,h5,lw,x)
      if r>=0 and x>lw and c5[x]>h5[r] and e5[x]<n:
        k=e5[x];en=o[k];st=l5[lw];tg=target(en,k-1,hs,Hh,None,h,hidx)
        if tg-en>=en-st and en>st:
          y,R=ex(k,en,st,tg,t,o,h,l,c,True);out.append((0,k,y,R,en-st,(tg-en)/(en-st),en))
        break
      x+=1
    # 1 minute
    lw=T;j=T
    while j<n-3 and t[j]<t[T]+8*3600:
      if l[j]<l[lw]:lw=j
      if j==e5[i5[j]]-1 and c[j]<zb:break
      r=before(pv1,h,lw,j)
      if r>=0 and j>lw and c[j]>h[r]:
        m=j+1
        while m>=lw+1 and not l[m]>h[m-2]:m-=1
        if m<lw+1:break
        en=l[m];gb=h[m-2];a=max(j,m);tg=target(en,a,hs,Hh,None,h,hidx)
        if not tg>en:break
        k=a+1
        while k<n and t[k]<t[a]+7200 and l[k]>en and h[k]<tg:k+=1
        if k<n and t[k]<t[a]+7200 and l[k]<=en:
          f=min(en,o[k])
          for v,st in((1,l[lw]),(2,gb)):
            if f>st and tg-f>=f-st:
              y,R=ex(k,f,st,tg,t,o,h,l,c,False);out.append((v,k,y,R,f-st,(tg-f)/(f-st),f))
        break
      j+=1
  return out
R=[]
for sd in(1,-1):
  o,h,l,c=P if sd>0 else(-P[0],-P[2],-P[1],-P[3])
  a5=agg(q//300,o,h,l,c);a15=agg(q//900,o,h,l,c);aH=agg(q//3600,o,h,l,c);D=agg(q//86400,o,h,l,c)
  ix=lambda a:np.repeat(np.arange(len(a[0])),a[1]-a[0])
  g=(D[1]-D[0])>600;dc=pd.Series(D[5][g]);ma=dc.rolling(20).mean();up=((dc>ma)&(ma>ma.shift(1))).to_numpy();de=D[1][g]
  for v,k,y,r,rk,rr,en in core(t,o,h,l,c,a5[0],a5[1],a5[3],a5[4],a5[5],ix(a5),a15[0],a15[1],a15[2],a15[3],a15[4],a15[5],aH[0],aH[3],ix(aH)):
    w=np.searchsorted(de,k,'right')-1
    R.append((v,sd,k,y,r,rk,rr,abs(en),w>=0 and up[w],1970+int(t[k]/31556952)))
r=pd.DataFrame(R,columns='v s k x r rk rr en up y'.split()).sort_values('k')
print('koltseg irany valtozat oldal  db  atlagR   t   09-17  18-26  22-26(db) nyero cel/R stop%')
for cost in(.0002,0):
  for b in('UP','NONE'):
    for v,nm in enumerate(('M5','M1LOW','M1FVG')):
      z=r[(r.v==v)&(r.up|(b=='NONE'))];keep=[];last=-1
      for i,k,x in zip(z.index,z.k,z.x):
        if k>last:keep.append(i);last=x
      z=z.loc[keep].copy();z['n']=z.r-cost*z.en/z.rk
      for s in(0,1,-1):
        w=z[(z.s==s)|(s==0)];u=w[w.y>=2022]
        print('%.2f%%'%(cost*100),b.ljust(5),nm.ljust(6),{0:'mind',1:'vetel',-1:'eladas'}[s].ljust(6),'%5d %+.3f %+5.2f %+.3f %+.3f %+.3f(%d) %3.0f%% %.1f %.3f'%(len(w),w.n.mean(),w.n.mean()/w.n.std()*len(w)**.5,w[w.y<2018].n.mean(),w[w.y>=2018].n.mean(),u.n.mean(),len(u),(w.r>0).mean()*100,w.rr.median(),(w.rk/w.en).median()*100))
r.to_pickle('/tmp/otidosik.pkl')
