import json,re
h=open('index.html').read();i=h.index('const D=')+8;D,_=json.JSONDecoder().raw_decode(h[i:])
U=json.load(open('uj.json'));P=dict(donchian=(1,1),ema_pullback=(0,1),macd_cross=(1,0),ema_chase=(1,1))
out={}
for r in D:
  o=r['a'];o['w']=r['m'].lower()
  if r['k']=='flag':o['pole']=1
  out[r['k']]=o
W=dict(donchian='arany, 4 órás',ema_pullback='arany, 4 órás',macd_cross='arany, 1 órás',ema_chase='arany, 15 perces')
for k,(s,n) in P.items():
  o=U[k][s][n];sell=o['s']<0;up=-1 if sell else 1;E=o['i'];c=o['c']
  if k=='donchian':o['m']=[[4,o['x'],1,'20 gyertya mélypontja' if sell else '20 gyertya csúcsa','s',-up*(-18) if False else (18 if sell else -18)],[E,o['x'],2,('alatta' if sell else 'fölötte')+' zár: belépő','e',46 if sell else -46]]
  if k=='ema_pullback':
    a=E-3;o['m']=[[a,o['av'][1][1][a],1,'20-as az 50-es '+('alatt' if sell else 'fölött'),'m',-30 if sell else 30],[E,c[E][1] if sell else c[E][2],2,'érinti a 20-ast, visszazár','e',-26 if sell else 26]];o['o']=[[E,o['av'][0][1][E]]]
  if k=='ema_chase':o['m']=[[o['cr'],o['av'][1][1][o['cr']],1,'friss kereszteződés','m',-40 if sell else 40],[E,o['en'],2,'messze elszaladt: belépő','e',30 if sell else -30]];o['o']=[[o['cr'],o['av'][1][1][o['cr']]]]
  if k=='macd_cross':o['m']=[[E-14,o['av'][0][1][E-14],1,'az ár a 200-as átlag '+('alatt' if sell else 'fölött'),'m',-20 if sell else 20],[E,o['en'],3,'belépő','e',26 if sell else -26]]
  o['w']=W[k];out[k]=o
for o in out.values():
  o.pop('x',None)
json.dump(out,open('/home/claude/quantdesk/app/naplo/mintak.json','w'),ensure_ascii=False,separators=(',',':'))
print({k:(o['w'],o['day'],len(o['c']),o['s']) for k,o in out.items()})
