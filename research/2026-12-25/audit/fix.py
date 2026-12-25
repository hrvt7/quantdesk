import numpy as np, pandas as pd, io, contextlib
D='/mnt/user-data/uploads/projects/mt5-quant-engine/research/'
def rd(f):
    d=pd.read_csv(D+f); d['time']=pd.to_datetime(d.time,utc=True); return d.set_index('time').sort_index()
def wrong(ix):   # US already/still on summer time while Europe is not
    ny=ix.tz_localize(None).tz_localize('UTC').tz_convert('America/New_York'); bl=ix.tz_convert('Europe/Berlin')
    return np.array([(t.utcoffset().total_seconds()==-4*3600) and (b.utcoffset().total_seconds()==3600) for t,b in zip(ny,bl)])
for n,f in(('M15',None),('H1','gold_entries/data/XAUUSD_H1.csv')):
    if f: d=rd(f)
    else:
        a,b=rd('gold_entries/data/XAUUSD_M15.csv'),rd('ideas_dec22/XAUUSD_M15.csv'); d=pd.concat([a,b[~b.index.isin(a.index)]]).sort_index()
    w=wrong(d.index); ix=d.index.to_series(); ix[w]=ix[w]+pd.Timedelta(hours=1); d2=d.copy(); d2.index=pd.DatetimeIndex(ix); d2=d2[~d2.index.duplicated()].sort_index()
    print(n,len(d),'bars moved',int(w.sum()),f'{w.mean()*100:.1f}%','lost to overlaps',len(d)-len(d2)); d2.index.name='time'; d2.to_csv(f'{n}_fixed.csv')
    for y,g in d2.groupby(d2.index.year):
        q=g.index.to_series(); gap=(q.shift(-1)-q).dt.total_seconds()/60; k=gap[(gap>45)&(gap<200)]; t=k.index.tz_convert('America/New_York'); c=pd.Series(t.strftime('%H:%M')+' +'+k.astype(int).astype(str).values).value_counts().head(3); print('  ',y,dict(c))
