import json,numpy as np
from numba import njit
def load(f): return np.loadtxt(f,delimiter=',',usecols=range(5))
m=load('/tmp/gold15utc.csv');T=m[:,0].astype(np.int64);O,H,L,C=m[:,1:].T
h=load('/tmp/ej_3600.csv');HT=h[:,0].astype(np.int64);HO,HH,HL,HC=h[:,1:].T
def piv(x):
  n=len(x);ok=np.zeros(n,bool)
  for i in range(3,n-3): ok[i]=x[i]>=x[i-3:i].max() and x[i]>x[i+1:i+4].max()
  return ok
PH,PL=piv(HH),piv(-HL)
def lastp(x,ok):
  out=np.full(len(x),np.nan);cur=np.nan
  for i in range(len(x)):
    if i>=3 and ok[i-3]: cur=x[i-3]
    out[i]=cur
  return out
LH,LLo=lastp(HH,PH),lastp(HL,PL)
# reversal known at the close of the hour: index of 15m bar from which it can be acted on
hi=np.searchsorted(T,HT+3600); 
revS=np.zeros(len(T)+1,bool);revL=np.zeros(len(T)+1,bool)
for i in range(len(HT)):
  if HC[i]>LH[i]: revS[min(hi[i],len(T))]=True
  if HC[i]<LLo[i]: revL[min(hi[i],len(T))]=True
def steps(k,side,en,R):     # turning areas before hour k
  a=max(0,k-500);p=np.sort(np.r_[HH[a:k-3][PH[a:k-3]],HL[a:k-3][PL[a:k-3]]]);z=[]
  for x in p:
    if z and x-z[-1][0]<=.0025*en: z[-1][1]=x;z[-1][2]+=1
    else: z.append([x,x,1])
  w=sorted(side*((v[0] if side>0 else v[1])-en)/R for v in z if v[2]>=2);out=[]
  for x in w:
    if x>=.6 and (not out or x-out[-1]>=.5) and len(out)<6: out.append(x)
  real=len(out)
  while len(out)<12: out.append((out[-1] if out else 0)+1)
  return np.array(out),real
@njit
def sim(T,O,H,L,C,rev,b,side,en,R,st,share,late):
  left=1.;s=0.;stop=-1.;k=0;end=T[b]+30*86400;i=b
  while i<len(T) and T[i]<end:
    if side>0: o,hh,ll=(O[i]-en)/R,(H[i]-en)/R,(L[i]-en)/R
    else: o,hh,ll=(en-O[i])/R,(en-L[i])/R,(en-H[i])/R
    if i>b and rev[i] and k>0: return s+left*o,k,T[i],0
    if ll<=stop: return s+left*(min(stop,o) if i>b else stop),k,T[i],1
    while k<len(st) and hh>=st[k]:
      q=share[k] if k<len(share) else 0.
      s+=q*st[k];left-=q
      if late:
        if k==1: stop=0.
        elif k>1: stop=st[k-2]
      else: stop=0. if k==0 else st[k-1]
      k+=1
    i+=1
  return s+left*((C[i-1]-en)*side/R),k,T[i-1],2
V=[(np.array([.25,.25,.25]),0),(np.array([.25,.25,.25]),1),(np.array([.2,.2]),1),(np.array([0.]),1)]
want={'3600':['turtle55','flag','double_top','squeeze'],'14400':['turtle55','ema_pullback','macd_cross','donchian']}
rows=[];real=[]
for tf in want:
  sg=sum((json.load(open(f'/tmp/lz_{tf}_{p}.json')) for p in ((0,1) if tf=='3600' else (0,))),[])
  for k in want[tf]:
    busy=0
    for x in sorted((q for q in sg if q[0]==k),key=lambda q:q[1]):
      _,t,side,night,r0,en,sl,tx=x
      if night or t<busy: continue
      busy=tx;b=int(np.searchsorted(T,t));R=abs(en-sl)
      if b>=len(T) or T[b]!=t or HT[0]+510*3600>t: continue
      s,nr=steps(int(np.searchsorted(HT,t)),side,en,R);real.append(nr);c=.35/3600*en/R
      res=[r0-c];hold=[(tx-t)/3600];hit=[0]
      for sh,la in V:
        y,kk,te,why=sim(T,O,H,L,C,revL if side>0 else revS,b,side,en,R,s,sh,la);res.append(y-c);hold.append((te-t)/3600);hit.append(kk)
      rows.append((k+(' 1o' if tf=='3600' else ' 4o'),t,side,*res,*hold))
import pandas as pd
d=pd.DataFrame(rows,columns=['k','t','side']+[f'v{i}' for i in range(5)]+[f'h{i}' for i in range(5)]);d.to_pickle('/tmp/lz.pkl');mid=d.t.median()
def ct(x,t):
  g=pd.Series(x-x.mean()).groupby((t//604800).to_numpy()).sum();return x.mean()/(np.sqrt((g**2).sum())/len(x))
def dd(x): c=np.cumsum(x);return (np.maximum.accumulate(c)-c).max()
print('valodi padlo a lepcsoben, atlag',np.mean(real),'nincs:',np.mean(np.array(real)==0).round(2))
for nm,g in [('OSSZES',d)]+list(d.groupby('k')):
  g=g.sort_values('t');print(f'\n{nm} {len(g)} kotes')
  for i in range(5):
    x=g[f'v{i}'].to_numpy();e=x-g.v0.to_numpy();f=(g.t<mid).to_numpy();r=(g.t>=1640995200).to_numpy()
    print(f" {i}: {100*x.mean():+6.1f} EUR/100 kock, nyero {100*(x>0).mean():.0f}%, atl nyero {100*x[x>0].mean():.0f}, legnagyobb {100*x.max():.0f}, visszaeses {100*dd(x):.0f}, tartas median {g[f'h{i}'].median():.0f} o, t {ct(x,g.t):+.1f}"+("" if i==0 else f" | javulas {100*e.mean():+.1f} t {ct(e,g.t):+.1f} felidok {100*e[f].mean():+.1f}/{100*e[~f].mean():+.1f}")+f" | 2022 ota {100*x[r].mean():+.1f} | felidok {100*x[f].mean():+.1f}/{100*x[~f].mean():+.1f}")
