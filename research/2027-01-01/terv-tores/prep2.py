import json,glob,pickle,urllib.request as u,pandas as pd,time
def save(k,d):
    d=d.dropna(); open(f'/tmp/bt/{k}.json','w').write(json.dumps([[int(t),o,h,l,c] for t,o,h,l,c in zip(d.index.astype('datetime64[s]').astype('int64'),d.o,d.h,d.l,d.c)])); print(k,len(d),d.index[0],d.index[-1],flush=True)
for s in('BTC','ETH'):
    x=pd.concat([pickle.load(open(f,'rb')) for f in sorted(glob.glob(f'/tmp/bn/{s}USDT-*.pkl'))]); t=x.t.astype('int64'); t=t//1000 if t.iloc[0]>1e11 else t; x.index=pd.to_datetime(t,unit='s')
    save(s,x.resample('1h').agg(dict(o='first',h='max',l='min',c='last')))
Y={'EURUSD':'EURUSD=X','GBPUSD':'GBPUSD=X','USDJPY':'USDJPY=X','USDCHF':'USDCHF=X','USDCAD':'USDCAD=X','AUDUSD':'AUDUSD=X','NZDUSD':'NZDUSD=X','EURJPY':'EURJPY=X','GBPJPY':'GBPJPY=X','EURGBP':'EURGBP=X','i:US30':'YM=F','i:US100':'NQ=F','i:US500':'ES=F','i:DAX':'^GDAXI','i:CL':'CL=F','i:BZ':'BZ=F','i:NG':'NG=F','SILVER':'SI=F','i:XPT':'PL=F','i:XCU':'HG=F'}
for k,q in Y.items():
    try:
        d=json.load(u.urlopen(u.Request(f"https://query1.finance.yahoo.com/v8/finance/chart/{q}?interval=1h&range=730d",headers={'User-Agent':'Mozilla/5.0'}),timeout=40))['chart']['result'][0]; z=d['indicators']['quote'][0]
        x=pd.DataFrame(dict(t=d['timestamp'],o=z['open'],h=z['high'],l=z['low'],c=z['close'])).dropna(); x=x[x.t%3600==0]; x.index=pd.to_datetime(x.t,unit='s'); save(k.replace(':','_'),x)
    except Exception as e: print(k,'ERR',e)
    time.sleep(.5)
