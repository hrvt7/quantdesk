import numpy as np,pandas as pd,numba,sys
COST=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
def load(p,ms):
    a=np.loadtxt(p,delimiter=',') if p.endswith('csv') else np.fromfile(p).reshape(-1,5)
    d=pd.DataFrame(a[:,1:5],columns=list('ohlc'),index=pd.to_datetime(a[:,0],unit='ms' if ms else 's',utc=True))
    return d.resample('5min').agg(dict(o='first',h='max',l='min',c='last')).dropna()
@numba.njit
def signals(o,h,l,c,atr,ctrl):
    n=len(c);S=[];P=3
    sh1=np.nan;sh0=np.nan;sl1=np.nan;sl0=np.nan;ih=0;il=0;bh=True;bl=True;pend=0;pi=0;pref=0
    for i in range(10,n):
        k=i-P
        if h[k]==h[k-P:i+1].max() and h[k]>h[k-P:k].max(): sh0=sh1;sh1=h[k];ih=k;bh=False
        if l[k]==l[k-P:i+1].min() and l[k]<l[k-P:k].min(): sl0=sl1;sl1=l[k];il=k;bl=False
        if ctrl:
            if not atr[i]>0: continue
            if l[i]>h[i-2] and c[i-1]-o[i-1]>=atr[i-1]: S.append((i,1,(l[i]+h[i-2])/2,l[i-9:i+1].min()))
            elif h[i]<l[i-2] and o[i-1]-c[i-1]>=atr[i-1]: S.append((i,-1,(h[i]+l[i-2])/2,h[i-9:i+1].max()))
            continue
        d=0
        if pend!=0 and i==pi+1: d=pend;ref=pref
        pend=0
        if not bh and c[i]>sh1 and sh1<sh0: bh=True;d=1;ref=ih;pend=1;pi=i;pref=ih
        elif not bl and c[i]<sl1 and sl1>sl0: bl=True;d=-1;ref=il;pend=-1;pi=i;pref=il
        if d>0 and l[i]>h[i-2]: S.append((i,1,(l[i]+h[i-2])/2,l[ref:i+1].min()));pend=0
        elif d<0 and h[i]<l[i-2]: S.append((i,-1,(h[i]+l[i-2])/2,h[ref:i+1].max()));pend=0
    return S
@numba.njit
def sim(o,h,l,c,atr,si,sd,sp,ss,allow,mode,cost):
    n=len(c);out=[];free=0;P=3
    for q in range(len(si)):
        j=si[q];s=sd[q];e=sp[q];st=ss[q]
        if j<free or allow[j]*s<0: continue
        R=s*(e-st)
        if not R>=0.5*atr[j] or not R>0: continue
        f=-1
        for k in range(j+1,min(j+25,n)):
            if s>0 and l[k]<e or s<0 and h[k]>e: f=k;break
            if s>0 and l[k]<=st or s<0 and h[k]>=st: break
        if f<0: continue
        tp=2.0 if mode==1 else 4.0 if mode==2 else 15.0;cur=st;best=0.0;res=np.nan;k=f
        if s>0 and l[f]<=st or s<0 and h[f]>=st: res=-1.0
        else:
            for k in range(f+1,min(f+289,n)):
                if s>0 and l[k]<=cur or s<0 and h[k]>=cur:
                    px=cur if (s>0 and o[k]>cur or s<0 and o[k]<cur) else o[k];res=s*(px-e)/R;break
                if s>0 and h[k]>=e+tp*R or s<0 and l[k]<=e-tp*R: res=tp;break
                mx=s*((h[k] if s>0 else l[k])-e)/R
                if mx>best: best=mx
                if mode==3:
                    if best>=2 and s*(e-cur)>0: cur=e
                    if best>=4 and k-P>f:
                        m=k-P
                        if s>0 and l[m]==l[m-P:k+1].min() and l[m]>cur: cur=l[m]
                        if s<0 and h[m]==h[m-P:k+1].max() and h[m]<cur: cur=h[m]
            if np.isnan(res): res=s*(c[k]-e)/R
        out.append((f,s,res-cost*e/R,k-f));free=k+1
    return out
rows=[]
for name,p,ms,cost in(('BTC','/home/claude/m1/BTCUSDT.csv',1,.0008),('ETH','/home/claude/m1/ETHUSDT.csv',1,.0008),('ARANY','/tmp/g1m.bin',0,.35/3600)):
    d=load(p,ms);o,h,l,c=[d[k].values for k in 'ohlc'];tr=np.maximum(h-l,np.maximum(abs(h-np.roll(c,1)),abs(l-np.roll(c,1))));atr=pd.Series(tr).rolling(14).mean().values
    dd=d.resample('1D').agg(dict(o='first',c='last')).dropna();bias=np.sign(dd.c-dd.o).shift(1);B=np.nan_to_num(bias.reindex(d.index.floor('1D')).values);half=d.index[len(d)//2]
    for cn,ctrl in(('jel',False),('C',True)):
        S=signals(o,h,l,c,atr,ctrl);si=np.array([x[0] for x in S]);sdir=np.array([x[1] for x in S]);sp=np.array([x[2] for x in S]);ss=np.array([x[3] for x in S])
        for fn,al in(('F',B),('N',np.zeros(len(c)))):
            for mode,kn in((1,'K1 2R'),(2,'K2 4R'),(3,'K3 video'),(4,'K4 15R')):
                T=pd.DataFrame(sim(o,h,l,c,atr,si,sdir,sp,ss,al,mode,cost*COST),columns=['i','s','r','bars']);ix=d.index[T.i.values.astype(int)];T['d']=ix.date;a=ix<half
                g=T.groupby('d').r.sum();rows.append((name,cn,fn,kn,len(S),len(T),round(100*(T.r>0).mean(),1),round(T.r.mean(),3),round(g.mean()/g.std()*np.sqrt(len(g)),1),round(T[a].r.mean(),3),round(T[~a].r.mean(),3),round(T[ix>=pd.Timestamp('2025-07-01',tz='UTC')].r.mean(),3),int(T.bars.median())))
T=pd.DataFrame(rows,columns='piac tipus irany ki jelek n nyero% R t fel1 fel2 2025-07ota gyertya'.split());pd.set_option('display.width',250);print(T.to_string(index=False))
ok=(T.R>0.05)&(T.n>=100)&(T.fel1>0)&(T.fel2>0)&(T.t>=3.5);print('\natment:',int(ok.sum()),'/',len(T))
