import pandas as pd,numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier as G
from sklearn.metrics import roc_auc_score as auc
def load(s):
  if s=='ARANY':
    d=pd.read_csv('/tmp/gold15utc.csv',header=None);d=d[pd.to_numeric(d[0],errors='coerce').notna()].astype(float).iloc[:,:5];d[5]=np.nan;d[6]=np.nan;d.columns=range(7)
  else:d=pd.read_csv('/tmp/of_BTC.csv',header=None).astype(float)
  return d
for s,mid in(('ARANY',1514764800),('BTC',1672531200)):
  d=load(s);d.columns=list('tohlcvb');t,o,h,l,c=[d[k].to_numpy() for k in'tohlc'];S=pd.Series
  R=h-l;atr=S(R).rolling(96).mean().to_numpy();H=S(h).rolling(16).max().to_numpy();L=S(l).rolling(16).min().to_numpy()
  h4=S(h).rolling(4).max().to_numpy();l4=S(l).rolling(4).min().to_numpy();sh=lambda x,k:np.r_[np.full(k,np.nan),x[:-k]]
  up=h-np.maximum(o,c);dn=np.minimum(o,c)-l
  F=pd.DataFrame(dict(t=t,c=c,atr=atr,ora=(t%86400//3600).astype(int)))
  F['szuk_doboz']=-(H-L)/atr;F['csendes_ora']=-(h4-l4)/atr;F['nagy_utolso']=R/atr;F['belso_gyertya']=((h<=sh(h,1))&(l>=sh(l,1))).astype(float)
  pos=(c-L)/(H-L);F['szelen_all']=abs(pos-.5)
  F['hely_a_dobozban']=pos;F['utolso_ora']=(c-sh(c,4))/atr;F['napi_trend']=(c-sh(c,96))/atr
  F['emelkedo_aljak']=((l4-sh(l4,4))+(h4-sh(h4,4)))/atr
  F['kanocok']=S(dn-up).rolling(8).sum()/atr
  ah=S(h).rolling(16).apply(np.argmax,raw=True).to_numpy();al=S(l).rolling(16).apply(np.argmin,raw=True).to_numpy();F['utolso_szuras_alul']=al-ah
  T=np.zeros(len(c))
  for k in range(16):T+=(sh(h,k) if k else h)>=H-.25*atr;T-=(sh(l,k) if k else l)<=L+.25*atr
  F['erintes_felul']=T
  A=['szuk_doboz','csendes_ora','nagy_utolso','belso_gyertya','szelen_all'];B=['hely_a_dobozban','utolso_ora','napi_trend','emelkedo_aljak','kanocok','utolso_szuras_alul','erintes_felul']
  if s=='BTC':
    v=d.v.to_numpy();b=d.b.to_numpy();r=lambda x,k:S(x).rolling(k).sum().to_numpy()
    F['no_forgalom']=r(v,4)/r(v,96)*24;F['delta_ora']=(2*r(b,4)-r(v,4))/r(v,4);F['delta_16']=(2*r(b,16)-r(v,16))/r(v,16);A.append('no_forgalom');B+=['delta_ora','delta_16']
  n=len(c);y=np.zeros(n);
  for k in range(4,0,-1):
    cc=np.r_[c[k:],np.full(k,np.nan)];y=np.where(cc>H+.5*atr,1,np.where(cc<L-.5*atr,-1,y))
  F['y']=y;F['f1']=(np.r_[c[4:],np.full(4,np.nan)]-c)/atr;F['f4']=(np.r_[c[16:],np.full(16,np.nan)]-c)/atr
  ok=(np.r_[t[4:],np.full(4,np.nan)]-t==3600)&(np.arange(n)>=200)&(np.arange(n)%4==3);F=F[ok].dropna(subset=['f4','napi_trend']+B).reset_index(drop=True)
  F['br']=(F.y!=0)*1.;e=F.t<mid;hv=[F[e],F[~e]]
  print('\n=====',s,'esetek',len(F),'kitores jon %.1f%%'%(F.br.mean()*100),'fel %.0f%%'%((F.y>0).sum()/F.br.sum()*100))
  Q=pd.to_datetime(F.t+900,unit='s',utc=True).dt.tz_convert('Europe/Vienna');print('  becsi ora, a kovetkezo 60 perc (perc szerint',Q.dt.minute.value_counts().to_dict(),'):',' '.join('%d:%.0f'%x for x in (F.br.groupby(Q.dt.hour).mean()*100).items()))
  M=F[(F.hely_a_dobozban-.5).abs()<=.15];print('  doboz kozepen, esetek',len(M),'kitores %.0f%%'%(M.br.mean()*100))
  for k in B[1:]:
    m0=M[k].median();u=(M[k]-m0).abs().quantile(.6);X=M[((M[k]-m0).abs()>=u)&(M.y!=0)];w=np.sign(X.y)==np.sign(X[k]-m0);print('    %-20s %.0f%% (%d) t %+.1f | %.0f %.0f'%(k,w.mean()*100,len(w),(w.mean()-.5)*2*len(w)**.5,w[X.t<mid].mean()*100,w[X.t>=mid].mean()*100))
  continue
  print('A) jon-e kitores: esely %, leggyengebb otod -> legerosebb otod | 1. fel | 2. fel')
  for k in A:
    def q(X):
      if k=='belso_gyertya':a,z=X[X[k]==0],X[X[k]==1]
      else:u=X[k].quantile([.2,.8]).to_numpy();a,z=X[X[k]<=u[0]],X[X[k]>=u[1]]
      return a.br.mean()*100,z.br.mean()*100
    print('  %-20s %4.1f -> %4.1f | %4.1f -> %4.1f | %4.1f -> %4.1f'%((k,)+q(F)+q(hv[0])+q(hv[1])))
  g=F.groupby('ora').br.mean()*100;print('  ora (UTC):',' '.join('%d:%.0f'%x for x in g.items()))
  print('B) merre: a jel szerinti oldalon tort ki % | a jel iranyaba mozdulas ATR: 1 ora (t) fel1 fel2 | 4 ora (t)')
  for k in B:
    m=F[k].median() if k!='hely_a_dobozban' else .5;u=(F[k]-m).abs().quantile(.6);X=F[(F[k]-m).abs()>=u];sg=np.sign(X[k]-m);b_=X.y!=0
    f=X.f1*sg;f4=X.f4*sg;E=X.t<mid
    print('  %-20s %3.0f%% (%d) | %+.3f (%+.1f) %+.3f %+.3f | %+.3f (%+.1f)'%(k,(np.sign(X.y[b_])==sg[b_]).mean()*100,b_.sum(),f.mean(),f.mean()/f.std()*len(f)**.5,f[E].mean(),f[~E].mean(),f4.mean(),f4.mean()/f4.std()*(len(f4)/4)**.5))
  P=A+['ora']+B;K=dict(max_depth=4,learning_rate=.05,max_iter=200,min_samples_leaf=200,random_state=1);a,z=hv
  m=G(**K).fit(a[P],a.br);p=m.predict_proba(z[P])[:,1];w=p>=np.quantile(p,.9);q=p<=np.quantile(p,.1)
  print('C) egyutt, a 2. felen: JON-E AUC %.3f | legbiztosabb tized %.0f%%, leggyengebb tized %.0f%%'%(auc(z.br,p),z.br[w].mean()*100,z.br[q].mean()*100))
  a1=a[a.br>0];z1=z[z.br>0];m=G(**K).fit(a1[P],a1.y>0);print('   MERRE (kitoresnel) AUC %.3f | csak hely a dobozban AUC %.3f'%(auc(z1.y>0,m.predict_proba(z1[P])[:,1]),auc(z1.y>0,z1.hely_a_dobozban)))
  m=G(**K).fit(a[P],a.f1>0);p=m.predict_proba(z[P])[:,1];w=np.abs(p-.5)>=np.quantile(np.abs(p-.5),.8);f=(z.f1*np.sign(p-.5))[w];cost=(.0002*z.c/z.atr)[w].mean()
  print('   KOV. ORA iranya AUC %.3f | legbiztosabb otod: talalat %.1f%%, %+.3f ATR (t %+.1f), koltseg %.3f ATR'%(auc(z.f1>0,p),(f>0).mean()*100,f.mean(),f.mean()/f.std()*len(f)**.5,cost))
