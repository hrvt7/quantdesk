import pickle,numpy as np,pandas as pd
x=np.array(pickle.load(open('/tmp/x1m.pkl','rb')));t=x[:,0].astype('int64')//60000;O,H,L,C=x[:,1],x[:,2],x[:,3],x[:,4]
T=pd.to_datetime(t*60,unit='s',utc=True).tz_convert('Europe/Vienna');wd=T.weekday.values;hr=T.hour.values;N=len(C)
op=~((wd>4)|((wd==4)&(hr>=22))|((wd==0)&(hr<1)));mid=T[N//2]
df=pd.DataFrame(dict(h=H,l=L,c=C),index=pd.to_datetime(t*60,unit='s',utc=True))
pc=df.c.shift();atr=pd.concat([df.h-df.l,(df.h-pc).abs(),(df.l-pc).abs()],axis=1).max(axis=1).rolling(14).mean().shift().values
def setups(tf,side):
  h,l,c=(H,L,C) if side>0 else (-L,-H,-C);o=O*side
  if side<0:c=-C
  g=pd.DataFrame(dict(l=l),index=df.index).resample(tf).l.min();v=g.values;step=int(pd.Timedelta(tf).total_seconds()//60)
  gi=np.array([int(a.timestamp()//60) for a in g.index]);out=[]
  for k in range(2,len(v)-2):
    if not v[k]<min(v[k-2],v[k-1],v[k+1],v[k+2]):continue
    a=np.searchsorted(t,gi[k]+3*step);lv=v[k]
    b=a
    while b<N and l[b]>=lv:b+=1
    if b>=N or not op[b]:continue
    r=next((j for j in range(b,min(b+31,N)) if c[j]>lv),None)
    if r is None:continue
    for j in range(max(r,b),min(r+31,N-1)):
      if c[j]>lv and c[j]-o[j]>=2*atr[j]:
        if op[j]:out.append((j,side,l[j],l[b:j+1].min()))
        break
  return out
def sim(j,side,stop,m,cost):
  h,l,o,c=(H,L,O,C) if side>0 else (-L,-H,-O,-C);e=o[j+1];s=stop-.1;r=e-s
  if r<1.5:return None
  tg=e+m*r
  for i in range(j+1,min(j+481,N)):
    if l[i]<=s:px=min(s,o[i]);break
    if h[i]>=tg:px=tg;break
  else:i=min(j+480,N-1);px=c[i]
  return (px-e-cost)/r,i
print(T[0],T[-1],N)
for tf in('4h','1h'):
  S=sorted(set(setups(tf,1)+setups(tf,-1)))
  for sk in(0,1):
    for m in(2,4):
      for hh in('all','8-22'):
        R=[];R0=[];tt=[];sd=[];nx=-1
        for j,side,k,s in S:
          if j<=nx or (hh!='all' and not 8<=hr[j]<22):continue
          a=sim(j,side,(k,s)[sk],m,.6)
          if a is None:continue
          R.append(a[0]);R0.append(sim(j,side,(k,s)[sk],m,0)[0]);tt.append(T[j]<mid);sd.append(side);nx=a[1]
        R,R0,tt,sd=map(np.array,(R,R0,tt,sd))
        print(tf,'KS'[sk],f'{m}R {hh:4} n={len(R):4} win {(R>0).mean():.0%} R {R.mean():+.3f} t={R.mean()/R.std(ddof=1)*len(R)**.5:+.1f} halves {R[tt].mean():+.2f}/{R[~tt].mean():+.2f} long {R[sd>0].mean():+.2f} short {R[sd<0].mean():+.2f} nofee {R0.mean():+.3f}')
