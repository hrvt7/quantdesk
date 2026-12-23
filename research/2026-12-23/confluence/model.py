import json,numpy as np,pandas as pd,lightgbm as lgb,sys
from sklearn.linear_model import Ridge
SH=len(sys.argv)>1 and sys.argv[1]=='shuffle'
M=json.load(open('conf_meta.json'));C=M['COLS'];K=M['KEYS'];F=len(C);meta={m[0]:(m[1],m[2]) for m in M['meta']}
R=np.fromfile('conf_r.bin').reshape(-1,10);X=np.fromfile('conf_x.bin',dtype=np.int8).reshape(-1,F)
T=np.fromfile('conf_t.bin').reshape(-1,9)
si=R[:,0].astype(int);sec=np.array([{'15m':900,'1h':3600,'4h':14400}[meta[i][1]] if i in meta else 0 for i in range(max(meta)+1)]);tfs=sec[si];ct=R[:,2]+tfs
sym=np.array([meta[i][0] if i in meta else '' for i in range(max(meta)+1)])
fx=np.array([len(s)==6 and s.isalpha() and s not in('SILVER',) for s in sym])[si]
g=np.sign
grp=np.stack([g(X[:,:9].sum(1)),X[:,9],X[:,11],X[:,12],X[:,13],X[:,14],g(X[:,15:].sum(1))],1).astype(int)
Y=pd.to_datetime(ct,unit='s').year.values
def cl(r,t):
    n=len(r)
    if n<2:return n,np.nan,np.nan
    m=r.mean();s=pd.Series(r-m).groupby((t//86400).astype(int)).sum();return n,m,m/(np.sqrt((s**2).sum())/n)
def rep(name,d):
    if len(d)<5:print(name,'n',len(d));return
    r,t=d.r.values,d.t.values;n,m,tt=cl(r,t);mid=(t.min()+t.max())/2
    mo=pd.Series(r).groupby(pd.to_datetime(t,unit='s').strftime('%Y-%m')).sum();eq=np.cumsum(r);dd=(np.maximum.accumulate(eq)-eq).max()
    print(f"{name:26s} n={n:6d} nyerő {100*(r>0).mean():3.0f}% átlag {m:+.3f} t {tt:6.2f} félidők {r[t<mid].mean():+.3f}/{r[t>=mid].mean():+.3f} díj előtt {d.g.mean():+.3f} | hónap + {int((mo>0).sum())}/{len(mo)} legrosszabb {mo.min():+.1f}R össz {r.sum():+.0f}R visszaesés {dd:.0f}R")
def cap(d,k):
    d=d.sort_values(['t','q'],ascending=[True,False]);day=pd.to_datetime(d.t,unit='s',utc=True).dt.tz_convert('Europe/Vienna').dt.date.values;c={};op={};keep=[]
    for i,(dd,s,t,e) in enumerate(zip(day,sym[d.si.values],d.t.values,d.te.values)):
        if c.get(dd,0)>=k or op.get(s,0)>t:continue
        c[dd]=c.get(dd,0)+1;op[s]=e;keep.append(i)
    return d.iloc[keep]
def full(name,d,more=True):
    rep(name,d);rep(name+' napi max 2',cap(d,2));rep(name+' napi max 1',cap(d,1))
    if more:
        for tf in(900,3600,14400):rep(f'   {tf//60}p',d[sec[d.si.values]==tf])
        for nm,ss in(('arany',['GOLD']),('BTC',['BTC']),('ETH',['ETH']),('részvény',['NVDA','V','QQQ'])):rep('   '+nm,d[np.isin(sym[d.si.values],ss)])
        rep('   deviza',d[fx_s[d.si.values]])
fx_s=np.array([len(s)==6 for s in sym])
def trades(side,q,mask):
    out=[]
    for s in np.unique(si):
        ix=np.where((si==s)&mask)[0];b=-1
        for j in ix:
            if R[j,1]<=b:continue
            o=3 if side[j]>0 else 6;b=R[j,o+2];out.append((s,ct[j],R[j,o],R[j,o+1],q[j],ct[j]+(b-R[j,1])*tfs[j]))
    return pd.DataFrame(out,columns=['si','t','g','r','q','te'])
rng=np.random.default_rng(1);yl,ys=R[:,3].copy(),R[:,6].copy()
Tc=T[:,6];Ty=T[:,3].copy();TY=pd.to_datetime(Tc,unit='s').year.values;row=T[:,0].astype(int)
if SH:
    for s in np.unique(si):
        ix=np.where(si==s)[0];p=rng.permutation(ix);R[ix,3:9]=R[p,3:9]
    yl,ys=R[:,3].copy(),R[:,6].copy();R[:,5]=R[:,1]+20;R[:,8]=R[:,1]+20
    for s in np.unique(T[:,8]):
        ix=np.where(T[:,8]==s)[0];p=rng.permutation(ix);T[ix,3:6]=T[p,3:6]
    Ty=T[:,3].copy()
if not SH:
    print('MINDEN GYERTYA (kontroll): díj előtt',(yl.mean()+ys.mean())/2,'díj után',(R[:,4].mean()+R[:,7].mean())/2)
    sc=grp.sum(1);L=(grp>0).sum(1);S=(grp<0).sum(1)
    con=np.r_[False,(si[1:]==si[:-1])&(R[1:,1]==R[:-1,1]+1)]
    for th in(3,4,5,6):
        need=np.where(fx,th-1,th);l=L>=need;s=S>=need;pl=np.r_[False,l[:-1]]&con;ps=np.r_[False,s[:-1]]&con
        m=(l&~pl)|(s&~ps);side=np.where(l&~pl,1,-1);d=trades(side,np.maximum(L,S),m)
        full(f'P {th} pont',d,th==5)
    d0=pd.DataFrame(dict(si=T[:,8].astype(int),t=Tc,g=T[:,3],r=T[:,4],q=0.,te=T[:,7]))
    rep('stratégiák szűrő nélkül',d0)
    sg=T[:,2:3]*grp[row][:,:6];ag=(sg>0).sum(1);d0['q']=ag
    for k in range(6):rep(f'   egyetért: {k}',d0[ag==k])
    full('F1',d0[ag>=np.where(fx[row],3,4)])
hp=dict(n_estimators=300,num_leaves=15,learning_rate=.03,min_child_samples=500,verbose=-1,n_jobs=2,random_state=1)
res={'L':[],'G':[]};imp=np.zeros(F)
for tf in(900,3600,14400):
    ix=np.where(tfs==tf)[0]
    for y in(2023,2024,2025,2026):
        y0=pd.Timestamp(f'{y}-01-01').timestamp();tr=ix[ct[ix]+61*tf*1.8<y0];te=ix[Y[ix]==y]
        if len(tr)<3000 or len(te)==0:continue
        A=np.vstack([X[tr],-X[tr]]).astype(np.float32);b=np.r_[yl[tr],ys[tr]];sd=A.std(0)+1e-9
        for nm in('L','G'):
            if nm=='L':m=Ridge(alpha=1000).fit(A/sd,b);p=lambda Z:m.predict(Z/sd)
            else:m=lgb.LGBMRegressor(**hp).fit(A,b);p=m.predict;imp+=m.booster_.feature_importance('gain')
            u=p(X[te].astype(np.float32))-R[te,9];v=p(-X[te].astype(np.float32))-R[te,9]
            q=np.full(len(R),-9.);q[te]=np.maximum(u,v);side=np.ones(len(R));side[te]=np.where(u>=v,1,-1)
            res[nm].append(trades(side,q,q>.05))
for nm in res:full(nm,pd.concat(res[nm],ignore_index=True))
print('legfontosabb jelek G:',[C[i] for i in np.argsort(-imp)[:10]])
Z=np.hstack([T[:,2:3]*X[row],np.eye(len(K))[T[:,1].astype(int)]]).astype(np.float32);hp['min_child_samples']=200;o=[]
tt=sec[T[:,8].astype(int)]
for tf in(900,3600,14400):
    for y in(2023,2024,2025,2026):
        y0=pd.Timestamp(f'{y}-01-01').timestamp();tr=np.where((tt==tf)&(T[:,7]<y0))[0];te=np.where((tt==tf)&(TY==y))[0]
        if len(tr)<1000 or len(te)==0:continue
        m=lgb.LGBMRegressor(**hp).fit(Z[tr],Ty[tr]);q=m.predict(Z[te])-T[te,5];k=q>.05
        o.append(pd.DataFrame(dict(si=T[te,8].astype(int),t=Tc[te],g=T[te,3],r=T[te,4],q=q,te=T[te,7]))[k])
full('F2',pd.concat(o,ignore_index=True))
