import pandas as pd,numpy as np
d=pd.read_csv('/tmp/goldm1.csv',header=None)
print(d.head(2).to_string())
d=d.iloc[:,:5];d.columns=['t','o','h','l','c'];d=d[pd.to_numeric(d.t,errors='coerce').notna()].astype(float)
t=d.t.to_numpy().astype('int64');o,h,l,c=[d[k].to_numpy() for k in'ohlc']
m=(t%86400)//60;day=(t+5*3600)//86400  # trading day starts 19:00
days,st=np.unique(day,return_index=True);en=np.append(st[1:],len(t));
def go(o,h,l,c,m,yr,fr,out,sd):
  mm=(m-1140)%1440 # minutes since 19:00
  A=mm<480;L=(mm>=480)&(mm<780);N=np.where((mm>=780)&(mm<1305))[0]
  if A.sum()<300 or L.sum()<200 or len(N)<300:return
  ah,al=h[A].max(),l[A].min();rg=ah-al
  if rg<=0:return
  li=np.where(L)[0]
  def trade(i,e,s,tg,k):
    C=.0002*abs(e)/(e-s)
    r=None
    for j in range(i,N[-1]+1):
      if l[j]<=s:r=-1;break
      if j>i and h[j]>=tg:r=(tg-e)/(e-s);break
    if r is None:r=(c[N[-1]]-e)/(e-s)
    out.append((k,sd,yr,r-C,(tg-e)/(e-s)))
  # A
  if l[li].min()<al and h[li].max()<=ah:
    q=li[l[li].argmin()];lo=l[q]
    b=mm//5;ub,ix=np.unique(b,return_index=True);H=np.maximum.reduceat(h,ix);CL=c[np.append(ix[1:],len(c))-1]
    qb=np.searchsorted(ub,b[q]);sw=None
    for k in range(qb-3,3,-1):
      if k+3<=qb and H[k]==H[k-3:k+4].max():sw=H[k];break
    if sw is not None:
      ok=[k for k in range(qb,len(ub)) if ub[k]*5+5<=780 and CL[k]>sw]
      if ok:
        top=h[q:li[-1]+1].max()
        for i in N:
          if mm[i]>=1020 or l[i]<lo and top-fr*(top-lo)<lo:break
          e=top-fr*(top-lo)
          if l[i]<=e:
            e=min(e,o[i])
            if e>lo and (ah-e)>=(e-lo):trade(i,e,lo,ah,'A')
            break
          top=max(top,h[i])
  # B
  a=np.where(A)[0]
  if c[a[-1]]-o[a[0]]>.5*rg:
    e0=ah-fr*rg
    for i in np.where((mm>=480)&(mm<1020))[0]:
      if h[i]>ah+.25*rg:break
      if l[i]<=e0:
        e=min(e0,o[i])
        if e>al:trade(i,e,al,ah,'B')
        break
for fr in(.705,.62,.79):
  out=[]
  for a,b in zip(st,en):
    if b-a<900:continue
    s=slice(a,b);yr=1970+int(t[b-1]/31556952)
    go(o[s],h[s],l[s],c[s],m[s],yr,fr,out,1);go(-o[s],-l[s],-h[s],-c[s],m[s],yr,fr,out,-1)
  r=pd.DataFrame(out,columns=['k','s','y','r','rr'])
  print('\nbelepo',fr);print('setup irany  db   atlagR     t   09-17  18-26  22-26(db)  nyero  cel/R')
  for k in'AB':
    for sd in(0,1,-1):
      x=r[(r.k==k)&((r.s==sd)|(sd==0))];z=x[x.y>=2022]
      print(k,{0:'mind',1:'vetel',-1:'eladas'}[sd].ljust(6),'%5d %+.3f %+5.2f %+.3f %+.3f %+.3f(%d) %3.0f%% %.1f'%(len(x),x.r.mean(),x.r.mean()/x.r.std()*len(x)**.5,x[x.y<2018].r.mean(),x[x.y>=2018].r.mean(),z.r.mean(),len(z),(x.r>0).mean()*100,x.rr.median()))
