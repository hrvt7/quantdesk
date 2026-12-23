import json,numpy as np,pandas as pd,lightgbm as lgb
M=json.load(open('w_meta.json'));C=M['COLS'];F=len(C);R=np.fromfile('w_r.bin').reshape(-1,10);X=np.fromfile('w_x.bin',dtype=np.int8).reshape(-1,F)
nm=np.array([m[1] for m in M['meta']]);g_=np.array([m[3] for m in M['meta']]);si=R[:,0].astype(int);g=g_[si];t=R[:,2];sg=np.sign
G=np.stack([sg(X[:,:9].sum(1)),X[:,9],X[:,11],X[:,12],X[:,13],X[:,14],sg(X[:,15:].sum(1))],1).astype(int)
fx=np.array([len(s)==6 for s in nm])[si]&(g<2)
L=(G>0).sum(1);S=(G<0).sum(1);con=np.r_[False,(si[1:]==si[:-1])&(R[1:,1]==R[:-1,1]+1)]
base={}
for s,c in((1,4),(-1,7)):base[s]=pd.Series(np.where(g==2,R[:,c],np.nan)).groupby(t).transform('mean').values
def cl(r,t):
    n=len(r);m=r.mean();s=pd.Series(r-m).groupby(pd.to_datetime(t,unit='s').strftime('%Y-%m').values).sum();return n,m,m/(np.sqrt((s**2).sum())/n)
def rep(name,d):
    if len(d)<10:print(name,'n',len(d));return
    n,m,tt=cl(d.r.values,d.t.values);mid=(d.t.min()+d.t.max())/2;o=f"{name:30s} n={n:6d} nyerő {100*(d.r>0).mean():3.0f}% átlag {m:+.3f} t {tt:5.2f} félidők {d.r[d.t<mid].mean():+.3f}/{d.r[d.t>=mid].mean():+.3f} díj előtt {d.g.mean():+.3f}"
    if d.x.notna().all():
        _,mx,tx=cl(d.x.values,d.t.values);o+=f" | többlet {mx:+.3f} t {tx:.2f} félidők {d.x[d.t<mid].mean():+.3f}/{d.x[d.t>=mid].mean():+.3f}"
    mo=d.groupby(pd.to_datetime(d.t,unit='s').dt.strftime('%Y-%m')).r.sum();print(o+f" | hónap + {(mo>0).sum()}/{len(mo)}")
def trades(m,side,q=None):
    o=[]
    for s in np.unique(si[m]):
        b=-1
        for j in np.where(m&(si==s))[0]:
            if R[j,1]<=b:continue
            c=3 if side[j]>0 else 6;b=R[j,c+2];o.append((s,t[j],side[j],R[j,c],R[j,c+1],R[j,c+1]-base[side[j]][j]))
    return pd.DataFrame(o,columns=['si','t','s','g','r','x'])
for gg,n in((0,'W1 4ó'),(1,'W2 napi'),(2,'W3 napi részvény')):
    k=g==gg;print(n,'minden gyertya: vétel %+.3f eladás %+.3f'%(R[k,4].mean(),R[k,7].mean()))
    for th in(5,6):
        need=np.where(fx,th-1,th);l=L>=need;s=S>=need;pl=np.r_[False,l[:-1]]&con;ps=np.r_[False,s[:-1]]&con;a=l&~pl;b=s&~ps
        d=trades(k&(a|b),np.where(a,1,-1));rep(f'{n} {th} pont',d)
        rep('   csak vétel',d[d.s>0]);rep('   csak eladás',d[d.s<0])
        if th==5 and gg<2:
            for q in('GOLD','BTC','ETH'):rep('   '+q,d[nm[d.si.values]==q])
            rep('   deviza',d[[len(z)==6 for z in nm[d.si.values]]])
    e=(L-S);print('   egyenleg → vétel díj előtti átlaga:',{int(v):round(R[k&(e==v),3].mean(),3) for v in range(-6,7) if (k&(e==v)).sum()>50})
hp=dict(n_estimators=300,num_leaves=15,learning_rate=.03,min_child_samples=500,verbose=-1,n_jobs=2,random_state=1)
Y=pd.to_datetime(t,unit='s').year.values;q=np.full(len(R),-9.);side=np.ones(len(R),int)
for y in range(2019,2027):
    tr=(g==2)&(t+130*1.45*86400<pd.Timestamp(f'{y}-01-01').timestamp());te=(g==2)&(Y==y)
    if tr.sum()<3000:continue
    m=lgb.LGBMRegressor(**hp).fit(np.vstack([X[tr],-X[tr]]).astype(np.float32),np.r_[R[tr,3],R[tr,6]]);u=m.predict(X[te].astype(np.float32))-R[te,9];v=m.predict(-X[te].astype(np.float32))-R[te,9];q[te]=np.maximum(u,v);side[te]=np.where(u>=v,1,-1)
d=trades(q>.05,side);rep('W4 tanult, részvény',d);rep('   csak vétel',d[d.s>0]);rep('   csak eladás',d[d.s<0])
