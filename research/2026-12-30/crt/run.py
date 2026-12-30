import pandas as pd,numpy as np
d=pd.read_csv('/tmp/goldm1.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype('int64');O,H,L,C=[d[k].to_numpy() for k in(1,2,3,4)]
q=t+7*3600;day=q//86400;b4=q//14400;b15=q//900
def agg(k):
  u,i=np.unique(k,return_index=True);e=np.append(i[1:],len(t))
  return u,i,e,O[i],np.maximum.reduceat(H,i),np.minimum.reduceat(L,i),C[e-1]
D=agg(day);F=agg(b4);dd=pd.Index(D[0]);good=(D[2]-D[1])>600
R=[]
def run(sd,COST):
  o,h,l,c=(O,H,L,C) if sd<0 else (-O,-L,-H,-C)
  Do,Dh,Dl,Dc=(D[3],D[4],D[5],D[6]) if sd<0 else(-D[3],-D[5],-D[4],-D[6])
  Fh,Fl=(F[4],F[5]) if sd<0 else(-F[5],-F[4])
  G=[k for k in range(len(D[0])) if good[k]];pos={D[0][k]:n for n,k in enumerate(G)}
  import bisect;gd=[D[0][k] for k in G]
  for x in range(1,len(F[0])):
    if F[2][x]-F[1][x]<120 or F[2][x-1]-F[1][x-1]<120 or F[0][x]-F[0][x-1]>13:continue
    ch,cl=Fh[x-1],Fl[x-1];i,e=F[1][x],F[2][x]
    if Fh[x]<=ch or o[i]>ch:continue
    n=bisect.bisect_left(gd,F[0][x]//6)
    if n<2:continue
    p,pp=G[n-1],G[n-2]
    bias=['NONE']+(['RED'] if Dc[p]<Do[p] else [])+(['CRT'] if Dh[p]>Dh[pp] and Dc[p]<Dh[pp] else [])
    # walk
    top=-1e9;tl=None;armed=False;j=i;fill=None;low=0
    lo15=None
    while j<e:
      if armed:
        en=(top+low)/2
        if h[j]>top:armed=False
        elif h[j]>=en:fill=(j,max(en,o[j]));break
        else:low=min(low,l[j])
      if not armed:
        if h[j]>top and h[j]>ch:
          top=h[j];tj=j
        if top>ch:
          if j+1==len(t) or b15[j+1]!=b15[j]:
            s=np.searchsorted(b15,b15[tj]);k=np.searchsorted(b15,b15[tj],'right')
            if c[j]<ch and b15[j]>b15[tj] and c[j]<l[s:k].min():
              armed=True;low=l[tj:j+1].min()
      j+=1
    if not fill:continue
    j,en=fill;rk=top-en
    if rk<=0:continue
    for nm,tg in(('4H',cl),('NAPI',min(cl,Dl[p]))):
      if (en-tg)<rk:continue
      r=None;k=j
      while k<len(t) and t[k]<t[j]+86400:
        if h[k]>=top:r=-1 if o[k]<top or k==j else (en-o[k])/rk;break
        if k>j and l[k]<=tg:r=(en-tg)/rk;break
        k+=1
      if r is None:r=(en-c[k-1])/rk
      y=1970+int(t[j]/31556952)
      for b in bias:R.append((b,nm,sd,y,r-COST*abs(en)/rk,(en-tg)/rk))
for cost in(.0002,0):
  R.clear();run(-1,cost);run(1,cost)
  r=pd.DataFrame(R,columns=['b','n','s','y','r','rr']);print('\nkoltseg',cost);print('irany cel  oldal    db   atlagR    t   09-17  18-26  22-26(db) nyero cel/R')
  for b in('CRT','RED','NONE'):
    for nm in('4H','NAPI'):
      for s in(0,-1,1):
        x=r[(r.b==b)&(r.n==nm)&((r.s==s)|(s==0))];z=x[x.y>=2022]
        print(b.ljust(5),nm.ljust(4),{0:'mind',1:'vetel',-1:'eladas'}[s].ljust(6),'%5d %+.3f %+5.2f %+.3f %+.3f %+.3f(%d) %3.0f%% %.1f'%(len(x),x.r.mean(),x.r.mean()/x.r.std()*len(x)**.5,x[x.y<2018].r.mean(),x[x.y>=2018].r.mean(),z.r.mean(),len(z),(x.r>0).mean()*100,x.rr.median()))
