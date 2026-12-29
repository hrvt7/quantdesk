import io,zipfile,urllib.request as u,datetime as d,os,time,sys
import pandas as pd
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
def day(x):
  s=x.isoformat();o=f'/tmp/okx/{s}.pkl'
  if os.path.exists(o):return 0
  url=f'https://static.okx.com/cdn/okex/traderecords/trades/daily/{s.replace("-","")}/XAU-USDT-SWAP-trades-{s}.zip'
  for k in range(4):
    try:b=u.urlopen(u.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=90).read();break
    except Exception as e:
      if '404' in str(e):return s+' 404'
      time.sleep(2)
  else:return s+' ERR'
  z=zipfile.ZipFile(io.BytesIO(b));t=pd.read_csv(z.open(z.namelist()[0]),encoding='latin1')
  t.columns=[c.split('/')[0].strip() for c in t.columns]
  if x==d.date(2026,12,28):print(t.head(3).to_string())
  ts=[c for c in t.columns if 'time' in c.lower() or c=='ts'][0];sz=[c for c in t.columns if c in('size','sz')][0];px=[c for c in t.columns if c in('price','px')][0]
  t=t.sort_values(ts,kind='stable');m=t[ts]//60000;g=t.groupby(m)
  r=g[px].agg(['first','max','min','last']);r.columns=list('ohlc')
  r['b']=t[sz].where(t.side.str.lower()=='buy',0).groupby(m).sum();r['s']=t[sz].where(t.side.str.lower()=='sell',0).groupby(m).sum()
  r.to_pickle(o);return 0
if __name__=='__main__':
  a=d.date(2025,4,9);L=[a+d.timedelta(i) for i in range((d.date(2026,12,28)-a).days+1)][::-1]
  print(day(L[0]))
  with ProcessPoolExecutor(6) as p:R=[r for r in p.map(day,L) if r]
  print(len(L),'missing',R[:20],len(R))
