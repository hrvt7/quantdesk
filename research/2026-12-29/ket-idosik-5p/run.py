import numpy as np,pandas as pd,gzip,json,numba,itertools
def qqq():
    r=[json.loads(x) for x in gzip.open('/mnt/user-data/uploads/projects/mt5-quant-engine/research/pmh_retest/data/QQQ_5min.jsonl.gz','rt')]
    d=pd.DataFrame(r)[['t','o','h','l','c']];d.index=pd.to_datetime(d.t,utc=True).dt.tz_convert('America/New_York');d=d.drop(columns='t')
    m=d.index.hour*60+d.index.minute;return d[(m>=570)&(m<960)]
def gold():
    g=np.fromfile('/tmp/g1m.bin').reshape(-1,5);d=pd.DataFrame(g[:,1:],columns=list('ohlc'),index=pd.to_datetime(g[:,0],unit='s',utc=True))
    d=d.resample('5min').agg(dict(o='first',h='max',l='min',c='last')).dropna();d.index=d.index.tz_convert('Europe/Vienna');return d
@numba.njit
def sim(o,h,l,c,sig,xsig,ok,eod,stopd,cost,tp):
    n=len(c);out=[];i=0
    while i<n-1:
        s=sig[i]
        if s==0 or not ok[i] or eod[i]: i+=1;continue
        e=o[i+1];R=stopd[i]
        if not R>0: i+=1;continue
        st=e-s*R;res=np.nan;j=i+1
        while j<n:
            if s>0 and l[j]<=st or s<0 and h[j]>=st: res=-1.0-(0.0 if (s>0 and o[j]>st or s<0 and o[j]<st) else abs(o[j]-st)/R);break
            if tp>0 and (s>0 and h[j]>=e+tp*R or s<0 and l[j]<=e-tp*R): res=tp;break
            if eod[j] or j==n-1: res=s*(c[j]-e)/R;break
            if tp==0 and xsig[j]==-s:
                res=s*(o[j+1]-e)/R if j+1<n else s*(c[j]-e)/R;j+=1;break
            j+=1
        out.append((i,s,min(res,15.0)-cost*e/R,j-i));i=j
    return out
def run(name,d,win,allday,eodf,costfrac):
    o,h,l,c=[d[k].values for k in 'ohlc'];day=pd.Series(d.index.date,index=d.index)
    dc=d.c.groupby(day.values).last();dt=np.sign(dc-dc.ewm(span=20,adjust=False).mean()).shift(1);dt[:25]=0;D=day.map(dt).values
    hc=d.c.resample('1h').last().dropna();ht=np.sign(hc-hc.ewm(span=50,adjust=False).mean());ht[:60]=0
    H=ht.shift(1).reindex(d.index.floor('1h')).values;H=np.nan_to_num(H)
    tr=np.maximum(h-l,np.maximum(abs(h-np.roll(c,1)),abs(l-np.roll(c,1))));atr=pd.Series(tr).rolling(14).mean().values
    e9=d.c.ewm(span=9,adjust=False).mean().values;e21=d.c.ewm(span=21,adjust=False).mean().values;df=np.sign(e9-e21);s1=np.where(df!=np.roll(df,1),df,0);s1[:30]=0
    hh=d.h.rolling(20).max().shift(1).values;ll=d.l.rolling(20).min().shift(1).values;b=np.where(c>hh,1,np.where(c<ll,-1,0));s2=np.where(b!=np.roll(b,1),b,0);s2[:30]=0
    h10=d.h.rolling(10).max().shift(1).values;l10=d.l.rolling(10).min().shift(1).values;x2=np.where(c<l10,-1,np.where(c>h10,1,0))
    lo3=d.l.rolling(3).min().values;hi3=d.h.rolling(3).max().values
    eod=eodf(d.index);half=d.index[len(d)//2];rows=[]
    for sn,sg,xs in(('S1',s1,s1),('S2',s2,x2)):
        sd=np.where(sg>0,np.maximum(c-lo3,0.5*atr),np.maximum(hi3-c,0.5*atr))
        for xn,tp in(('X1',0.0),('X2',2.0)):
            for tn,ok in(('T1',win(d.index)),('T0',allday(d.index))):
                for fn in'FNE':
                    al=D*H*(D==H);g=sg if fn=='N' else np.where((sg==al)&(al!=0),sg,0) if fn=='F' else np.where((sg==-al)&(al!=0),sg,0)
                    t=sim(o,h,l,c,g.astype(np.float64),xs.astype(np.float64),ok,eod,sd,costfrac,tp)
                    if not t: continue
                    T=pd.DataFrame(t,columns=['i','s','r','bars']);T['d']=d.index[T.i.values.astype(int)].date;T['a']=d.index[T.i.values.astype(int)]<half
                    dd=T.groupby('d').r.sum();tt=dd.mean()/dd.std()*np.sqrt(len(dd));rows.append((name,sn,xn,tn,fn,len(T),round(100*(T.r>0).mean(),1),round(T.r.mean(),3),round(tt,1),round(T[T.a].r.mean(),3),round(T[~T.a].r.mean(),3),round(T.r.max(),1),int(T.bars.median())))
    return rows
m=lambda i:i.hour*60+i.minute
R=run('QQQ',qqq(),lambda i:np.asarray((m(i)>=570)&(m(i)<750)),lambda i:np.asarray((m(i)>=570)&(m(i)<930)),lambda i:np.asarray(m(i)>=955),0.0001)
R+=run('ARANY',gold(),lambda i:np.asarray(((m(i)>=540)&(m(i)<720))|((m(i)>=930)&(m(i)<1110))),lambda i:np.asarray((m(i)>=480)&(m(i)<1260)),lambda i:np.asarray(m(i)>=1315),0.35/3600)
T=pd.DataFrame(R,columns='piac jel ki ido szuro n nyero% R t fel1 fel2 max gyertya'.split());pd.set_option('display.width',250);print(T.to_string(index=False))
T['ok']=(T.R>0.05)&(T.n>=100)&(T.fel1>0)&(T.fel2>0)&(T.t>=3.5);print('\natment:',int(T.ok.sum()),'/',len(T));print(T[T.ok].to_string(index=False))
