import json,gzip,glob,pickle,numpy as np,pandas as pd
from numba import njit
def gold():
  F=[]
  for f in sorted(glob.glob('/home/claude/esteban/old/M1_XAUUSD/DAT_MT_XAUUSD_M1_*.csv')):
    d=pd.read_csv(f,header=None);d.index=pd.to_datetime(d[0]+' '+d[1],format='%Y.%m.%d %H:%M');F.append(d[[2,3,4,5]].set_axis(list('ohlc'),axis=1))
  x=np.array(pickle.load(open('/tmp/x1m.pkl','rb')))[:,:5];o=pd.DataFrame(x[:,1:],columns=list('ohlc'),index=pd.to_datetime(x[:,0].astype('int64'),unit='ms',utc=True).tz_convert('America/New_York').tz_localize(None))
  D=pd.concat(F+[o[(o.index>='2026-01-01 18:00')&(o.index<'2026-12-27')]]);h=D.index.hour;w=D.index.weekday
  return D[~((w==5)|((w==6)&(h<17))|((w==4)&(h>=17)))]
def qqq():
  r=[json.loads(l) for l in gzip.open('/mnt/user-data/uploads/projects/mt5-quant-engine/research/pmh_retest/data/QQQ_5min.jsonl.gz','rt')]
  D=pd.DataFrame(r)[['t','o','h','l','c']];D.index=pd.to_datetime(D.t,utc=True).dt.tz_convert('America/New_York').dt.tz_localize(None);D=D.drop(columns='t').astype(float)
  m=D.index.hour*60+D.index.minute;return D[(m>=240)&(m<1200)]
@njit
def sim(o,h,l,c,day,j,sd,stop,mode,dlo,dhi):
  # returns gross R, nights
  e=o[j];r=(e-stop)*sd;s=stop;half=0.;got=0.;d0=day[j];n=len(o);i=j
  tg={0:2.,1:4.,2:4.}.get(mode,0.) if False else (2. if mode==0 else 4. if mode in(1,2) else 0.)
  be=mode in(2,4,5,6);moved=False
  while i<n and day[i]-d0<4:
    if mode==5 and moved and i>j and day[i]!=day[i-1]:
      t=dlo[day[i]-1] if sd>0 else dhi[day[i]-1]
      if (t-s)*sd>0:s=t
    a=l[i] if sd>0 else h[i];b=h[i] if sd>0 else l[i]
    if (a-s)*sd<=0:
      p=s if (o[i]-s)*sd>0 or i==j else o[i]
      return got+(1-half)*(p-e)*sd/r,day[i]-d0
    if tg>0 and (b-e)*sd>=tg*r:return tg,day[i]-d0
    if mode==6 and half==0 and (b-e)*sd>=2*r:half=.5;got=1.
    if be and not moved and (b-e)*sd>=r:
      moved=True
      if (e-s)*sd>0:s=e
    i+=1
  return got+(1-half)*(c[i-1]-e)*sd/r,day[i-1]-d0
M=['F2','F4','B4','HOLD','RUN','RUNT','HALF']
for name,D,off,w0,w1,cp,cm in(('GOLD',gold(),7,180,720,.00017,.3),('QQQ',qqq(),0,570,720,.0001,0.)):
  D=D[~D.index.duplicated()].sort_index();dd=(D.index+pd.Timedelta(hours=off)).normalize();cnt=pd.Series(1,index=dd).groupby(level=0).size()
  ok=cnt[cnt>(300 if off else 60)].index;D=D[dd.isin(ok)];dd=(D.index+pd.Timedelta(hours=off)).normalize()
  day,ud=pd.factorize(dd);o,h,l,c=(D[k].values.astype(float) for k in'ohlc');mn=(D.index.hour*60+D.index.minute).values
  G=pd.DataFrame(dict(d=day,h=h,l=l,c=c)).groupby('d').agg(h=('h','max'),l=('l','min'),c=('c','last'));sma=G.c.rolling(20).mean();dlo,dhi=G.l.values,G.h.values
  st=np.searchsorted(day,np.arange(len(ud)+1));rng=np.random.default_rng(1);E={'Z':[],'S':[]}
  b5=D.resample('5min').agg({'o':'first','h':'max','l':'min','c':'last'}).dropna();T=D.index.values;B=b5.index.values;bh,bl,bc=b5.h.values,b5.l.values,b5.c.values;bm=(b5.index.hour*60+b5.index.minute).values
  bs=np.searchsorted(((b5.index+pd.Timedelta(hours=off)).normalize()).values,np.append(ud.values,np.datetime64('2100-01-01')))
  for d in range(20,len(ud)-4):
    a=np.arange(st[d],st[d+1]);lo0=480 if off else 570;w=a[(mn[a]>=lo0)&(mn[a]<720)]
    if len(w)<10:continue
    j=int(rng.choice(w));sd=int(rng.choice([-1,1]));E['Z'].append((j,sd,o[j]*(1-sd*.0015)))
    sd=1 if G.c[d-1]>sma[d-1] else -1
    X,Y=(bl,bh) if sd>0 else (-bh,-bl);C=bc*sd;sw=-1;ext=0
    for k in range(bs[d],bs[d+1]-1):
      if not w0<=bm[k]<w1 or (off and mn[st[d]]<0):continue
      if k<bs[d]+24 and off:continue
      ref=X[max(k-24,0):k].min()
      if X[k]<ref:sw=k;ext=X[k]
      if sw<0:continue
      ext=min(ext,X[k])
      if k-sw>12:sw=-1;continue
      if k==sw:continue
      p=next((q for q in range(k-3,k-25,-1) if Y[q]>max(Y[q-1],Y[q-2],Y[q+1],Y[q+2])),None)
      if p is None or C[k]<=Y[p]:continue
      j=int(np.searchsorted(T,B[k]+np.timedelta64(5,'m')))
      e=o[j];stop=ext*sd;rk=(e-stop)*sd/e
      if .0005<=rk<=.005 and day[j]==d:E['S'].append((j,sd,stop))
      break
  print(f'\n{name} {D.index[0]:%Y-%m} .. {D.index[-1]:%Y-%m}  {len(ud)} days')
  for en in'ZS':
    ev=E[en];R={};mid=len(ev)//2;rk=np.median([(o[j]-s)*sd/o[j] for j,sd,s in ev])
    print(f' entry {en}: {len(ev)} trades, median stop {rk:.2%}')
    for m,nm in enumerate(M):
      v=[]
      for j,sd,s in ev:
        g,n=sim(o,h,l,c,day,j,sd,s,m,dlo,dhi);r=(o[j]-s)*sd;v.append(g-(max(cm,cp*o[j])+.0001*o[j]*n)/r)
      R[nm]=np.array(v)
    base=max(('F2','F4'),key=lambda k:R[k].mean())
    for nm in M:
      v=R[nm];q=v-R[base];pos=np.sort(v)[::-1];top=pos[:len(v)//20].sum();run=mx=0
      for z in v:
        run=0 if z>.3 else run+1;mx=max(mx,run)
      print(f'  {nm:4} R {v.mean():+.3f} t={v.mean()/v.std()*len(v)**.5:+.1f} halves {v[:mid].mean():+.2f}/{v[mid:].mean():+.2f} win>0.3R {(v>.3).mean():.0%} zero {(abs(v)<=.3).mean():.0%} avgwin {v[v>.3].mean():.1f}R vs {base} {q.mean():+.3f} t={0 if nm==base else q.mean()/q.std()*len(q)**.5:+.1f} | top5% {top/len(v):+.2f}R/trade, rest {(v.sum()-top)/len(v):+.2f} | dry run {mx}')
