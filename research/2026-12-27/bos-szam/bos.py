import numpy as np,glob,sys,pandas as pd
from numba import njit
def agg(a,s):
    k=(a[:,0]//s).astype(np.int64);i=np.r_[0,np.flatnonzero(np.diff(k))+1];e=np.r_[i[1:],len(a)]-1
    return np.c_[k[i]*s,a[i,1],np.maximum.reduceat(a[:,2],i),np.minimum.reduceat(a[:,3],i),a[e,4]]
def z5(s):
    z=[]
    for f in sorted(glob.glob(f'/home/claude/cvd/{s}USDT-5m-*.zip')):
        x=pd.read_csv(f,header=None,usecols=range(5),low_memory=False);x=x[pd.to_numeric(x[0],errors='coerce').notna()].astype(float);x[0]=np.where(x[0]>1e14,x[0]/1e6,x[0]/1e3);z.append(x)
    x=pd.concat(z).drop_duplicates(0).sort_values(0);return x.values
def m1(s):
    x=pd.read_csv(f'/home/claude/m1/{s}USDT.csv',header=None,low_memory=False);x=x[pd.to_numeric(x[0],errors='coerce').notna()].iloc[:,:5].astype(float);v=x.values
    if v[0,0]>1e14:v[:,0]/=1e6
    elif v[0,0]>1e11:v[:,0]/=1e3
    return v
@njit
def run(T,O,H,L,C,A,sec):
    n=len(C);fb=np.full(n,-1);le=-1;d=0;cnt=0;ph=pl=np.nan;uh=ul=False;out=[]   # ph/pl last confirmed swing, uh/ul still unbroken
    exh=-1e18;exl=1e18
    for i in range(30,n):
        if T[i]-T[i-1]>5*86400: d=0;cnt=0;uh=ul=False;exh=-1e18;exl=1e18;continue
        c=i-5   # swing confirmed by the candle that has just closed
        if H[c]==H[c-5:i+1].max(): ph=H[c];uh=True
        if L[c]==L[c-5:i+1].min(): pl=L[c];ul=True
        exh=max(exh,H[i]);exl=min(exl,L[i])
        for s in (1,-1):
            lev=ph if s>0 else pl;ok=uh if s>0 else ul
            if not ok or (C[i]-lev)*s<=0: continue
            if s>0:uh=False
            else:ul=False
            if d==s:
                cnt+=1
                if cnt==1 and len(out): fb[len(out)-1]=i
            else:
                if d!=0: out.append((i,s,lev,float(cnt),exl if s>0 else exh))
                d=s;cnt=0
                if s>0: exh=H[i]
                else: exl=L[i]
                if s>0: exh=H[i]
            # extreme of the leg: reset the side we now move towards; the opposite side restarts at the flip
            if s>0 and len(out) and out[-1][0]==i: exh=H[i]
            if s<0 and len(out) and out[-1][0]==i: exl=L[i]
    return out,fb
@njit
def race(T,H,L,i,p,s,w):
    for j in range(i,min(i+200,len(H))):
        if T[j]-T[j-1]>5*86400:return 0
        a=(H[j]>=p+w) if s>0 else (L[j]<=p-w);b=(L[j]<=p-w) if s>0 else (H[j]>=p+w)
        if a and b:return 0
        if a:return 1
        if b:return -1
    return 0
@njit
def trade(T,O,H,L,C,i,e,s,stop,rr,cost,lim):
    r=(e-stop)*s
    if r<=0:return np.nan,i
    g=e+s*rr*r;n=min(i+200,len(C)-1)
    for j in range(i,n):
        if T[j]-T[j-1]>5*86400:return np.nan,j
        if (L[j]<=stop if s>0 else H[j]>=stop):
            x=stop if (lim and j==i) else (min(stop,O[j]) if s>0 else max(stop,O[j]));return ((x-e)*s-cost)/r,j
        if not(lim and j==i) and (H[j]>=g if s>0 else L[j]<=g):return (rr*r-cost)/r,j
    return ((C[n]-e)*s-cost)/r,n
def atr(a):
    h,l,c=a[:,2],a[:,3],a[:,4];pc=np.r_[c[0],c[:-1]];t=np.maximum(h-l,np.maximum(abs(h-pc),abs(l-pc)));return pd.Series(t).ewm(alpha=1/14,adjust=False).mean().values
E=[];X=[]
names=['GOLD','BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX','EUR']
for m in names:
    if m=='GOLD': b=np.fromfile('/tmp/g1m.bin').reshape(-1,5) if (np.fromfile('/tmp/g1m.bin',count=1)[0]>1e8) else None
    elif m in('BTC','ETH'): b=m1(m)
    else: b=z5(m)
    print(m,pd.to_datetime(b[0,0],unit='s'),pd.to_datetime(b[-1,0],unit='s'),b[0],flush=True)
    for tf,sec in(('15p',900),('1ó',3600),('4ó',14400)):
        a=agg(b,sec);T,O,H,L,C=a.T.copy();A=atr(a);ev,fb=run(T,O,H,L,C,A,sec);N=len(C);busy={}
        for q,(i,s,lev,cnt,ext) in enumerate(ev):
            i=int(i);s=int(s)
            if i+5>=N:continue
            bb=np.nan
            if q+1<len(ev): bb=1. if ev[q+1][3]>=1 else 0.     # a break in the new direction came before the structure turned back
            hold=all((C[i+1:i+4]-lev)*s>0)
            j4=int(fb[q]) if q<len(fb) else -1
            r4=race(T,H,L,j4+1,C[j4],s,2*A[j4]) if 0<j4<N-5 else 0
            leg=(lev-ext)*s/A[i];pi=int(ev[q-1][0]) if q else i-1;pe=(ev[q-1][4] if q else ext);dur=i-pi;body=(C[i]-O[i])*s/A[i];size=abs(pe-ext)/A[i]
            r2=race(T,H,L,i+4,C[i+3],s,2*A[i+3]) if hold else 0
            E.append((m,tf,T[i],s,cnt,race(T,H,L,i+1,C[i],s,2*A[i]),bb,hold,r2,r4,size,dur,body,j4>0))
            f=lambda p:max(.4,p*.00013) if m=='GOLD' else p*(.0007 if m in('BTC','ETH') else .00015 if m=='EUR' else .001)
            pts=[('L1',i+1,O[i+1],0)]
            if hold:
                pts.append(('L2',i+4,O[i+4],0))
                for j in range(i+4,min(i+52,N-1)):
                    if (L[j]<=lev if s>0 else H[j]>=lev):
                        pts.append(('L3',j,min(lev,O[j]) if s>0 else max(lev,O[j]),1));break
            if 0<j4<N-5: pts.append(('L4',j4+1,O[j4+1],0))
            for nm,k,e,lim in pts:
                for sn,st in(('2ATR',e-s*2*A[k-1]),('szélső',ext-s*.1*A[i])):
                    for rr in(2.,3.):
                        key=(nm,sn,rr)
                        if busy.get(key,-1)>=k:continue
                        v,z=trade(T,O,H,L,C,k,e,s,st,rr,f(e),lim)
                        if np.isfinite(v):X.append((m,tf,nm,sn,rr,cnt,T[k],s,v));busy[key]=z
E=pd.DataFrame(E,columns='m tf t s n a b hold a2 a4 size dur body has4'.split());X=pd.DataFrame(X,columns='m tf l st rr n t s r'.split())
E.to_pickle('/tmp/E.pkl');X.to_pickle('/tmp/X.pkl');print(len(E),len(X))
