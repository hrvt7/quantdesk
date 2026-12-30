import json,collections,numpy as np,pandas as pd
import adat as A
from datetime import datetime
A.D['240']=A.load('/tmp/gold15utc.csv',14400)
F=dict(donchian=('n4h','240'),ema_pullback=('n4h','240'),macd_cross=('n1h','60'),ema_chase=('n15','15'))
for f in('n4h','n1h','n15','n1hb'):
  d=collections.defaultdict(list)
  for r in json.load(open(f'/tmp/tan/{f}.json')):d[r['k']].append(r)
  for k,v in d.items():print(f,k,len(v),'nyert',round(sum(x['r']>0 for x in v)/len(v),3),'atlag',round(sum(x['r'] for x in v)/len(v),3),v[-1].get('geo'))
ema=lambda c,n:pd.Series(c).ewm(span=n,adjust=False).mean().to_numpy()
out={}
for k,(f,s) in F.items():
  g=A.D[s];T=g.index.to_numpy();c=g.c.to_numpy();E={n:ema(c,n) for n in(12,20,26,50,200)};ml=E[12]-E[26];sg=ema(ml,9);cand=[]
  for r in json.load(open(f'/tmp/tan/{f}.json')):
    if r['k']!=k or r['why']!='cél' or r['t']<1672531200:continue
    i=int(np.searchsorted(T,r['t']));z=int(np.searchsorted(T,r['tx']));cross=int(np.searchsorted(T,(r.get('geo')or{}).get('cross',0)))
    a=i-24 if k=='donchian' else i-26 if k=='ema_pullback' else i-30 if k=='macd_cross' else cross-14
    e=min(len(T),z+4);risk=abs(r['en']-r['stop']);seg=g.iloc[i+1:z+1]
    if z-i<4 or e-a>95 or (k=='ema_chase' and i-cross>30):continue
    mae=float(((seg.h.max()-r['en']) if r['side']<0 else (r['en']-seg.l.min()))/risk)
    if mae>.6:continue
    q=0
    if k=='ema_pullback':q=-abs(E[20][i]-E[50][i])/risk
    if k=='donchian':w=g.iloc[i-20:i];ex=w.h if r['side']>0 else w.l;q=0 if 4<int(np.argmax(ex.to_numpy()*r['side']))<15 else 1
    if k=='macd_cross':
      if ((c[i-22:i+1]-E[200][i-22:i+1])*r['side']<=0).any() or abs(c[i]-E[200][i])>2.4*risk:continue
      q=-abs(ml[i-4]-sg[i-4])/risk
    w=g.iloc[a:e];o=dict(s=r['side'],i=i-a,z=z-a,en=round(r['en'],1),st=round(r['stop'],1),tg=round(r['target'],1),b=[],l=[],c=w.round(1).values.tolist())
    o['tm']=[datetime.fromtimestamp(int(x),A.V).strftime('%H:%M' if k=='ema_chase' else '%m.%d.') for x in w.index];o['day']=datetime.fromtimestamp(int(r['t']),A.V).strftime('%Y.%m.%d.')
    R=lambda x,n=1:[round(float(v),n) for v in x[a:e]]
    if k=='donchian':lv=float((g.h if r['side']>0 else g.l).iloc[i-20:i].agg('max' if r['side']>0 else 'min'));o['l']=[[4,round(lv,1),i-a,round(lv,1)]];o['x']=round(lv,1)
    if k=='ema_pullback':o['av']=[['20',R(E[20])],['50',R(E[50])]]
    if k=='ema_chase':o['av']=[['20',R(E[20])],['50',R(E[50])]];o['cr']=cross-a
    if k=='macd_cross':o['av']=[['200',R(E[200])]];o['mc']=[R(ml,2),R(sg,2)]
    cand.append((mae+q,o))
  cand.sort(key=lambda x:x[0]);out[k]=[[x[1] for x in cand if x[1]['s']==s][:4] for s in(1,-1)];print(k,len(cand),[[x['day'] for x in y] for y in out[k]])
json.dump(out,open('uj.json','w'))
