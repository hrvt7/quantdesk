import numpy as np,pandas as pd
d=pd.read_csv('/tmp/goldutc.csv',header=None).iloc[:,:5];d.columns=list('tohlc');t=d.t.to_numpy();k=t//900
i=np.flatnonzero(np.append(True,k[1:]!=k[:-1]));n=np.append(i[1:],len(t))-i;g=n==15
O,H,L,C=(d[x].to_numpy(float) for x in'ohlc');T=k[i];S=pd.Series
hi=np.maximum.reduceat(H,i);lo=np.minimum.reduceat(L,i);cl=C[i+n-1];op=O[i]
e20=S(cl).ewm(span=20,adjust=False).mean();tr=np.sign(e20.shift(1)-e20.shift(5)).to_numpy();pc=np.r_[cl[0],cl[:-1]];atr=S(np.maximum(hi,pc)-np.minimum(lo,pc)).rolling(14).mean().shift(1).to_numpy();prev=np.r_[0,np.sign(cl-op)[:-1]]
h=S(C,index=t//3600).groupby(level=0).last();eh=h.ewm(span=50,adjust=False).mean();sh=np.sign(eh-eh.shift(5)).shift(1).reindex(T//4).to_numpy()
v=pd.to_datetime(T*900,unit='s',utc=True).tz_convert('Europe/Vienna').hour.to_numpy();ok=g&(v>=8)&(v<22)&(atr>0)&(np.arange(len(i))>200)
j=np.flatnonzero(ok);M=i[j][:,None]+np.arange(15);r=(H-L)[M];avg=r.mean(1);f=avg>0;q=r[f]/avg[f][:,None]
print(len(j),'gyertya');print('perc  atlagos kilenges  3x-nal nagyobb')
for m in range(15):print('%2d  %.3f  %.2f%%'%(m,q[:,m].mean(),(q[:,m]>3).mean()*100))
vm=v[j][f];per={'ora vege (45-60)':(T[j][f]%4==3),'ora kozben':(T[j][f]%4!=3)}
for a,b in per.items():print(a,'utolso 2 perc %.3f  elso 2 perc %.3f'%(q[b][:,13:].mean(),q[b][:,:2].mean()))
y=1970+T[j]*900/31556952;A=atr[j];last=(C[M[:,14]]-O[M[:,13]]);so=O[M[:,13]]-op[j];nx=np.append(i[1:],0)[j];g2=(np.append(n[1:],0)[j]==15);first=np.where(g2,C[np.minimum(nx+1,len(C)-1)]-O[np.minimum(nx,len(C)-1)],np.nan);p=O[M[:,13]]
D={'TREND':tr[j],'CANDLE':np.sign(so),'STRONG':np.where(abs(so)>A,np.sign(so),0),'BIG':sh[j],'PREV':prev[j],'TREND+CANDLE':np.where(tr[j]==np.sign(so),tr[j],0)}
for nm,mv in(('UTOLSO 2 PERC',last),('KOVETKEZO GYERTYA ELSO 2 PERCE',first)):
  print('\n'+nm)
  for a,s in D.items():
    s=np.nan_to_num(s);u=(s!=0)&(mv==mv);x=(mv*s)[u];z=x[x!=0];w=x/A[u];pct=x/p[u]*100;o=y[u]<2018
    print('%-13s %7d  arra %.1f%%  atlag %+.4f ATR  %+.5f%%  t %+5.1f | 09-17 %.1f%% 18-26 %.1f%% 22-26 %.1f%% | dij utan %+.4f%%'%(a,len(x),(z>0).mean()*100,w.mean(),pct.mean(),w.mean()/w.std()*len(w)**.5,(x[o&(x!=0)]>0).mean()*100,(x[~o&(x!=0)]>0).mean()*100,(x[(y[u]>=2022)&(x!=0)]>0).mean()*100,pct.mean()-.02))
J=np.abs(last)>.5*A;print('\nNagy ugras (>0,5 ATR) az utolso 2 percben: %.1f%% a gyertyaknak'%(J.mean()*100))
for a,s in D.items():
  s=np.nan_to_num(s);u=J&(s!=0);x=np.sign(last[u]*s[u]);print('  %-13s arra %.1f%% (%d)'%(a,(x>0).mean()*100,u.sum()))
u=J&(first==first);x=np.sign(first[u]*last[u]);x=x[x!=0];print('  utana az elso 2 perc folytatja: %.1f%%, atlag %+.4f ATR'%((x>0).mean()*100,(first[u]*np.sign(last[u])/A[u]).mean()))
