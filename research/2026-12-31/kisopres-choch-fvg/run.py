import numpy as np,pandas as pd,numba,sys
a=pd.read_csv(sys.argv[1] if len(sys.argv)>1 else '/tmp/goldutc.csv',header=None,names=list('tohlc')).drop_duplicates('t').sort_values('t')
m=a.set_index(pd.to_datetime(a.t,unit='s',utc=True));mt=a.t.values.astype(np.int64);M=[a[k].values.astype(float) for k in 'ohlc']
@numba.njit
def signals(h,l,c,atr,W,LB):
    n=len(c);S=[];big=np.zeros(n,np.int64);nb=0;ph=np.zeros(n,np.int64);np_=0;act=False;st=0;lo=0.;lb=0;lv=0.;top=0.
    for i in range(60,n-1):
        k=i-3
        if h[k]>=h[k-3:i+1].max() and h[k]>h[k-3:k].max(): ph[np_]=k;np_+=1
        hit=-1;q=0
        for z in range(nb):
            p=big[z]
            if l[i]<l[p]:
                hit=max(hit,p);continue
            if i-p<=LB: big[q]=p;q+=1
        nb=q
        k=i-W
        if k>=W and l[k]<l[k-W:k].min() and l[k]<=l[k+1:i+1].min(): big[nb]=k;nb+=1
        if hit>=0:
            act=True;st=i;lv=l[hit];top=h[hit:i+1].max();lo=l[i];lb=i
        if not act: continue
        if l[i]<lo: lo=l[i];lb=i
        if i-st>48: act=False;continue
        q=np_-1
        while q>=0 and ph[q]>=lb: q-=1
        if q<0 or i<=lb: continue
        x=h[ph[q]]
        if c[i]>x and c[i]>lv:
            act=False;g1=-1;g2=-1
            for z in range(max(lb+1,2),i+2):
                if l[z]-h[z-2]>=0.1*atr[i]:
                    if g1<0: g1=z
                    g2=z
            if g1<0: continue
            S.append((i+1,h[g1-2],l[g1],h[g2-2],l[g2],lo,top,atr[i]))
    return S
@numba.njit
def leave(o,h,l,c,f,e,stop,tgt,end,same):
    R=e-stop
    if same and l[f]<=stop: return -1.0,f
    for k in range(f+1,end):
        if l[k]<=stop: return (min(stop,o[k])-e)/R,k
        if h[k]>=tgt: return (tgt-e)/R,k
    k=end-1;return (c[k]-e)/R,k
@numba.njit
def sim(o,h,l,c,O,H,L,C,ix,S,gap,ent,stp,tm,cost,seed):
    np.random.seed(seed);n=len(C);N=len(c);out=[];free=0
    for q in range(len(S)):
        i,b1,t1,b2,t2,lo,top,A=S[q];i=int(i)
        if ix[i+1]<free: continue
        gb,gt=(b1,t1) if gap==1 else (b2,t2)
        stop=(gb if stp==1 else lo)-0.1*A;f=-1;e=0.;last=min(i+49,n-2)
        if ent==1:
            e=(gb+gt)/2
            if e-stop<0.25*A: continue
            tgt=top if tm==1 else e+2*(e-stop)
            if tgt-e<(e-stop): continue
            for k in range(ix[i+1],ix[last+1]):
                if l[k]<e: f=k;break
                if h[k]>=tgt: break
            if f<0: continue
            e=min(e,o[f])
        else:
            touch=False
            for j in range(i+1,last+1):
                if tm==1 and H[j]>=top: break
                if L[j]<=gt: touch=True
                if C[j]<stop: break
                if touch and C[j]>O[j] and C[j]>H[j-1]:
                    f=ix[j+1];break
            if f<0 or f>=N: continue
            e=o[f]
            if e-stop<0.25*A: continue
            tgt=top if tm==1 else e+2*(e-stop)
            if tgt-e<(e-stop): continue
        R=e-stop;j=np.searchsorted(ix,f);end=ix[min(j+96,n)];r,x=leave(o,h,l,c,f,e,stop,tgt,end,True)
        v=0.
        for _ in range(5):
            z=np.random.randint(100,n-100);p=o[ix[z]];d=R*p/e if p>0 else R*p/e
            d=abs(R*p/e);w,_x=leave(o,h,l,c,ix[z],p,p-d,p+(tgt-e)/R*d,ix[z+96],True);v+=(w-cost*abs(p)/d)/5
        out.append((f,r,cost*abs(e)/R,v,(tgt-e)/R));free=x+1
    return out
def run(tf,W):
    d=m.resample(tf).agg(dict(o='first',h='max',l='min',c='last')).dropna();ts=d.index.as_unit('s').asi8 if hasattr(d.index,'as_unit') else d.index.asi8//10**9
    ix=np.append(np.searchsorted(mt,ts),len(mt)).astype(np.int64);v=[d[k].values for k in 'ohlc'];pc=np.r_[v[3][0],v[3][:-1]]
    atr=pd.Series(np.maximum(v[1]-v[2],np.maximum(abs(v[1]-pc),abs(v[2]-pc)))).rolling(14).mean().bfill().values;return d,ix,v,atr
T=lambda v:(-v[0],-v[2],-v[1],-v[3])
rows=[];keep={}
if __name__=='__main__':
  for tf,W in(('15min',20),('1h',12)):
    d,ix,v,atr=run(tf,W);sg={}
    for key,w in(('N',W),('K',3)):
        for s in(1,-1):
            x=tuple(v) if s==1 else T(v);sg[key,s]=np.array(signals(x[1],x[2],x[3],atr,w,480))
    half=m.index[len(m)//2]
    print(tf,'jelek',{k:len(x) for k,x in sg.items()})
    for gap in(1,2):
      for ent in(1,2):
        for stp in(1,2):
          for tm in(1,2):
            z={}
            for key in 'NK':
                t=[]
                for s in(1,-1):
                    mm=tuple(M) if s==1 else T(M);x=tuple(v) if s==1 else T(v)
                    t+=[(*y,s) for y in sim(*mm,*x,ix,sg[key,s],gap,ent,stp,tm,.35/3600,7)]
                z[key]=pd.DataFrame(t,columns='i r k v rr s'.split()).sort_values('i')
            D=z['N'];D['t']=m.index[D.i.values.astype(int)];D['R']=D.r-D.k;g=D.groupby(D.t.dt.date).R.sum();a=D.t<half;K=z['K'];keep[tf,gap,ent,stp,tm]=D
            rows.append((tf,f'G{gap}',f'E{ent}',f'S{stp}',f'T{tm}',len(D),round(100*(D.R>0).mean(),1),round(D.rr.median(),1),round(D.R.mean(),3),round(g.mean()/g.std()*np.sqrt(len(g)),1),round(D.r.mean(),3),round((D.r-2*D.k).mean(),3),round(D.v.mean(),3),round((K.r-K.k).mean(),3),len(K),round(D[a].R.mean(),3),round(D[~a].R.mean(),3),round(D[D.t>='2022'].R.mean(),3),round(D[D.s==1].R.mean(),3),round(D[D.s==-1].R.mean(),3)))
  R=pd.DataFrame(rows,columns='tf res be stop cel n nyero% RR R t dijnelkul dupladij veletlen kis_alj nK fel1 fel2 2022tol vetel eladas'.split());pd.set_option('display.width',260);print(R.to_string(index=False))
  ok=(R.R>.05)&(R.n>=100)&(R.fel1>0)&(R.fel2>0)&(R.t>=3)&(R.R>R.veletlen)&(R.R>R.kis_alj);print('atment',int(ok.sum()),'/',len(R))
  pd.to_pickle(keep,'/tmp/kcf.pkl')
