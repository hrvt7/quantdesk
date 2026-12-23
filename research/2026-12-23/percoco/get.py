import urllib.request,urllib.error,zipfile,io,concurrent.futures as F
B='https://data.binance.vision/data/futures/um/'
for s in ('BTCUSDT','ETHUSDT'):
    U=[f'{B}monthly/klines/{s}/1m/{s}-1m-{y}-{m:02d}.zip' for y in range(2020,2027) for m in range(1,13) if (y,m)<=(2026,11)]+[f'{B}daily/klines/{s}/1m/{s}-1m-2026-12-{d:02d}.zip' for d in range(1,23)]
    def g(u):
        for _ in range(4):
            try:
                z=zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(u,timeout=60).read())); return [','.join(l.split(',')[:5]) for l in z.read(z.namelist()[0]).decode().splitlines() if l and l[0].isdigit()]
            except urllib.error.HTTPError as e:
                if e.code==404: return None
            except Exception: pass
    n=0
    with F.ThreadPoolExecutor(10) as x, open(f'/home/claude/m1/{s}.csv','w') as o:
        for u,r in zip(U,x.map(g,U)):
            if r is None: print('missing',u[-22:]); continue
            o.write('\n'.join(r)+'\n'); n+=len(r)
    print(s,n)
