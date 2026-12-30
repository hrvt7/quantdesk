import numpy as np,pandas as pd
from numba import njit
d=pd.read_csv('/tmp/goldutc.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype(np.int64);P=[d[k].to_numpy() for k in(1,2,3,4)];N=len(t)
vh=pd.to_datetime(t//900*900+900,unit='s',utc=True).tz_convert('Europe/Vienna').hour.to_numpy()
def agg(k,o,h,l,c):
  i=np.flatnonzero(np.append(True,k[1:]!=k[:-1]));e=np.append(i[1:],N);return i,e,o[i],np.maximum.reduceat(h,i),np.minimum.reduceat(l,i),c[e-1]
@njit
def ex(j,en,st,tg,t,o,h,l,c,first):
  rk=st-en;k=j
  while k<len(t) and t[k]<t[j]+86400:
    if h[k]>=st:return k,(-1. if k==j else (en-max(st,o[k]))/rk)
    if l[k]<=tg and (k>j or first):return k,(en-tg)/rk
    k+=1
  return k-1,(en-c[k-1])/rk
@njit
def core(t,o,h,l,c,s,e,O,H,L,C,ma,at,vw,dl,big,hr,mode,tgt,flt):
  out=[];busy=-1
  for b in range(30,len(C)-1):
    if hr[s[b]]<8 or hr[s[b]]>=22 or e[b]>=len(t) or e[b]<=busy or t[e[b]]-t[s[b]]>1800:continue
    if flt and not big[b]:continue
    if not(C[b]<vw[b] and C[b]<ma[b] and ma[b]<ma[b-4]):continue
    a=at[b];j=-1
    if mode==0:
      for k in range(s[b+1],e[b+1]):
        if h[k]>=ma[b]:j=k;en=max(ma[b],o[k]);break
    elif mode==1:
      if H[b]>=ma[b] and C[b]<O[b]:j=e[b];en=o[j]
    elif ma[b]-C[b]>1.5*a:j=e[b];en=o[j]
    if j<0:continue
    st=en+1.5*a;tg=en-3*a
    if tgt==1:
      tg=dl[b]
      if en-tg<1.5*a:continue
    x,r=ex(j,en,st,tg,t,o,h,l,c,mode!=0);busy=x;out.append((j,r,1.5*a/abs(en),(en-tg)/(1.5*a)))
  return out
R=[]
for sd in(-1,1):
  o,h,l,c=P if sd<0 else(-P[0],-P[2],-P[1],-P[3])
  s,e,O,H,L,C=agg(t//900,o,h,l,c);S=pd.Series
  ma=S(C).rolling(20).mean().to_numpy();pc=np.r_[C[0],C[:-1]];tr=np.maximum(H,pc)-np.minimum(L,pc);at=S(tr).rolling(14).mean().to_numpy()
  day=t[s]//86400;g=S((H+L+C)/3).groupby(day);vw=(g.cumsum()/(g.cumcount()+1)).to_numpy();dl=S(L).groupby(day).cummin().to_numpy()
  big=np.ones(len(s),bool)
  for sec in(3600,14400):
    a=agg(t//sec,o,h,l,c);em=S(a[5]).ewm(span=50,adjust=False).mean();dn=(em<em.shift(5)).to_numpy();end=t[a[0]]//sec*sec+sec
    k=np.searchsorted(end,t[s]//900*900+900,'right')-1;big&=(k>=0)&dn[np.maximum(k,0)]
  for m in(0,1,2):
    for tg in(0,1):
      for f in(0,1):
        for j,r,rk,rr in core(t,o,h,l,c,s,e,O,H,L,C,ma,at,vw,dl,big,vh,m,tg,f):R.append((m,tg,f,sd,1970+int(t[j]/31556952),r,rk,rr))
r=pd.DataFrame(R,columns='m tg f s y r rk rr'.split());r['n']=r.r-.0002/r.rk;r.to_pickle('/tmp/ma20.pkl')
for m,nm in enumerate(('LIMIT','CLOSE','CHASE')):
  for tg in(0,1):
    for f in(0,1):
      for sd in(0,-1,1):
        x=r[(r.m==m)&(r.tg==tg)&(r.f==f)&((r.s==sd)|(sd==0))];u=x[x.y>=2022]
        print(nm,'2R ' if tg==0 else 'DAY','BIG ' if f else 'NONE',{0:'mind  ',-1:'eladas',1:'vetel '}[sd],'%6d netto %+.3f t %+6.2f brutto %+.3f | 09-17 %+.3f 18-26 %+.3f 22-26 %+.3f | %2.0f%% cel %.1fR stop %.3f%%'%(len(x),x.n.mean(),x.n.mean()/x.n.std()*len(x)**.5,x.r.mean(),x[x.y<2018].n.mean(),x[x.y>=2018].n.mean(),u.n.mean(),(x.r>0).mean()*100,x.rr.median(),x.rk.median()*100))
