import io,zipfile,urllib.request as u,os,sys,pandas as pd
from concurrent.futures import ThreadPoolExecutor
def one(a):
  sym,kind,tag=a;o=f'/tmp/bn/{sym}-{tag}.pkl'
  if os.path.exists(o): return 0
  url=f'https://data.binance.vision/data/spot/{kind}/klines/{sym}/5m/{sym}-5m-{tag}.zip'
  for k in range(3):
    try: b=u.urlopen(url,timeout=60).read();break
    except Exception as e:
      if '404' in str(e): return tag+' 404'
  else: return tag+' ERR'
  z=zipfile.ZipFile(io.BytesIO(b));t=pd.read_csv(z.open(z.namelist()[0]),header=None).iloc[:,[0,1,2,3,4,5,9]];t.columns=list('tohlcvb')
  t['t']=t.t.where(t.t<1e14,t.t//1000)//1000;t.to_pickle(o);return 0
J=[]
for s in('BTCUSDT','ETHUSDT'):
  J+=[(s,'monthly',f'{y}-{m:02d}') for y in range(2020,2027) for m in range(1,13)]+[(s,'daily',f'2026-12-{d:02d}') for d in range(1,32)]
with ThreadPoolExecutor(12) as p: R=[r for r in p.map(one,J) if r]
print(len(J),'hianyzik',R)
