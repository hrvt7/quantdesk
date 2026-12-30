import pandas as pd,numpy as np
d=pd.read_csv('/tmp/gold15utc.csv',header=None).apply(pd.to_numeric,errors='coerce').dropna();t,o,h,l,c=[d[k].to_numpy() for k in range(5)]
pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);y=1970+t/31556952
print(len(t),'candles',int(y[0]),int(y[-1]))
for n in(7,10,14,20):
  a=pd.Series(tr).ewm(alpha=1/n,adjust=False).mean().to_numpy()
  for k in(2,3):
    s=1;x=c[50];F=[]
    for i in range(51,len(t)-17):
      if (c[i]-(x-s*k*a[i-1]))*s<0:s=-s;x=c[i];F.append((i,s))
      elif (c[i]-x)*s>0:x=c[i]
    i=np.array([f[0] for f in F[:-1]]);s=np.array([f[1] for f in F[:-1]]);e=np.array([f[0] for f in F[1:]])
    en,ex=o[i+1],o[e+1];g=(ex-en)*s;rk=k*a[i];r=g/rk;m=(g-.0002*en)/rk;Y=y[i]
    print('ATR',n,'k',k,'db',len(r),'brutto %+.3f netto %+.3f t %+.2f'%(r.mean(),m.mean(),m.mean()/m.std()*len(m)**.5),'felek %+.3f %+.3f'%(m[Y<2018].mean(),m[Y>=2018].mean()),'2022- %+.3f brutto %+.3f'%(m[Y>=2022].mean(),r[Y>=2022].mean()),'nyero %.0f%%'%((g>0).mean()*100),'1h jo %.1f%% 4h jo %.1f%%'%(((c[i+4]-c[i])*s>0).mean()*100,((c[i+16]-c[i])*s>0).mean()*100),'eladas 4h %.1f%%'%(((c[i+16]-c[i])*s>0)[s<0].mean()*100))
