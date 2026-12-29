import glob,numpy as np,pandas as pd
m=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob('/tmp/okx/*.pkl'))]);m=m.groupby(level=0).agg({'o':'first','h':'max','l':'min','c':'last','b':'sum','s':'sum'})
ix=np.arange(m.index[0],m.index[-1]+1);tr=pd.Series(1,index=m.index).reindex(ix).fillna(0)
m=m.reindex(ix);m['c']=m.c.ffill()
for k in 'ohl':m[k]=m[k].fillna(m.c)
m[['b','s']]=m[['b','s']].fillna(0);m['n']=tr
m.index=pd.to_datetime(m.index*60,unit='s',utc=True).tz_convert('Europe/Vienna')
# UTC-aligned 15m ATR, closed bars only
q=m.resample('15min').agg({'h':'max','l':'min','c':'last'});pc=q.c.shift();atr=pd.concat([q.h-q.l,(q.h-pc).abs(),(q.l-pc).abs()],axis=1).max(axis=1).rolling(14).mean()
f=m.resample('5min').agg({'o':'first','h':'max','l':'min','c':'last','b':'sum','s':'sum','n':'mean'})
f['atr']=atr.shift().reindex(f.index,method='ffill')   # last fully closed 15m bar
last=(f.index.minute%15==10);f.loc[last,'atr']=atr.reindex(f.index.tz_convert('UTC').floor('15min').tz_convert('Europe/Vienna')).values[last]
B=f.b.rolling(4).sum();S=f.s.rolling(4).sum();V=B+S;ch=f.c-f.o.shift(3)
wd=f.index.weekday;hr=f.index.hour;open_=~((wd>4)|((wd==4)&(hr>=23)))
Vw=V.where(open_);med=Vw.dropna().rolling(5*276,min_periods=500).median().reindex(f.index).ffill().shift()
ok=open_&(f.n.rolling(4).mean()>=.95)&(V>=.5*med)&f.atr.gt(0)
O,H,L,C=(m[k].values for k in 'ohlc');pos=m.index.get_indexer(f.index)+5
A=f.atr.values;mid=f.index[len(f)//2]
def pick(sig):
  out=[];nx=-1
  for i in np.flatnonzero(sig.values):
    if i>=nx and pos[i]+245<len(C):out.append(i);nx=i+12
  return np.array(out,int)
def fwd(idx,side,t):
  p=pos[idx];return side*(C[p+t-1]-O[p])/A[idx]
def trade(i,side,cost=.6):
  p=pos[i];e=O[p];r=1.5*A[i];st=e-side*r;tg=e+side*2*r
  for j in range(p,p+240):
    if (L[j]<=st if side>0 else H[j]>=st):x=min(st,O[j]) if side>0 else max(st,O[j]);break
    if (H[j]>=tg if side>0 else L[j]<=tg):x=tg;break
  else:x=C[p+239]
  return (side*(x-e)-cost)/r
def big(idx,side):
  p=pos[idx];return np.array([ (O[a]-L[a:a+60].min() if side<0 else H[a:a+60].max()-O[a])>=3*A[i] for a,i in zip(p,idx)])
t1=lambda x:x.mean()/x.std(ddof=1)*len(x)**.5
def t2(a,b):return (a.mean()-b.mean())/(a.var(ddof=1)/len(a)+b.var(ddof=1)/len(b))**.5
print('bars',m.index[0],m.index[-1],'usable 5m',int(ok.sum()),'median ATR',round(np.nanmedian(A),2))
T=f.index
for side,nm in((-1,'SHORT'),(1,'LONG')):
  R=(B/S if side<0 else S/B).replace(np.inf,99)
  for X in(2,3):
   for Dk in(0,.5):
    for hh in('all','8-22'):
     hm=np.ones(len(f),bool) if hh=='all' else (hr>=8)&(hr<22)
     pc_=(side*ch>0)&(side*ch>=Dk*f.atr)
     s=pick(ok&hm&pc_&(R>=X));b=pick(ok&hm&pc_&(R<1))
     r=np.array([trade(i,side) for i in s]);r0=np.array([trade(i,side,0) for i in s]);h1=T[s]<mid
     a60,b60=fwd(s,side,60),fwd(b,side,60);bh=T[b]<mid
     print(nm,f'X{X} D{Dk} {hh:4} n={len(s):4}','move15/30/60/120',*[f'{fwd(s,side,t).mean():+.2f}({fwd(b,side,t).mean():+.2f})' for t in(15,30,60,120)],
      f'| diff60 t={t2(a60,b60):+.1f} halves {a60[h1].mean()-b60[bh].mean():+.2f}/{a60[~h1].mean()-b60[~bh].mean():+.2f}',f'| big {big(s,side).mean():.0%} vs {big(b,side).mean():.0%}',
      f'| R {r.mean():+.3f} t={t1(r):+.1f} halves {r[h1].mean():+.2f}/{r[~h1].mean():+.2f} win {(r>0).mean():.0%} nofee {r0.mean():+.3f}')
