import json,numpy as np,pandas as pd
from datetime import datetime,timezone
from zoneinfo import ZoneInfo
V=ZoneInfo('Europe/Vienna')
def load(f,s):
  d=pd.read_csv(f,header=None).iloc[:,:5];d.columns=list('tohlc');g=d.groupby(d.t//s*s).agg(o=('o','first'),h=('h','max'),l=('l','min'),c=('c','last'));return g
D={'15':load('/tmp/gold15utc.csv',900),'60':load('/tmp/gold15utc.csv',3600),'b':load('/tmp/tan/btc4h.csv',14400)}
SRC=dict(day_range='15',early_range='15',orb='15',rsi_div='15',double_top='15',turtle55='60',flag='60',pd_sweep='b')
PRE=dict(day_range=2,early_range=2,orb=22,rsi_div=8,double_top=8,turtle55=3,flag=8,pd_sweep=3)
def rsi(c,n=14):
  d=np.diff(c,prepend=c[0]);u=pd.Series(np.maximum(d,0)).ewm(alpha=1/n,adjust=False).mean();w=pd.Series(np.maximum(-d,0)).ewm(alpha=1/n,adjust=False).mean();return (100-100/(1+u/w.replace(0,1e-9))).to_numpy()
R=json.load(open('/tmp/tan/all.js'))
def ex(r):
  k=r['k'];g=D[SRC[k]];T=g.index.to_numpy();geo=r['geo'] or {};ts=[x[0] for x in geo.get('boxes',[])]+[x[0] for x in geo.get('lines',[])]
  i=int(np.searchsorted(T,r['t']));a=min([int(np.searchsorted(T,q)) for q in ts]+[i])-PRE[k];z=int(np.searchsorted(T,r['tx']))
  n=z-a;e=min(len(T),z+max(3,n//14));w=g.iloc[a:e];ix=lambda q:int(np.searchsorted(T,q))-a
  risk=abs(r['en']-r['stop']);seg=g.iloc[i+1:z+1];mae=float(((seg.h.max()-r['en']) if r['side']<0 else (r['en']-seg.l.min()))/risk)
  o=dict(k=k,s=r['side'],i=i-a,z=z-a,en=r['en'],st=r['stop'],tg=r['target'],b=[[ix(x[0]),ix(x[1]),x[2],x[3]] for x in geo.get('boxes',[])],l=[[ix(x[0]),x[1],ix(x[2]),x[3]] for x in geo.get('lines',[])],c=w.round(1).values.tolist(),mae=mae,t=r['t'])
  o['tm']=[datetime.fromtimestamp(int(q),V).strftime('%H:%M') for q in w.index];o['day']=datetime.fromtimestamp(int(r['t']),V).strftime('%Y.%m.%d.')
  if k=='rsi_div':o['rsi']=[round(float(x),1) for x in rsi(g.c.to_numpy()[max(0,a-400):e])[-(e-a):]]
  return o
if __name__=='__main__':
  out={}
  for k in SRC:
    c=[]
    for r in R:
      if r['k']!=k or r['why']!='cél' or r['t']<1735689600-(3.2e7 if k=='pd_sweep' else 0):continue
      o=ex(r);n=len(o['c'])
      if n<=100 and o['mae']<.55 and o['z']-o['i']>=5:c.append((o['mae']+abs(n-65)/90-.0*r['t'],o))
    c.sort(key=lambda x:x[0]);out[k]=[[x[1] for x in c if x[1]['s']==s][:9 if k=='rsi_div' else 4] for s in(1,-1)];print(k,len(c))
  json.dump(out,open('jeloltek.json','w'))
