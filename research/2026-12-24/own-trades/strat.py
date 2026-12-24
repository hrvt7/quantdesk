import json,collections,statistics as st
X=json.load(open('features.json'));X=X if isinstance(X,list) else list(X.values())
C=[x for x in X if not x['open'] and x['r'] is not None]
f=lambda a:f"{len(a):4d} {sum(x['r'] for x in a)*1000:9.0f}"
print('all',f(C),'no cost data',sum(x.get('cost') is None for x in C))
ok=lambda x:(x.get('cost') or 0)<=.2
g=collections.defaultdict(list)
for x in C:g[x['s']].append(x)
print('strategy | all | kept<=20% | dropped | avg cost R')
for s,a in sorted(g.items(),key=lambda q:sum(x['r'] for x in q[1])):
  k=[x for x in a if ok(x)];d=[x for x in a if not ok(x)];print(f"{s:15s}",f(a),'|',f(k),'|',f(d),'|',round(st.mean((x.get('cost') or 0) for x in a),3), 'gross',round(sum(x['r']+(x.get('cost') or 0) for x in a)*1000))
print('kept',f([x for x in C if ok(x)]))
g=collections.defaultdict(list)
for x in C:g[x['sym']].append(x)
for s,a in sorted(g.items(),key=lambda q:sum(x['r'] for x in q[1])):print(s,f(a),'|',f([x for x in a if ok(x)]))
def first(sel,key):
  o={}
  for x in sorted(X,key=lambda x:x['t0']):
    if sel(x):o.setdefault(key(x),x)
  return list(o.values())
G5={('flag','1h'),('turtle55','1h'),('early_range','15m'),('day_range','15m'),('orb','15m')}
for n,sel,key in [('one a day, all markets',lambda x:1,lambda x:x['day']),('one a day per market',lambda x:1,lambda x:(x['day'],x['sym'])),('one a day per market, cost<=20%',ok,lambda x:(x['day'],x['sym'])),('gold only one a day',lambda x:x['sym']=='GOLD',lambda x:x['day']),('our 5 gold rules, one a day',lambda x:x['sym']=='GOLD' and (x['s'],x['tf']) in G5,lambda x:x['day']),('our 5 gold rules all',lambda x:x['sym']=='GOLD' and (x['s'],x['tf']) in G5,lambda x:id(x))]:
  a=first(sel,key);c=[x for x in a if not x['open']];print('\n'+n,'closed',f(c),'won',sum(x['r']>0 for x in c),'open',len(a)-len(c))
  if len(a)<20:
    for x in a:print('  ',x['day'],x['sym'],x['s'],x['tf'],'long' if x['side']>0 else 'short',x['r'] if not x['open'] else 'open')
