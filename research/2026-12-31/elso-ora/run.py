import numpy as np,datetime as D
from zoneinfo import ZoneInfo
d=np.loadtxt('/tmp/goldutc.csv',delimiter=',');T=d[:,0].astype(np.int64);O,H,L,C=d[:,1:5].T;NY=ZoneInfo('America/New_York');N=len(T)
first=lambda m:(lambda j:j if len(m) and m[j] else 10**9)(m.argmax() if len(m) else 0)
def ut(day,mi): return int((D.datetime(day.year,day.month,day.day,tzinfo=NY).replace(hour=mi//60%24,minute=mi%60)+D.timedelta(days=mi//1440)).timestamp())
out=[]
def run(tag,sg,b,stop,tgt,rng,z):
  # sg: +1 long. b: index of the entry minute; z: index of the forced close
  p=O[b];risk=(p-stop)*sg;rew=(tgt-p)*sg if tgt is not None else 3*risk
  if risk<.05*rng or rew<.3*risk: return False
  for ctl in (0,1):
    bb,zz=b,z
    if ctl:
      bb=np.searchsorted(T,T[b]+7*86400);zz=np.searchsorted(T,T[z-1]+7*86400)
      if zz>=N or zz-bb<30: continue
    q=O[bb];hi,lo=(H[bb:zz],L[bb:zz]) if sg>0 else (-L[bb:zz],-H[bb:zz])
    s=first(lo<=q*sg-risk);t=first(hi>=q*sg+rew);R=-1. if s<=t and s<10**9 else rew/risk if t<10**9 else (C[zz-1]-q)*sg/risk
    out.append((*tag,ctl,T[bb],R-.35/3600*q/risk,R,rew/risk,risk/q*3600))
  return True
day=D.date(2009,3,16);end=D.date(2026,12,24);pd=None
while day<end:
  day+=D.timedelta(1)
  for ses,(a,m,last,fin) in {'NY':(570,60,870,955),'TK':(1080,120,1560,1620)}.items():
    if (day.weekday()>4 if ses=='NY' else day.weekday() in(4,5)): continue
    t0=ut(day,a);i0,i1=np.searchsorted(T,[t0,t0+m*60]);z=np.searchsorted(T,t0+(fin-a)*60);le=t0+(last-a)*60
    if i1-i0<m*.8 or z-i1<100: continue
    hi,lo=H[i0:i1].max(),L[i0:i1].min();rng=hi-lo;mid=(hi+lo)/2
    if rng<C[i1-1]*3e-4: continue
    p0,p1=np.searchsorted(T,[t0-86400*(3 if day.weekday()==0 else 1)-(a-1080)%1440*60 if ses=='NY' else t0-86400,ut(day,1080)-86400 if ses=='NY' else t0]) if False else np.searchsorted(T,[ut(day,1080)-86400*(4 if ses=='NY' and day.weekday()==0 else 3 if ses=='TK' and day.weekday()==6 else 2 if ses=='NY' else 1),ut(day,1080)-86400*(3 if ses=='NY' and day.weekday()==0 else 1 if ses=='NY' else 0)])
    ph,pl=(H[p0:p1].max(),L[p0:p1].min()) if p1-p0>300 else (np.nan,np.nan)
    k=(T[i0:z]-t0)//300;st=np.r_[0,np.flatnonzero(np.diff(k))+1]+i0;en=np.r_[st[1:],z]
    h=np.maximum.reduceat(H[:z],st);l=np.minimum.reduceat(L[:z],st);c=C[en-1];tw=np.cumsum((H[i0:z]+L[i0:z]+C[i0:z])/3)/np.arange(1,z-i0+1);tw=tw[en-1-i0]
    f=np.searchsorted(st,i1);cl=C[i1-1];op=O[i0];bias=1 if cl>mid and cl>op else -1 if cl<mid and cl<op else 0
    done=set();ext={1:None,-1:None};broke={1:None,-1:None}
    for j in range(f,len(st)-1):
      if T[en[j]]>le: break
      b=en[j]
      for sg in (1,-1):       # sg = trade direction
        edge=lo if sg>0 else hi;x=l[j] if sg>0 else h[j]
        # failed auction beyond the edge opposite to the trade
        if (x-edge)*sg<0: ext[sg]=x if ext[sg] is None else (min if sg>0 else max)(ext[sg],x)
        if ext[sg] is not None and ('H',sg) not in done and (c[j]-edge)*sg>0:
          done.add(('H',sg));cf=(ext[sg]<pl) if sg>0 else (ext[sg]>ph)
          run((ses,'HAMIS',int(cf),sg),sg,b,ext[sg]-sg*.02*rng,mid,rng,z)
        s0=max(0,j-5);sw=l[s0:j+1].min() if sg>0 else h[s0:j+1].max()
        if bias==sg and 'V' not in done and (x-mid)*sg<=0:
          if (c[j]-mid)*sg>0: done.add('V');run((ses,'VISSZA',int(abs(tw[j]-mid)<=.15*rng),sg),sg,b,sw-sg*.02*rng,hi if sg>0 else lo,rng,z)
        e2=hi if sg>0 else lo
        if broke[sg] is not None and ('K',sg) not in done and (x-e2)*sg<=0 and (c[j]-e2)*sg>0:
          done.add(('K',sg));run((ses,'KITOR',int(abs(tw[j]-e2)<=.15*rng),sg),sg,b,sw-sg*.02*rng,None,rng,z)
        if broke[sg] is None and (c[j]-e2)*sg>0: broke[sg]=j
t=np.array(out,dtype=[('s','U2'),('e','U6'),('c','i4'),('g','i4'),('k','i4'),('t','i8'),('r','f8'),('b','f8'),('w','f8'),('d','f8')]);np.save('/tmp/elso.npy',t)
def tst(x):
  u,iv=np.unique(x['t']//86400,return_inverse=True);s=np.bincount(iv,x['r']-x['r'].mean());return x['r'].mean()/(np.sqrt((s**2).sum())/len(x))
print('idoszak felallas | db  R dijjal  t  felido1 felido2  nyero% (dijnelkul celt/idozaras+)  atl.cel R  dijnelkul  kontroll  stop$ | hosszu rovid | 2022-tol')
M=D.datetime(2018,1,1).timestamp()
for s in('NY','TK'):
  for e in('HAMIS','VISSZA','KITOR'):
    for cf in(0,1):
      q=(t['s']==s)&(t['e']==e)&((t['c']==1)|(cf==0));x=t[q&(t['k']==0)];y=t[q&(t['k']==1)];a=x[x['t']<M]['r'];b=x[x['t']>=M]['r'];n=x[x['t']>=D.datetime(2022,1,1).timestamp()]
      print(f"{s} {e:6} {'egyezes' if cf else 'mind   '} | {len(x):5} {x['r'].mean():+.3f} {tst(x):+.1f}  {a.mean():+.3f} {b.mean():+.3f}  {100*(x['b']>0).mean():.0f}%  {x['w'].mean():.1f}  {x['b'].mean():+.3f}  {y['r'].mean():+.3f}  {np.median(x['d']):.1f} | {x[x['g']>0]['r'].mean():+.3f} {x[x['g']<0]['r'].mean():+.3f} | {n['r'].mean():+.3f} ({len(n)})")
