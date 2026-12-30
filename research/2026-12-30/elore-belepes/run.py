import numpy as np,pandas as pd,numba as nb,sys
d=pd.read_csv('/tmp/goldutc.csv',header=None,usecols=range(5)).to_numpy();T=d[:,0].astype(np.int64);O,H,L,C=(d[:,k].copy() for k in(1,2,3,4))
hr=pd.to_datetime(T,unit='s',utc=True).tz_convert('Europe/Vienna').hour.to_numpy();ok=(hr>=8)&(hr<22)
def ema(x,n):return pd.Series(x).ewm(span=n,adjust=False).mean().to_numpy()
@nb.njit
def sim(a,z,up,dn,at,cl,O,H,L,C,ok,d,mode,sk,tk,mb,cost):
  R=[];S=[];I=[];hit=0;got=0;free=0;n=len(a)
  for i in range(250,n-1):
    if a[i]<free or not at[i-1]>0:continue
    U,D=up[i],dn[i];e=-1;s=0;p=0.0
    if d<0:
      k=z[i]-1
      if not np.isnan(U) and cl[i]>U:s=1
      elif not np.isnan(D) and cl[i]<D:s=-1
      if s and ok[k]:e=k;p=cl[i]
      A=at[i]
    else:
      A=at[i-1];eu=U-d*A;ed=D+d*A
      for k in range(a[i],z[i]):
        if not ok[k]:continue
        if not np.isnan(U) and H[k]>=eu:s=1;p=max(O[k],eu);e=k;break
        if not np.isnan(D) and L[k]<=ed:s=-1;p=min(O[k],ed);e=k;break
    if e<0:continue
    lv=U if s>0 else D;yes=(cl[i]-lv)*s>0
    if d>=0:hit+=1;got+=yes
    base=lv if mode==2 else p;st=base-s*sk*A;tg=base+s*tk*A;rk=abs(p-st)
    if rk<=0.05*A:continue
    x=0.0;end=z[min(n-1,i+mb)]-1;k=e+(1 if d<0 else 0)
    if d>=0 and ((s>0 and L[e]<=st) or (s<0 and H[e]>=st)) and False:pass
    done=False;k=e+1
    while k<=end:
      if (L[k]<=st) if s>0 else (H[k]>=st):x=min(st,O[k]) if s>0 else max(st,O[k]);done=True;break
      if (H[k]>=tg) if s>0 else (L[k]<=tg):x=tg;done=True;break
      if mode==1 and d>=0 and k>=z[i]-1 and not yes and k==z[i]-1:x=C[k];done=True;break
      k+=1
    if not done:k=min(k,end);x=C[k]
    R.append((s*(x-p)-cost*p)/rk);S.append(a[i]);I.append(s);free=k+1
  return np.array(R),np.array(S),hit,got
def bars(sec):
  g=T//sec;a=np.flatnonzero(np.r_[True,g[1:]!=g[:-1]]);z=np.r_[a[1:],len(T)];h=np.maximum.reduceat(H,a);l=np.minimum.reduceat(L,a);c=C[z-1]
  pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);at=pd.Series(tr).rolling(14).mean().to_numpy();return a,z,h,l,c,at
def lev(k,h,l,c):
  pc=np.r_[np.nan,c[:-1]]
  if k!='macd':
    n=20 if k=='don' else 55;u=pd.Series(h).rolling(n).max().shift(1).to_numpy();w=pd.Series(l).rolling(n).min().shift(1).to_numpy();return np.where(pc<=u,u,np.nan),np.where(pc>=w,w,np.nan)
  e1,e2,e3=ema(c,12),ema(c,26),ema(c,200);m=e1-e2;s=ema(m,9);sh=lambda x:np.r_[np.nan,x[:-1]];a,b=2/13,2/27
  q=(sh(s)-(sh(e1)*(1-a)-sh(e2)*(1-b)))/(a-b);dn=sh(m)<=sh(s);return np.where(dn,np.maximum(q,sh(e3)),np.nan),np.where(~dn,np.minimum(q,sh(e3)),np.nan)
cut=pd.Timestamp('2018-01-01').timestamp();y22=pd.Timestamp('2022-01-01').timestamp()
for k,sec,sk,tk,mb in(('don',14400,1,1.5,30),('turtle',3600,2,4,100),('macd',3600,1.5,2.5,50)):
  a,z,h,l,c,at=bars(sec);u,w=lev(k,h,l,c)
  for d,mode in [(-1,0)]+[(d,m) for m in(0,1,2) for d in(0,.1,.25,.5,1)]:
    r,s,hi,go=sim(a,z,u,w,at,c,O,H,L,C,ok,float(d),mode,float(sk),float(tk),mb,.0002);s=T[s]
    q=lambda m:r[m].mean() if m.any() else np.nan
    print(f"{k:7}{'zaras' if d<0 else 'HZT'[mode]+' '+str(d):8} n={len(r):5} nyer={100*(r>0).mean():3.0f} atl={r.mean():+.3f} t={r.mean()/r.std()*len(r)**.5:+.1f} -2017={q(s<cut):+.3f} 2018-={q(s>=cut):+.3f} 2022-={q(s>=y22):+.3f} ossz22={r[s>=y22].sum():+.0f}R"+(f" zar_tul={100*go/hi:.0f}%" if hi else ''))
