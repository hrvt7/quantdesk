import json,glob,pickle,urllib.request as u,numpy as np,pandas as pd,time
def save(k,d):
    d=d.dropna(); open(f'/tmp/bt/{k}.json','w').write(json.dumps([[int(t),o,h,l,c] for t,o,h,l,c in zip(d.index.astype('datetime64[s]').astype('int64'),d.o,d.h,d.l,d.c)])); print(k,len(d),d.index[0],d.index[-1])
g=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')); g.index=pd.to_datetime(g.t,unit='s'); print('gold rows',len(g),g.t.diff().median())
save('GOLD',g.resample('1h').agg(dict(o='first',h='max',l='min',c='last')))
for s in('BTC','ETH'):
    fs=sorted(glob.glob(f'/tmp/bn/{s}USDT-*.pkl')); x=pickle.load(open(fs[0],'rb'))
    if s=='BTC': print(type(x), getattr(x,'columns',None) if hasattr(x,'columns') else (x.dtype if hasattr(x,'dtype') else str(x)[:200]))
