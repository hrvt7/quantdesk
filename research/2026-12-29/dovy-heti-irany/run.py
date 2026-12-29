import json,os,urllib.request as u,numpy as np,pandas as pd
S={'arany':'GC=F','ezust':'SI=F','olaj':'CL=F','EURUSD':'EURUSD=X','EURJPY':'EURJPY=X','GBPUSD':'GBPUSD=X','USDJPY':'JPY=X','AUDUSD':'AUDUSD=X','QQQ':'QQQ','SP500':'^GSPC','DAX':'^GDAXI','BTC':'BTC-USD'}
FX={'EURUSD','EURJPY','GBPUSD','USDJPY','AUDUSD'}
def load(n,s):
  f=f'/tmp/yd/{n}.pkl'
  if os.path.exists(f):return pd.read_pickle(f)
  r=json.load(u.urlopen(u.Request('https://query1.finance.yahoo.com/v8/finance/chart/'+s.replace('^','%5E').replace('=','%3D')+'?period1=1072915200&period2=1798243200&interval=1d',headers={'User-Agent':'Mozilla/5.0'}),timeout=40))['chart']['result'][0]
  q=r['indicators']['quote'][0];d=pd.DataFrame({k:q[k] for k in('open','high','low','close')},index=pd.to_datetime(r['timestamp'],unit='s',utc=True).tz_convert(r['meta']['exchangeTimezoneName']).tz_localize(None).normalize()).dropna()
  d=d[~d.index.duplicated()];d.to_pickle(f);return d
rows=[];tr=[]
for n,s in S.items():
  d=load(n,s);d=d[(d>0).all(axis=1)]
  d['high']=d[['open','high','close']].max(axis=1);d['low']=d[['open','low','close']].min(axis=1)
  if n!='BTC':d=d[d.index.weekday<5]
  pc=d.close.shift();tru=pd.concat([d.high-d.low,(d.high-pc).abs(),(d.low-pc).abs()],axis=1).max(axis=1);d['atr']=tru.rolling(14).mean()
  H,L,C,O=(d[k].values for k in('high','low','close','open'));N=len(d);st=np.zeros(N);hi=lo=None;cur=0
  for i in range(4,N):
    j=i-2
    if H[j]>max(H[j-1],H[j-2],H[j+1],H[j+2]):hi=H[j]
    if L[j]<min(L[j-1],L[j-2],L[j+1],L[j+2]):lo=L[j]
    if hi is not None and C[i]>hi:cur=1;hi=None
    if lo is not None and C[i]<lo:cur=-1;lo=None
    st[i]=cur
  d['st']=st;wk=d.index.to_period('W-SUN');g=d.groupby(wk);w=pd.DataFrame({'o':g.open.first(),'h':g.high.max(),'l':g.low.min(),'c':g.close.last(),'st':g.st.last(),'atr':g.atr.last(),'n':g.size()})
  rg=(w.h-w.l).rolling(12).mean();body=(w.c-w.o);dirn=np.sign(body)
  E=np.where((dirn==1)&(dirn.shift()==-1)&(w.c>w.o.shift()),1,np.where((dirn==-1)&(dirn.shift()==1)&(w.c<w.o.shift()),-1,0));B=np.where(body.abs()>=.5*(w.h-w.l),dirn,0)
  cons=(w.h.rolling(4).max()-w.l.rolling(4).min())<=2*rg;nx=(w.c.shift(-1)-w.o.shift(-1))/rg;mu=nx.mean();days={p:x for p,x in d.groupby(wk)};P=list(w.index)
  cost=.0002 if n in FX else .0004
  def sim(p,sd,a,mode):
    x=days[p];o=x.open.iloc[0];e=o if mode=='M' else o-sd*.5*a;inn=mode=='M';stp=e-sd*a;tg=e+sd*3*a
    for q in x.itertuples():
      if not inn:
        if (q.low<=e if sd>0 else q.high>=e):inn=True
        else:continue
        if (q.low<=stp if sd>0 else q.high>=stp):return -1-cost*e/a
        continue
      if (q.low<=stp if sd>0 else q.high>=stp):
        px=min(stp,q.open) if sd>0 else max(stp,q.open);return sd*(px-e)/a-cost*e/a
      if (q.high>=tg if sd>0 else q.low<=tg):return 3-cost*e/a
    return None if not inn else sd*(x.close.iloc[-1]-e)/a-cost*e/a
  for i in range(14,len(P)-1):
    a=w.atr.iloc[i]
    if not a>0 or w.n.iloc[i+1]<3 or not np.isfinite(nx.iloc[i]):continue
    for nm,sg in(('E',E[i]),('B',B[i])):
      if not sg:continue
      for dd in('','+D'):
        if dd and w.st.iloc[i]!=sg:continue
        rows.append((nm+dd,n,P[i+1].start_time,sg,sg*nx.iloc[i],sg*(nx.iloc[i]-mu),bool(cons.iloc[i])))
        for m in 'MP':tr.append((nm+dd,m,n,P[i+1].start_time,sim(P[i+1],sg,a,m),sim(P[i+1],-sg,a,m),bool(cons.iloc[i])))
R=pd.DataFrame(rows,columns='sig mkt t side mv ex cons'.split());T=pd.DataFrame(tr,columns='sig m mkt t r ag cons'.split());mid=pd.Timestamp('2015-07-01')
def tt(x,t):y=x.groupby(t).mean();return y.mean()/y.std()*len(y)**.5
print('1. next week')
for s,x in R.groupby('sig',sort=False):print(f'{s:4} n={len(x):5} jo irany {np.mean(x.mv>0):.1%} | drift nelkul {x.ex.mean():+.3f} t={tt(x.ex,x.t):+.1f} halves {x.ex[x.t<mid].mean():+.3f}/{x.ex[x.t>=mid].mean():+.3f} | fel {np.mean(x.mv[x.side>0]>0):.1%} le {np.mean(x.mv[x.side<0]>0):.1%}')
print('2. trades')
for (s,m),x in T.groupby(['sig','m'],sort=False):
  y=x.dropna(subset=['r']);z=x.dropna(subset=['ag']);c=y.r[y.cons];k=y.r[~y.cons]
  print(f'{s:4}{m} n={len(y):5} win {np.mean(y.r>0):.0%} R {y.r.mean():+.3f} t={tt(y.r,y.t):+.1f} halves {y.r[y.t<mid].mean():+.3f}/{y.r[y.t>=mid].mean():+.3f} | AGAINST {z.ag.mean():+.3f} win {np.mean(z.ag>0):.0%} | sav {c.mean():+.3f} ({len(c)}) nem sav {k.mean():+.3f} ({len(k)})')
print('by market B+D M / E+D M');q=T[(T.m=='M')].dropna(subset=['r']);print(q[q.sig.isin(['B+D','E+D'])].pivot_table(index='mkt',columns='sig',values='r',aggfunc=['mean','size']).round(3).to_string())
best=T.dropna(subset=['r']).groupby(['sig','m']).r.mean().idxmax();x=T[(T.sig==best[0])&(T.m==best[1])].dropna(subset=['r']).sort_values('t').r.values
eq=sh=pk=0;on=True;full=np.cumsum(x);dd=lambda e:np.max(np.maximum.accumulate(e)-e);out=[];last=[]
for r in x:
  if on:eq+=r;pk=max(pk,eq);on=not(pk>5 and eq<.8*pk)
  sh+=r;last.append(sh)
  if not on and len(last)>10 and sh>=max(last[-11:-1]):on=True;pk=eq
  out.append(eq)
print('4. best',best,'all',round(full[-1],1),'maxdd',round(dd(full),1),'| with cut-off',round(out[-1],1),'maxdd',round(dd(np.array(out)),1))
