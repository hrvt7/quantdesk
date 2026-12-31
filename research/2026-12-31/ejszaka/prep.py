import pandas as pd,numpy as np
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t')
for s in(900,3600,14400):
    g=a.groupby(a.t//s*s).agg(o=('o','first'),h=('h','max'),l=('l','min'),c=('c','last'))
    h=pd.to_datetime(g.index+s,unit='s',utc=True).tz_convert('Europe/Vienna').hour;g['n']=((h>=22)|(h<8)).astype(int);g.to_csv(f'/tmp/ej_{s}.csv',header=False);print(s,len(g),g.n.mean().round(2))
