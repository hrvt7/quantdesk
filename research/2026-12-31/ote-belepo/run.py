import sys,numpy as np,pandas as pd
sys.path.insert(0,'../kisopres-choch-fvg');sys.argv=sys.argv[:1]
import run as K
mt,M=K.mt,K.M;O,H,L,C=M;N=len(mt);first=lambda m:(lambda j:j if len(m) and m[j] else 10**9)(m.argmax() if len(m) else 0)
ENT={'E50':.5,'E62':.62,'E70':.705,'E79':.79,'EG':None};rows=[];setups=[]
for tf,W in(('15min',20),('1h',12)):
  d,ix,v,atr=K.run(tf,W);n=len(d);out=[]
  for s in(1,-1):
    x=tuple(v) if s==1 else K.T(v);o,h,l,c=(O,H,L,C) if s==1 else (-O,-L,-H,-C);S=np.array(K.signals(x[1],x[2],x[3],atr,W,480))
    for q,(i,b1,t1,b2,t2,lo,top,A) in enumerate(S):
      i=int(i)
      if i+50>=n: continue
      a=ix[i+1];z=ix[min(i+49,n-1)];j0=np.searchsorted(mt,mt[a]-48*(900 if tf=='15min' else 3600))
      hi=max(x[1][max(0,i-60):i+1][x[2][max(0,i-60):i+1].argmin():].max(),h[a]) if True else 0
      # the leg: running high from the sweep low until the price first returns to its half
      rh=np.maximum.accumulate(np.r_[hi,h[a:z]])[1:];half=first(l[a:z]<=(lo+rh)/2)
      if half>=10**9: continue
      f0=a+half;Hh=rh[half];leg=Hh-lo
      if leg<A: continue
      end0=ix[min(np.searchsorted(ix,f0)+48,n-1)];setups.append((tf,q,s))
      for en,p in ENT.items():
        if p is None:
          zt,zb=Hh-.62*leg,Hh-.79*leg;e=min(t1,zt)
          if e<=max(b1,zb): continue
        else: e=Hh-p*leg
        seg=slice(f0,end0);fill=first(l[seg]<=e);newhi=first(h[seg]>Hh)
        for st in('SL','SK'):
          stop=lo-.1*A if st=='SL' else e-.15*leg
          if e-stop<.25*A: continue
          for tg in('TH','T2'):
            R=e-stop;tgt=Hh if tg=='TH' else e+2*R
            if tgt-e<.3*R: continue
            if fill>=10**9 or newhi<fill: out.append((tf,en,st,tg,s,mt[f0],np.nan,np.nan,np.nan,np.nan,0,q));continue
            b=f0+fill;zz=ix[min(np.searchsorted(ix,b)+96,n-1)];res=[]
            for ctl in(0,1):
              bb,z2=b,zz
              if ctl:
                bb=np.searchsorted(mt,mt[b]+7*86400);z2=np.searchsorted(mt,mt[zz]+7*86400)
                if z2>=N or z2-bb<10: res.append(np.nan);continue
                pe=o[bb];k=abs(pe/e)
              else: pe=e;k=1
              sl=first(l[bb:z2]<=pe-R*k);tp=first(h[bb+1:z2]>=pe+(tgt-e)*k)+1
              r=-1. if sl<=tp and sl<10**9 else (tgt-e)/R if tp<10**9 else (c[z2-1]-pe)/(R*k);res.append(r-.35/3600*abs(pe)/(R*k))
            out.append((tf,en,st,tg,s,mt[b],res[0],res[0]+.35/3600*abs(e)/R,res[1],(tgt-e)/R,1,q))
  D=pd.DataFrame(out,columns='tf en st tg s t r raw ctl rr fill q'.split());D.to_pickle(f'/tmp/ote_{tf}.pkl');rows.append(D)
D=pd.concat(rows);D['d']=D.t//86400;mid=pd.Timestamp('2018-01-01').timestamp()
def tst(x):
  g=x.groupby('d').r.sum();return g.mean()/g.std()*np.sqrt(len(g)) if len(g)>2 else 0
print('idosik belepo stop cel | felallas kitoltve% | kotes  R dijjal  t  felido1 felido2  nyero%  atl.cel  dijnelkul  kontroll | felallasonkent R')
for (tf,en,st,tg),g in D.groupby(['tf','en','st','tg'],sort=False):
  f=g[g.fill==1];
  if not len(f): continue
  print(f"{tf:5} {en:3} {st} {tg} | {len(g):5} {100*len(f)/len(g):3.0f}% | {len(f):5} {f.r.mean():+.3f} {tst(f):+.1f}  {f[f.t<mid].r.mean():+.3f} {f[f.t>=mid].r.mean():+.3f}  {100*(f.raw>0).mean():.0f}%  {f.rr.mean():.1f}  {f.raw.mean():+.3f}  {f.ctl.mean():+.3f} | {f.r.sum()/len(g):+.3f}")
print('\nA reel allitasa: az 50%-nal szuk stoppal vevok sorsa, es a melyebb belepo lemaradasa (TH cel)')
for tf in('15min','1h'):
  g=D[(D.tf==tf)&(D.tg=='TH')];a=g[(g.en=='E50')&(g.st=='SK')&(g.fill==1)];won=g[(g.en=='E50')&(g.st=='SL')&(g.fill==1)]
  deep=g[(g.en=='E62')&(g.st=='SL')];print(tf,f"50%-nal szuk stoppal: {len(a)} kotes, kiutve {100*(a.raw<=-1).mean():.0f}%; ugyanezek a lab aljaig tett stoppal nyertek: {100*(won.raw>0).mean():.0f}%; a 62%-ig le sem megy az ar: {100*(deep.fill==0).mean():.0f}%, a 79%-ig: {100*(g[(g.en=='E79')&(g.st=='SL')].fill==0).mean():.0f}%")
