import numpy as np,pandas as pd
d=pd.read_csv('/tmp/goldm1.csv',header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype(np.int64);P=[d[k].to_numpy() for k in(1,2,3,4)];N=len(t);q=t+7*3600
def agg(k,o,h,l,c):
  i=np.flatnonzero(np.append(True,k[1:]!=k[:-1]));e=np.append(i[1:],N)
  return i,e,o[i],np.maximum.reduceat(h,i),np.minimum.reduceat(l,i),c[e-1],k[i]
def piv(h,w):
  n=len(h);ok=np.zeros(n,bool);r=pd.Series(h).rolling(2*w+1).max().to_numpy()
  ok[w:n-w]=h[w:n-w]>=r[2*w:];last=np.full(n,-1);cur=-1
  for j in range(n):
    if j-w>=0 and ok[j-w]:cur=j-w
    last[j]=cur
  return last
def ex(j,en,st,tg,o,h,l,c,first=True):
  rk=en-st;e=np.searchsorted(t,t[j]+10*86400);a=j if first else j+1
  for s in range(a,e,3000):
    H=h[s:min(e,s+3000)]>=tg;L=l[s:min(e,s+3000)]<=st;m=H|L
    if m.any():
      k=s+int(m.argmax())
      return ((min(o[k],st) if k>j else st)-en)/rk if l[k]<=st else (tg-en)/rk
  return (c[e-1]-en)/rk
R=[]
for w in(2,3):
 for sd in(1,-1):
  o,h,l,c=P if sd>0 else(-P[0],-P[2],-P[1],-P[3])
  A=agg(q//900,o,h,l,c);F=agg(q//14400,o,h,l,c)
  ph,pl=piv(F[3],w),piv(-F[4],w);p15=piv(A[3],2);nA=len(A[0]);H,L,C,Op=A[3],A[4],A[5],A[2]
  s=0;shifts=[]
  for x in range(len(F[0])):
    if s>=0 and pl[x]>=0 and F[5][x]<F[4][pl[x]]:s=-1;shifts.append((x,-1))
    elif s<=0 and ph[x]>=0 and F[5][x]>F[3][ph[x]]:
      if s<0:shifts.append((x,1))
      s=1
  for n,(x,s) in enumerate(shifts):
    if s<0:continue
    a=shifts[n-1][0];p=ph[x];lo=F[4][min(p,x):x+1].min();b=np.searchsorted(A[0],F[1][x]) 
    end=np.searchsorted(A[0],F[1][shifts[n+1][0]]) if n+1<len(shifts) else nA
    hi=F[3][p:x+1].max();y=1970+int(t[min(F[1][x],N-1)]/31556952);bt=None;i=b
    while i<min(end,nA-1):   # big 50
      m=(hi+lo)/2
      if L[i]<=m:bt=i;break
      hi=max(hi,H[i]);i+=1
    if bt is None:continue
    m=(hi+lo)/2;k=A[0][bt]+int((l[A[0][bt]:A[1][bt]]<=m).argmax());en=min(m,o[k])
    if en>lo:R.append((w,'BIG50',sd,y,ex(k,en,lo,en+2*(en-lo),o,h,l,c,False),en-lo,abs(en)))
    # pullback low since the big high
    z=bt
    while z>b and H[z]<hi:z-=1
    lw=z+int(np.argmin(L[z:bt+1]));i=bt;st=3;sh=False
    while i<min(end,nA-2):
      if L[i]<lo:break
      if L[i]<L[lw]:lw=i;st=3
      if st==3:
        r=p15[i]
        while r>=lw and r>0:r=p15[r-1]
        if r>=0 and i>lw and C[i]>H[r]:
          st=4;top=H[lw:i+1].max();tch=False
          if not sh:
            sh=True;k=A[1][i];en=o[k];R.append((w,'SHIFT2',sd,y,ex(k,en,L[lw],en+2*(en-L[lw]),o,h,l,c),en-L[lw],abs(en))) if en>L[lw] else 0
      else:
        if not tch:
          if L[i]<=(top+L[lw])/2:tch=True
          else:top=max(top,H[i])
        if tch and C[i]>Op[i] and C[i]>H[i-1]:
          k=A[1][i];en=o[k]
          if en>L[lw]:R.append((w,'FULL',sd,y,ex(k,en,L[lw],en+2*(en-L[lw]),o,h,l,c),en-L[lw],abs(en)))
          break
      i+=1
r=pd.DataFrame(R,columns='w v s y r rk en'.split());r.to_pickle('/tmp/ketvaltas.pkl');r['n']=r.r-.0002*r.en/r.rk
print('w valtozat oldal  db  netto  t  brutto 09-17 18-26 22-26(db) nyero stop%')
for w in(2,3):
  for v in('FULL','SHIFT2','BIG50'):
    for s in(0,1,-1):
      x=r[(r.w==w)&(r.v==v)&((r.s==s)|(s==0))];u=x[x.y>=2022]
      print(w,v.ljust(6),{0:'mind',1:'vetel',-1:'eladas'}[s].ljust(6),'%4d %+.3f %+.2f %+.3f %+.3f %+.3f %+.3f(%d) %.0f%% %.2f'%(len(x),x.n.mean(),x.n.mean()/x.n.std()*len(x)**.5,x.r.mean(),x[x.y<2018].n.mean(),x[x.y>=2018].n.mean(),u.n.mean(),len(u),(x.r>0).mean()*100,(x.rk/x.en).median()*100))
