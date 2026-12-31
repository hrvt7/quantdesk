import json,glob,numpy as np,pandas as pd
rows=[]
for s,n in((900,'15p'),(3600,'1ó'),(14400,'4ó')):
    d=pd.DataFrame(sum([json.load(open(f)) for f in glob.glob(f'/tmp/ej_{s}_*.json')],[]),columns='k t s n r c tx'.split()).drop_duplicates(['k','t']).sort_values('t')
    for (k,ng),g in d.groupby(['k','n']):
        keep=[];free=0
        for t,tx in zip(g.t.values,g.tx.values):
            ok=t>=free;keep.append(ok)
            if ok: free=tx+1
        g=g[keep].copy();u=.7/3600 if ng else .35/3600;g['R']=g.r-u*g.c;g['R1']=g.r-.35/3600*g.c;ts=pd.to_datetime(g.t,unit='s');half=pd.Timestamp('2018-02-01');q=g.groupby(ts.dt.date).R.sum()
        a=(ts<half).values;b=(ts>='2022').values
        rows.append(dict(k=k,tf=n,ej=ng,n=len(g),win=round(100*(g.R>0).mean()),R=g.R.mean(),t=q.mean()/q.std()*len(q)**.5 if len(q)>2 else 0,f1=g.R[a].mean(),f2=g.R[~a].mean(),r22=g.R[b].mean(),n22=int(b.sum()),olcso=g.R1.mean()))
T=pd.DataFrame(rows).round(3);T.to_csv('/tmp/ej_all.csv',index=False);E=T[T.ej==1].merge(T[T.ej==0][['k','tf','n','R']].rename(columns=dict(n='n_nap',R='R_nap')),on=['k','tf'],how='left').drop(columns='ej').sort_values('R',ascending=False)
pd.set_option('display.width',250);pd.set_option('display.max_rows',300);print(E.to_string(index=False))
a=(E.R>.05)&(E.n>=100)&(E.f1>0)&(E.f2>0);print('\nATMENT',E[a&(E.t>=3.5)][['k','tf']].values.tolist());print('LABORBA',E[a&(E.r22>0)&(E.t>=1.5)][['k','tf']].values.tolist())
for n,g in T[T.n>=100].groupby(['tf','ej']):print(n,'atlag R sulyozva',round(np.average(g.R,weights=g.n),3),'olcso dijjal',round(np.average(g.olcso,weights=g.n),3),'pluszos szabaly',(g.R>0).sum(),'/',len(g))
