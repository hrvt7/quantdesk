import json,glob,numpy as np,pandas as pd
KIT='donchian turtle55 inside_bar momentum squeeze flag day_range orb'.split();TR='ema_cross macd_cross'.split();VH='ema_pullback fib_pullback'.split();ALL=KIT+TR+VH;M15=['day_range','orb','flag'];NM={900:'15p',3600:'1ó',14400:'4ó'}
D=[]
for s in NM:
    d=pd.DataFrame(sum([json.load(open(f)) for f in glob.glob(f'/tmp/ej_{s}_*.json')],[]),columns='k t s n r c tx'.split()).drop_duplicates(['k','t']);d['sec']=s;D.append(d[d.k.isin(M15 if s==900 else ALL)])
d=pd.concat(D).sort_values('t').reset_index(drop=True);d['id']=d.k+'|'+d.sec.map(NM);d['end']=d.tx+d.sec
ids=[i for i,n in d.id.value_counts().items() if n>=60];t=d.t.values;V=np.zeros((len(d),len(ids)),np.int8)
for j,i in enumerate(ids):
    g=d[d.id==i];gt,ge,gs=g.t.values,g.end.values,g.s.values;p=np.searchsorted(gt,t,side='right')-1
    # the latest signal of that rule known at t; a signal of the same moment counts too
    ok=p>=0;v=np.where(ok&(ge[np.maximum(p,0)]>t),gs[np.maximum(p,0)],0);V[:,j]=np.where(d.id.values==i,0,v)
same=(V==d.s.values[:,None]).sum(1);opp=(V==-d.s.values[:,None]).sum(1);d['a']=same;d['b']=opp
h=pd.to_datetime(d.t,unit='s',utc=True).dt.tz_convert('Europe/Vienna');d['day']=h.dt.date;d['nap']=(h.dt.hour>=8)&(h.dt.hour<22);d['R']=d.r-np.where(d.nap,.35,.70)/3600*d.c;half=pd.Timestamp('2018-02-01').timestamp()
def chain(g):
    keep=[];free={}
    for i,a,e in zip(g.id.values,g.t.values,g.end.values):
        ok=a>=free.get(i,0);keep.append(ok)
        if ok: free[i]=e
    return g[keep]
def st(g,n):
    if len(g)<2: return dict(mi=n,n=len(g))
    q=g.groupby('day').R.sum();o=g.t<half
    return dict(mi=n,n=len(g),win=round(100*(g.R>0).mean()),R=round(g.R.mean(),3),t=round(q.mean()/q.std()*len(q)**.5,1),f1=round(g.R[o].mean(),3),f2=round(g.R[~o].mean(),3),r22=round(g.R[g.t>=1640995200].mean(),3))
F={'V0':lambda x:x.a>=0,'V1':lambda x:x.b==0,'V2':lambda x:(x.b==0)&(x.a>=1),'V3':lambda x:(x.b==0)&(x.a>=2),'V4':lambda x:(x.b==0)&(x.a>=3),'X':lambda x:x.b>=1,'X3':lambda x:x.b>=3}
if __name__=='__main__':
    n=d[d.nap];pd.set_option('display.width',220);pd.set_option('display.max_rows',400);print('szavazok',len(ids),ids)
    print('\nMINDEN ALAPSZABALY EGYUTT');T=[st(chain(n[f(n)]),k) for k,f in F.items()];print(pd.DataFrame(T).to_string(index=False))
    for s in(900,3600,14400): print('\n',NM[s]);m=n[n.sec==s];print(pd.DataFrame([st(chain(m[f(m)]),k) for k,f in F.items()]).to_string(index=False))
    a=chain(n[F['V1'](n)]);b=chain(n[F['X'](n)]);A=a.groupby('day').R.agg(['sum','count']);B=b.groupby('day').R.agg(['sum','count']);ma,mb=a.R.mean(),b.R.mean()
    z=((A['sum']-ma*A['count']).reindex(A.index.union(B.index)).fillna(0)/len(a)-(B['sum']-mb*B['count']).reindex(A.index.union(B.index)).fillna(0)/len(b));print('\nVETO kulonbseg',round(ma-mb,3),'t',round((ma-mb)/np.sqrt((z**2).sum()),1))
    rows=[]
    for i in sorted(set(n.id)):
        m=n[n.id==i];base=None
        for k,f in F.items():
            r=st(chain(m[f(m)]),k);r['szabaly']=i;base=r.get('R') if k=='V0' else base;r['alap']=base;rows.append(r)
    P=[]
    for i in('inside_bar|1ó','inside_bar|4ó'):
        w=np.where((d.id==i)&d.nap)[0];base=st(chain(d.iloc[w]),'V0')
        for j,o in enumerate(ids):
            q=w[V[w,j]==d.s.values[w]]
            if o!=i and len(q)>=40: r=st(chain(d.iloc[q]),'+'+o);r['szabaly']=i;r['alap']=base['R'];P.append(r)
    R=pd.DataFrame(rows);P=pd.DataFrame(P);print('\nSZABALYONKENT');print(R[R.n>=30][['szabaly','mi','n','win','R','t','f1','f2','r22']].to_string(index=False));print('\nBELSO GYERTYA + MAS');print(P.sort_values('R',ascending=False)[['szabaly','mi','n','win','R','t','f1','f2','r22','alap']].to_string(index=False))
    Q=pd.concat([R[~R.mi.isin(['V0','X','X3'])],P]);ok=Q[(Q.R>.05)&(Q.n>=100)&(Q.f1>0)&(Q.f2>0)&(Q.R>Q.alap)].sort_values('t',ascending=False);print('\nATMENT',len(ok[ok.t>=3.5]),'/',len(Q));print('legjobbak');print(ok[['szabaly','mi','n','win','R','t','f1','f2','r22','alap']].head(14).to_string(index=False))
