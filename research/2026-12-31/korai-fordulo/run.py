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
NAMES="F1 F2 F3 F4 F5 K2 K3 K4 O2".split()
for w in(2,):
 for sd in(1,-1):
  o,h,l,c=P if sd>0 else(-P[0],-P[2],-P[1],-P[3])
  A=agg(q//900,o,h,l,c);F=agg(q//14400,o,h,l,c)
  ph,pl=piv(F[3],w),piv(-F[4],w);p15=piv(A[3],2);nA=len(A[0]);H,L,C,Op=A[3],A[4],A[5],A[2];EM=pd.Series(C).ewm(span=20,adjust=False).mean().to_numpy();pc=np.r_[C[0],C[:-1]];AT=pd.Series(np.maximum(H-L,np.maximum(abs(H-pc),abs(L-pc)))).rolling(14).mean().bfill().to_numpy()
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
    z=bt
    while z>b and H[z]<hi:z-=1
    lw=z+int(np.argmin(L[z:bt+1]));done=set();i=bt
    while i<min(end,nA-2) and len(done)<len(NAMES):
      if L[i]<lo:break
      if L[i]<L[lw]:lw=i
      if i>lw:
        r0=p15[i];f1=r0>=0 and C[i]>H[r0];f2=C[i]>H[i-4:i].max();e=EM[i];f4=C[i]>e and C[i-1]<=EM[i-1]
        lasth=(A[6][i]%4==3);f3=False
        if lasth and i>=8:
          f3=C[i]>H[i-7:i-3].max()
        f5=C[i]>=L[lw]+.25*(hi-L[lw]);g=int(f1)+int(f2)+int(f3)+int(f5)+int(C[i]>e)
        r=r0
        while r>=lw and r>0:r=p15[r-1]
        o2=r>=0 and C[i]>H[r]
        for nm,ok in zip(NAMES,(f1,f2,f3,f4,f5,g>=2,g>=3,g>=4,o2)):
          if not ok or nm in done:continue
          done.add(nm);k=A[1][i];en=o[k];st=L[lw]
          if en-st<.25*AT[i]:continue
          R.append((nm+' 2R',sd,int(t[k]),ex(k,en,st,en+2*(en-st),o,h,l,c),en-st,abs(en)))
          if hi-en>=en-st:R.append((nm+' H',sd,int(t[k]),ex(k,en,st,hi,o,h,l,c),en-st,abs(en)))
      i+=1
r=pd.DataFrame(R,columns='v s t r rk en'.split());r['n']=r.r-.0002*r.en/r.rk;r['y']=1970+(r.t/31556952).astype(int);r.to_pickle('/tmp/korai.pkl')
print('valtozat    db  nyero netto   t   09-17  18-26  22tol  vetel eladas stop$ (3600)')
for v,x in sorted(r.groupby('v'),key=lambda z:-z[1].n.mean()):
  print(v.ljust(8),'%5d %3.0f%% %+.3f %+.1f %+.3f %+.3f %+.3f %+.3f %+.3f %.0f'%(len(x),(x.n>0).mean()*100,x.n.mean(),x.n.mean()/x.n.std()*len(x)**.5,x[x.y<2018].n.mean(),x[x.y>=2018].n.mean(),x[x.y>=2022].n.mean(),x[x.s>0].n.mean(),x[x.s<0].n.mean(),(x.rk/x.en).median()*3600))
