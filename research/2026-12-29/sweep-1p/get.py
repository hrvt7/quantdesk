import json,urllib.request as u,time,datetime as d,pickle
from concurrent.futures import ThreadPoolExecutor
a=int(d.datetime(2025,4,9,10,tzinfo=d.timezone.utc).timestamp()*1000);z=int(d.datetime(2026,12,27,23,tzinfo=d.timezone.utc).timestamp()*1000)
st=300*60000
def g(e):
  for k in range(12):
    try:
      r=json.load(u.urlopen(u.Request(f'https://www.okx.com/api/v5/market/history-candles?instId=XAU-USDT-SWAP&bar=1m&limit=300&after={e}',headers={'User-Agent':'Mozilla/5.0'}),timeout=20))
      if r['code']=='0':time.sleep(.35);return [[int(c[0])]+[float(x) for x in c[1:5]] for c in r['data']]
    except Exception:pass
    time.sleep(1+k)
  return None
E_=list(range(z,a,-st))
with ThreadPoolExecutor(6) as p:R=list(p.map(g,E_))
print(len(E_),'failed',sum(r is None for r in R));q={c[0]:c for r in R if r for c in r};pickle.dump(sorted(q.values()),open('/tmp/x1m.pkl','wb'));print(len(q),d.datetime.fromtimestamp(min(q)/1000),len(R[0]))
