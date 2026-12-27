exec(open('bos.py').read().split("E=[];X=[]")[0])
C1=dict(SILVER=.05,BRENT=.05,EURJPY=.02,GBPJPY=.02);NEW=['SILVER','BRENT','DAX','DOW','NAS','AUDUSD','GBPUSD','USDJPY','USDCAD','USDCHF','EURJPY','GBPJPY','EURUSD'];CO=['ADA','BNB','BTC','ETH','LTC','XRP']
ts=lambda s:pd.Timestamp(s).timestamp();Z=[]
def go(m,b,cost,grp,lo,hi):
    for sh in range(4):
        x=b.copy();x[:,0]-=sh*3600;T,O,H,L,C=agg(x,14400).T.copy();T+=sh*3600;A=atr(np.c_[T,O,H,L,C]);N=len(C);ev,_=run(T,O,H,L,C,A,14400)
        turn={int(e[0]):int(e[1]) for e in ev};body=(C-O)/A
        for lim in(1.3,1.6,2.0):
            busy={0:-1,1:-1}
            for i in range(60,N-2):
                if abs(body[i])<=lim or not lo<=T[i]<hi:continue
                s=1 if body[i]>0 else -1;k=1 if turn.get(i)==s else 0
                if busy[k]>i:continue
                e=O[i+1];r,z=trade(T,O,H,L,C,i+1,e,s,e-s*2*A[i],2.,e*cost/100,0)
                if np.isfinite(r):Z.append((grp,m,sh,lim,k,T[i],s,r));busy[k]=z
for m in NEW+CO:
    b=pd.read_csv(f'/tmp/mk/{m}_1h.csv',header=None).values.astype(float);b=b[np.argsort(b[:,0])]
    if m in NEW:go(m,b,C1.get(m,.015),'UJ',0,ts('2020-01-01') if m=='EURUSD' else 9e9);print(m,pd.to_datetime(b[0,0],unit='s').date(),pd.to_datetime(b[-1,0],unit='s').date(),len(b))
    else:go(m,b,.1,'COIN1819',0,ts('2020-01-01'))
for m in['GOLD','BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX','EUR']:
    b=np.fromfile('/tmp/g1m.bin').reshape(-1,5) if m=='GOLD' else m1(m) if m in('BTC','ETH') else z5(m);b=agg(b,3600)
    go(m,b,.013 if m=='GOLD' else .07 if m in('BTC','ETH') else .015 if m=='EUR' else .1,'REGI',0,9e9)
Z=pd.DataFrame(Z,columns='g m sh lim k t s r'.split());Z['w']=(Z.t//604800).astype(int)
def q(d):
    d=d.sort_values('t');n=len(d)
    if n<20:return f'{n} kevés'
    m=d.r.mean();c=(d.r-m).groupby(d.w).sum();se=np.sqrt((c**2).sum())/n;h=n//2;return f'{n:5d} kötés {m*1000:+5.0f} € t {m/se:+.1f} felek {d.r[:h].mean()*1000:+.0f}/{d.r[h:].mean()*1000:+.0f} nyerő {(d.r>0).mean()*100:.0f}%'
f=Z[(Z.sh==0)&(Z.lim==1.6)&(Z.k==1)]
print('\nFO PROBA uj piacok:',q(f[f.g=='UJ']));print('  vetel',q(f[(f.g=='UJ')&(f.s>0)]),'\n  eladas',q(f[(f.g=='UJ')&(f.s<0)]));print('Coinok 2018-19:',q(f[f.g=='COIN1819']));print('Regi 12 piac (mar lattuk):',q(f[f.g=='REGI']))
for m,d in f[f.g=='UJ'].groupby('m'):print('  ',m,q(d))
print('\nELTOLT gyertyak');[print(g,sh,'ora',q(Z[(Z.g==g)&(Z.sh==sh)&(Z.lim==1.6)&(Z.k==1)])) for g in('UJ','REGI','COIN1819') for sh in range(4)]
print('\nKONTROLL nagy gyertya CHoCH nelkul');[print(g,q(Z[(Z.g==g)&(Z.sh==0)&(Z.lim==1.6)&(Z.k==0)])) for g in('UJ','REGI','COIN1819')]
print('\nHATAR');[print(g,l,q(Z[(Z.g==g)&(Z.sh==0)&(Z.lim==l)&(Z.k==1)])) for g in('UJ','REGI') for l in(1.3,2.0)]
print('\n\nBONTAS utolag (nem elore rogzitett): nagy gyertya CHoCH nelkul, > 1,6 ATR')
coin=['BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX'];K=Z[(Z.lim==1.6)&(Z.k==0)].copy();K['y']=pd.to_datetime(K.t,unit='s').dt.year
c=K[(K.g!='UJ')&K.m.isin(coin)]
for sh in range(4):print('ermek, eltolas',sh,q(c[c.sh==sh]))
for m,d in c[c.sh==0].groupby('m'):print('  ',m,q(d))
for y,d in c[c.sh==0].groupby('y'):print('  ',y,q(d))
print(' vetel',q(c[(c.sh==0)&(c.s>0)]),'\n eladas',q(c[(c.sh==0)&(c.s<0)]))
for m in('GOLD','EUR'):print(m,q(K[(K.sh==0)&(K.m==m)]))
u=K[(K.sh==0)&(K.g=='UJ')];print('indexek',q(u[u.m.isin(['DAX','DOW','NAS'])]),'\ndeviza',q(u[~u.m.isin(['DAX','DOW','NAS','SILVER','BRENT'])]),'\nezust+olaj',q(u[u.m.isin(['SILVER','BRENT'])]))
for lim in(1.3,2.0):print('ermek hatar',lim,q(Z[(Z.sh==0)&(Z.k==0)&(Z.lim==lim)&(Z.g!='UJ')&Z.m.isin(coin)]))
