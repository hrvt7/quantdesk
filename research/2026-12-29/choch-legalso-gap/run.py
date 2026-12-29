import numpy as np,pandas as pd,numba,sys
COST=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
def load(p,ms):
    a=np.loadtxt(p,delimiter=',') if p.endswith('csv') else np.fromfile(p).reshape(-1,5)
    d=pd.DataFrame(a[:,1:5],columns=list('ohlc'),index=pd.to_datetime(a[:,0],unit='ms' if ms else 's',utc=True))
    return d.resample('5min').agg(dict(o='first',h='max',l='min',c='last')).dropna()
@numba.njit
def signals(h,l,c):   # long side only; the short side runs on negated prices
    n=len(c);S=[];P=3;sh1=np.nan;sh0=np.nan;ih=0;br=True;piv=np.zeros(n,np.int64);npv=0
    pend=-1;pref=0
    for i in range(10,n):
        k=i-P
        if h[k]==h[k-P:i+1].max() and h[k]>h[k-P:k].max(): sh0=sh1;sh1=h[k];ih=k;br=False
        if l[k]==l[k-P:i+1].min() and l[k]<l[k-P:k].min(): piv[npv]=k;npv+=1
        now=-1
        if pend==i-1: now=pref;pend=-1
        if not br and c[i]>sh1 and sh1<sh0: br=True;pend=i;pref=ih;now=ih;lvl=sh1
        if now<0: continue
        lo=now+int(np.argmin(l[now:i+1]));g=-1
        for m in range(max(lo+1,2),i+1):
            if l[m]>h[m-2]:
                mid=(l[m]+h[m-2])/2
                if m<i and l[m+1:i+1].min()<=mid: continue
                g=m;break
        if g<0: continue
        # the gap found on the breaking candle wins; the next candle only counts when that one had none
        if pend==i: pend=-1
        T=np.nan;q=npv-1
        while q>=0 and piv[q]>=i-864:
            x=l[piv[q]]
            if x>lvl and x>c[i] and (np.isnan(T) or x<T): T=x
            q-=1
        S.append((i,(l[g]+h[g-2])/2,h[g-2]-(l[g]-h[g-2]),l[lo],T))
    return S
@numba.njit
def one(o,h,l,c,f,e,st,tgt,be,same):
    n=len(c);R=e-st;cur=st
    if same and l[f]<=st: return -1.0,f
    for k in range(f+1,min(f+289,n)):
        if l[k]<=cur: return (min(cur,o[k])-e)/R,k
        if h[k]>=tgt: return (tgt-e)/R,k
        if be and h[k]>=e+2*R: cur=max(cur,e)
    k=min(f+288,n-1);return (c[k]-e)/R,k
@numba.njit
def sim(o,h,l,c,atr,si,se,s1,s2,sT,allow,stop,tm,cost,seed):
    np.random.seed(seed);n=len(c);out=[];free=0
    for q in range(len(si)):
        j=si[q]
        if j<free or not allow[j]: continue
        e=se[q];st=s1[q] if stop==1 else s2[q];R=e-st
        if not R>=0.25*atr[j] or not R>0: continue
        if tm==2: tgt=e+4*R
        else:
            tgt=sT[q]
            if not tgt-e>=3*R: continue
        f=-1
        for k in range(j+1,min(j+145,n)):
            if l[k]<e: f=k;break
            if h[k]>=tgt: break
        if f<0: continue
        r,x=one(o,h,l,c,f,e,st,tgt,tm==3,True);v=0.0
        for _ in range(5):
            z=np.random.randint(50,n-300);p=c[z];a=R/atr[j]*atr[z]
            if not a>0: continue
            w,_x=one(o,h,l,c,z,p,p-a,p+(tgt-e)/R*a,tm==3,False);v+=(w-cost*abs(p)/a)/5
        out.append((f,r-cost*abs(e)/R,v,(tgt-e)/R,x-f));free=x+1
    return out
rows=[]
for name,p,ms,cost in(('BTC','/home/claude/m1/BTCUSDT.csv',1,.0008),('ETH','/home/claude/m1/ETHUSDT.csv',1,.0008),('ARANY','/tmp/g1m.bin',0,.35/3600)):
    d=load(p,ms);o,h,l,c=[d[k].values for k in 'ohlc'];pc=np.r_[c[0],c[:-1]];atr=pd.Series(np.maximum(h-l,np.maximum(abs(h-pc),abs(l-pc)))).rolling(14).mean().values
    dd=d.resample('1D').agg(dict(o='first',c='last')).dropna();B=np.nan_to_num(np.sign(dd.c-dd.o).shift(1).reindex(d.index.floor('1D')).values);half=d.index[len(d)//2]
    side={1:(o,h,l,c),-1:(-o,-l,-h,-c)};sig={s:[np.array(x) for x in zip(*signals(*side[s][1:]))] for s in side}
    for stop in(1,2):
        for tm in(1,2,3):
            for fn in 'NF':
                t=[]
                for s in side:
                    al=np.ones(len(c),bool) if fn=='N' else B*s<0;i,e,a,b,T=sig[s]
                    t+=[(*x,s) for x in sim(*side[s],atr,i,e,a,b,T,al,stop,tm,cost*COST,7)]
                T=pd.DataFrame(t,columns='i r v rr bars s'.split()).sort_values('i');ix=d.index[T.i.values.astype(int)];T['d']=ix.date;a=ix<half
                g=T.groupby('d').r.sum();rows.append((name,f'S{stop}',f'T{tm}',fn,len(T),round(100*(T.r>0).mean(),1),round(T.rr.median(),1),round(T.r.mean(),3),round(g.mean()/g.std()*np.sqrt(len(g)),1),round(T.v.mean(),3),round(T[a].r.mean(),3),round(T[~a].r.mean(),3),round(T[ix>=pd.Timestamp('2025-07-01',tz='UTC')].r.mean(),3)))
T=pd.DataFrame(rows,columns='piac stop cel irany n nyero% cel_R R t veletlen fel1 fel2 2025-07ota'.split());pd.set_option('display.width',250);print(T.to_string(index=False))
ok=(T.R>0.05)&(T.n>=100)&(T.fel1>0)&(T.fel2>0)&(T.t>=3.5)&(T.R>T.veletlen);print('\natment:',int(ok.sum()),'/',len(T))
