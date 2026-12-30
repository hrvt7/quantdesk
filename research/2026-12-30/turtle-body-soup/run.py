import pandas as pd,numpy as np
d=pd.read_csv('/tmp/goldm1.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype('int64');O,H,L,C=[d[k].to_numpy() for k in(1,2,3,4)];q=t+7*3600
def agg(k):
  u,i=np.unique(k,return_index=True);e=np.append(i[1:],len(t));return u,i,e,O[i],np.maximum.reduceat(H,i),np.minimum.reduceat(L,i),C[e-1]
F=agg(q//14400);Q=agg(q//900);R=[];body=0;back=0
for sd in(-1,1):
  o,h,l,c=(O,H,L,C) if sd<0 else(-O,-L,-H,-C)
  Fh,Fl=(F[4],F[5]) if sd<0 else(-F[5],-F[4]);qh,qc=(Q[4],Q[6]) if sd<0 else(-Q[5],-Q[6])
  def trade(nm,j,st,tg,s=-1):
    if j>=len(t):return
    x=o[j];r=(st-x) if s<0 else(x-st)
    if r<=0 or (x-tg if s<0 else tg-x)<r*.999:return
    k=j;v=None
    while k<len(t) and t[k]<t[j]+86400:
      if (h[k]>=st if s<0 else l[k]<=st):v=-1 if k==j or (o[k]<st if s<0 else o[k]>st) else (x-o[k])/r*(1 if s<0 else -1);break
      if (l[k]<=tg if s<0 else h[k]>=tg):v=abs(x-tg)/r;break
      k+=1
    if v is None:v=(x-c[k-1])/r*(1 if s<0 else -1)
    R.append((nm,sd if s<0 else -sd,1970+int(t[j]/31556952),v,.0002*abs(x)/r,abs(x-tg)/r))
  for x in range(1,len(F[0])):
    if F[2][x]-F[1][x]<120 or F[2][x-1]-F[1][x-1]<120 or F[0][x]-F[0][x-1]>13:continue
    ch,cl=Fh[x-1],Fl[x-1];i,e=F[1][x],F[2][x]
    if Fh[x]<=ch or o[i]>ch:continue
    a,b=np.searchsorted(Q[1],i),np.searchsorted(Q[1],e);mid=(ch+cl)/2
    n=next((n for n in range(a,b) if qh[n]>ch),None)
    if n is None or n+1>=len(Q[0]):continue
    if qc[n]<=ch:
      for nm,tg in(('KANOC alj',cl),('KANOC kozep',mid)):trade(nm,Q[2][n],qh[n],tg)
    else:
      body+=1;y=o[Q[2][n]];trade('KOVET',Q[2][n],mid,y+(y-mid),1)
      m=next((m for m in range(n+1,min(n+5,b)) if qc[m]<ch),None)
      if m is None or m+1>=len(Q[0]):continue
      back+=1;top=qh[n:m+1].max()
      for nm,tg in(('TESTES alj',cl),('TESTES kozep',mid)):trade(nm,Q[2][m],top,tg)
r=pd.DataFrame(R,columns='k s y g n rr'.split());r['r']=r.g-r.n
print('folotte zart',body,'visszazart 1 oran belul',back)
print('jel           oldal     db  dijnelkul  atlagR    t   09-17  18-26  22-26(db) nyero cel/R')
for k in('TESTES alj','TESTES kozep','KANOC alj','KANOC kozep','KOVET'):
  for s in(0,-1,1):
    x=r[(r.k==k)&((r.s==s)|(s==0))];z=x[x.y>=2022]
    print(k.ljust(13),{0:'mind',1:'vetel',-1:'eladas'}[s].ljust(6),'%5d %+.3f %+.3f %+5.1f %+.3f %+.3f %+.3f(%d) %3.0f%% %.1f'%(len(x),x.g.mean(),x.r.mean(),x.r.mean()/x.r.std()*len(x)**.5,x[x.y<2018].r.mean(),x[x.y>=2018].r.mean(),z.r.mean(),len(z),(x.r>0).mean()*100,x.rr.median()))
