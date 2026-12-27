src=open('nagy.py').read().split("print('\\nFO PROBA")[0]
src=src.replace("for m in NEW+CO:","for m in CO:").replace("for m in['GOLD','BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX','EUR']","for m in['BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX']")
src=src.replace("busy={0:-1,1:-1}","busy={0:-1,1:-1,2:-1}").replace("s=1 if body[i]>0 else -1;k=1 if turn.get(i)==s else 0\n                if busy[k]>i:continue\n                e=O[i+1];r,z=trade(T,O,H,L,C,i+1,e,s,e-s*2*A[i],2.,e*cost/100,0)\n                if np.isfinite(r):Z.append((grp,m,sh,lim,k,T[i],s,r));busy[k]=z","s=1 if body[i]>0 else -1\n                for k in((1 if turn.get(i)==s else 0),2):\n                    if busy[k]>i:continue\n                    e=O[i+1];r,z=trade(T,O,H,L,C,i+1,e,s,e-s*2*A[i],2.,e*cost/100,0)\n                    if np.isfinite(r):Z.append((grp,m,sh,lim,k,T[i],s,r,(z-i)*4/24,2*A[i]/e));busy[k]=z")
src=src.replace("'g m sh lim k t s r'","'g m sh lim k t s r days dist'")
exec(src)
Z=Z[Z.lim==1.6]
for k,n in((0,'CHoCH nelkuliek'),(2,'MINDEN nagy gyertya')):
    for sh in range(4):print(n,'eltolas',sh,q(Z[(Z.k==k)&(Z.sh==sh)]))
a=Z[(Z.k==2)&(Z.sh==0)].copy();a['y']=pd.to_datetime(a.t,unit='s').dt.year
print({m:(len(d),round(d.r.mean()*1000)) for m,d in a.groupby('m')});print({y:(len(d),round(d.r.mean()*1000)) for y,d in a.groupby('y')})
print('tartas nap, median',a.days.median(),'atlag',a.days.mean())
b=a.copy();b['r']=b.r-np.where(b.s>0,.2/365*b.days/b.dist,0);print('CFD-finanszirozassal (vetel evi 20%)',q(b))
u=a[a.t>=pd.Timestamp('2023-01-01').timestamp()];print('2023-tol',q(u))
a[a.m.isin(['BTC'])&(a.t>=pd.Timestamp('2020-02-01').timestamp())][['t','s','r']].to_csv('/tmp/btc_ref.csv',index=False)
