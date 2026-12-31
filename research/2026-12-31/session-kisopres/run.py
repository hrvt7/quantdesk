import numpy as np,pandas as pd
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t');T=a.t.values.astype(np.int64);P=[a[k].values.astype(float) for k in 'ohlc'];N=len(T)
idx=pd.to_datetime(a.t,unit='s',utc=True).dt.tz_convert('Europe/London');day=idx.dt.strftime('%Y%m%d').astype(int).values;mn=(idx.dt.hour*60+idx.dt.minute).values;wd=idx.dt.weekday.values
def agg(sec):
  k=T//sec;st=np.r_[0,np.flatnonzero(np.diff(k))+1];en=np.r_[st[1:],N];return st,en,P[0][st],np.maximum.reduceat(P[1],st),np.minimum.reduceat(P[2],st),P[3][en-1]
def atr(h,l,c):
  pc=np.r_[c[0],c[:-1]];return pd.Series(np.maximum(h,pc)-np.minimum(l,pc)).rolling(14).mean().values
s5,e5,o5,h5,l5,c5=agg(300);A5=atr(h5,l5,c5);s15,e15,o15,h15,l15,c15=agg(900);s1,e1,o1,h1,l1,c1=agg(3600)
# 1h structure: direction of the last close through a confirmed 3-3 swing
stru=np.zeros(len(c1));cur=0;sh=sl=None
for i in range(6,len(c1)):
  k=i-3
  if h1[k]>=h1[k-3:i+1].max(): sh=h1[k]
  if l1[k]<=l1[k-3:i+1].min(): sl=l1[k]
  if sh is not None and c1[i]>sh: cur=1;sh=None
  elif sl is not None and c1[i]<sl: cur=-1;sl=None
  stru[i]=cur
first=lambda m:(lambda j:j if len(m) and m[j] else 10**9)(m.argmax() if len(m) else 0)
ds=np.r_[0,np.flatnonzero(np.diff(day))+1];de=np.r_[ds[1:],N];out=[];cnt={}
for D0,D1 in zip(ds,de):
  if wd[D0]>4 or D1-D0<900: continue
  m=mn[D0:D1];f=lambda x:D0+np.searchsorted(m,x)
  i0,i7,i12,i16,i17,i21=[f(x*60) for x in(0,7,12,16,17,21)]
  if i7-i0<300 or i21-i17<150: continue
  for sg in(-1,1):                      # -1 sell at a swept high, prices mirrored so that the code always sells
    O,H,L,C=P if sg<0 else (-P[0],-P[2],-P[1],-P[3]);oo,hh,ll,cc=(o5,h5,l5,c5) if sg<0 else (-o5,-l5,-h5,-c5);o_,h_,l_,c_=(o15,h15,l15,c15) if sg<0 else (-o15,-l15,-h15,-c15)
    ahi,alo=H[i0:i7].max(),L[i0:i7].min()
    for nm,(lev,b,e) in {'AZSIA':(ahi,i7,i16),'LONDON':(H[i7:i12].max() if i12-i7>200 else np.nan,i12,i17)}.items():
      if not lev==lev: continue
      cnt[nm,'nap']=cnt.get((nm,'nap'),0)+1;x=first(H[b:e]>lev)
      if x>=10**9: continue
      cnt[nm,'kisopres']=cnt.get((nm,'kisopres'),0)+1
      k=np.searchsorted(s5,b+x,'right')-1;kend=np.searchsorted(s5,e);top=k;hit=-1
      for j in range(k,kend):
        if hh[j]>=hh[top]: top=j
        q=top-1
        while q>top-80 and not(ll[q]<=ll[q-2:q+3].min() and q+2<=j): q-=1
        if q>top-80 and j>top and cc[j]<ll[q]: hit=j;break
      if hit<0: continue
      cnt[nm,'valtas']=cnt.get((nm,'valtas'),0)+1;A=A5[hit];g=-1
      for z in range(top+1,hit+2):
        if ll[z-2]-hh[z]>=.1*A: g=z;break
      if g<0 or g>=len(cc): continue
      zone=ll[g-2];ext=hh[top:hit+1].max();b0=e5[max(hit,g)]
      if b0>=i21-30: continue
      cnt[nm,'res']=cnt.get((nm,'res'),0)+1
      hr=np.searchsorted(e1,b0,'right')-1;F=int(stru[hr]==sg)
      t=first(H[b0:e]>=zone);tr=[]
      if t<10**9 and not (L[b0:b0+t]<=alo).any():
        tr.append(('E1',b0+t,max(zone,O[b0+t]) if O[b0+t]>zone else zone,ext+.1*A))
        q=np.searchsorted(s15,b0+t,'right')-1
        while q<len(c_) and s15[q]<e:
          if cc is not None and c_[q]<o_[q] and c_[q]<zone:
            if e15[q]<i21-30: tr.append(('E2',e15[q],O[e15[q]],max(H[b0+t:e15[q]].max(),h_[q])+.1*A))
            break
          if h_[q]>ext+.1*A: break
          q+=1
      for en,bb,p,stop in tr:
        R=stop-p
        if R<.5*A: continue
        for tg in('TA','T2'):
          tgt=alo if tg=='TA' else p-2*R
          if p-tgt<.5*R: continue
          r=[]
          for ctl in(0,1):
            u,z,pp,K=bb,i21,p,1.
            if ctl:
              u=np.searchsorted(T,T[bb]+7*86400);z=np.searchsorted(T,T[i21-1]+7*86400)
              if z>=N or z-u<30: r.append(np.nan);continue
              pp=O[u];K=abs(pp/p)
            sx=first(H[u:z]>=pp+R*K);tx=first(L[u+(en=='E1' and not ctl):z]<=pp-(p-tgt)*K)+(en=='E1' and not ctl)
            v=-1. if sx<=tx and sx<10**9 else (p-tgt)/R if tx<10**9 else (pp-C[z-1])/(R*K);r.append(v-.35/3600*abs(pp)/(R*K))
          out.append((nm,en,tg,F,sg,T[bb],r[0],r[0]+.35/3600*abs(p)/R,r[1],(p-tgt)/R,R/abs(p)*3600))
D=pd.DataFrame(out,columns='sav en tg F sg t r raw ctl rr usd'.split());D['d']=D.t//86400;D.to_pickle('/tmp/ses.pkl');print(cnt)
mid=pd.Timestamp('2018-01-01').timestamp();n22=pd.Timestamp('2022-01-01').timestamp()
def tst(x): g=x.groupby('d').r.sum();return g.mean()/g.std()*np.sqrt(len(g))
print('sav belepo cel szuro | kotes  R dijjal t | felido1 felido2 | nyero% nyero%_ha_veletlen atl.cel stop$ | dijnelkul kontroll | 2022-tol | vetel eladas')
for nm in('AZSIA','LONDON'):
  for en in('E1','E2'):
    for tg in('TA','T2'):
      for F in(0,1):
        x=D[(D.sav==nm)&(D.en==en)&(D.tg==tg)&((D.F==1)|(F==0))];y=x[x.t>=n22]
        print(f"{nm:6} {en} {tg} F{F} | {len(x):5} {x.r.mean():+.3f} {tst(x):+.1f} | {x[x.t<mid].r.mean():+.3f} {x[x.t>=mid].r.mean():+.3f} | {100*(x.raw>0).mean():.0f}% {100*(1/(1+x.rr)).mean():.0f}% {x.rr.median():.1f} {x.usd.median():.1f} | {x.raw.mean():+.3f} {x.ctl.mean():+.3f} | {y.r.mean():+.3f} ({len(y)}) | {x[x.sg>0].r.mean():+.3f} {x[x.sg<0].r.mean():+.3f}")
x=D[(D.sav=='LONDON')&(D.en=='E1')&(D.tg=='TA')];w=x[(x.t>=pd.Timestamp('2026-12-21').timestamp())&(x.t<pd.Timestamp('2026-12-22').timestamp())];print('a reel napja, dec 21:',w[['sg','F','raw','rr']].to_dict('records'))
