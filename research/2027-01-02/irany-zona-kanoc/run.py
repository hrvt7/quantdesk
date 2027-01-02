import numpy as np, pandas as pd, sys
def load(s):
    a=np.fromfile(f'/tmp/sf/{s}.f64').reshape(-1,7); x=pd.DataFrame(a[:,:5],columns=list('tohlc')); x['t']=x.t.astype('int64'); return x
def agg(x,sec):
    g=x.groupby(x.t//sec*sec); return pd.DataFrame({'t':g.t.first()//sec*sec,'o':g.o.first(),'h':g.h.max(),'l':g.l.min(),'c':g.c.last()}).reset_index(drop=True)
def walk(m,o,h,l,c,t,i0,e,stop,tgt,tend):
    # m=+1 sell on raw prices, m=-1 buy: caller passes mirrored (negated) arrays so it is always a sell here
    for j in range(i0,len(t)):
        if h[j]>=stop: return e-max(stop,o[j])
        if l[j]<=tgt: return e-min(tgt,o[j])
        if t[j]+300>=tend or (j+1<len(t) and t[j+1]-t[j]>3*3600): return e-c[j]
    return e-c[-1]
def run(sym,cost):
    x=load(sym); gold=sym=='GOLD'
    vt=pd.to_datetime(x.t,unit='s',utc=True).dt.tz_convert('Europe/Vienna'); x['day']=vt.dt.strftime('%Y-%m-%d'); x['min']=vt.dt.hour*60+vt.dt.minute; x['dow']=vt.dt.dayofweek
    W=agg(x,7*86400).assign(); W['t']=W.t  # epoch weeks start Thursday -> shift to Monday
    xs=x.assign(tw=(x.t-4*86400)//(7*86400)); g=xs.groupby('tw'); W=pd.DataFrame({'end':(g.tw.first()+1)*7*86400+4*86400,'o':g.o.first(),'c':g.c.last()}).reset_index(drop=True)
    Dd=agg(x,86400); Dd['end']=Dd.t+86400; H4=agg(x,14400); H4['end']=H4.t+14400
    out=[]
    for day,d in x.groupby('day',sort=True):
        if gold and d.dow.iloc[0]>4: continue
        pre=d[d['min']<780]; post=d[(d['min']>=780)&(d['min']<1320)]
        if len(pre)<60 or len(post)<12: continue
        t13=int(post.t.iloc[0])
        w=W[W.end<=t13]; dd=Dd[Dd.end<=t13]; h4=H4[H4.end<=t13]
        if len(w)<2 or len(dd)<2 or len(h4)<1: continue
        bias=0
        for m in(1,-1):
            wk=(m*(w.o.iloc[-1]-w.c.iloc[-1])>0) and (m*w.c.iloc[-1] < m*(min if m==1 else max)(w.o.iloc[-2],w.c.iloc[-2]))
            dy=(m*dd.h.iloc[-1]<m*dd.h.iloc[-2]) and (m*dd.l.iloc[-1]<m*dd.l.iloc[-2])
            if wk and dy and m*(h4.o.iloc[-1]-h4.c.iloc[-1])>0: bias=m
        q=agg(pre,900); body=(q.o-q.c).values
        anyd=1 if abs(body.max())>=abs(body.min()) else -1
        i1=int(x.index[x.t==t13][0]); seg=x.iloc[i1:i1+12*24+2]
        for mode,m in(('teljes',bias),('nelkul',anyd)):
            if m==0: continue
            k=int(np.argmax(m*body))
            if m*body[k]<=0: continue
            sg=float(m)   # mirror so that it is always a sell: price' = m*price for m=1, for buy use -price
            f=(lambda v:v) if m==1 else (lambda v:-v)
            bot=f(q.o.iloc[k]); top=max(f(q.h.iloc[k] if m==1 else q.l.iloc[k]), f((q.h if m==1 else q.l).iloc[k-1]) if k>0 else -1e18); ht=top-bot
            if ht<=0: continue
            mid=pre[pre.t>=q.t.iloc[k]+900]; hi_mid=f(mid.h if m==1 else mid.l)
            if len(mid) and hi_mid.max()>=bot: continue
            o=f(seg.o).values; c=f(seg.c).values; h=f(seg.h if m==1 else seg.l).values; l=f(seg.l if m==1 else seg.h).values; t=seg.t.values; mn=seg['min'].values
            n_in=len(post); touched=False; mx=-1e18; doneT=doneW=False
            for j in range(n_in):
                if h[j]>=bot:
                    if not touched:
                        touched=True
                        if not doneT:
                            e=max(bot,o[j]); st=top+.1*ht; doneT=True
                            if st-e>=.0005*abs(e):
                                for R in(3,2):
                                    p=walk(m,o,h,l,c,t,j+1,e,st,e-R*(st-e),t[j]+86400) if h[j]<st else e-max(st,o[j])   # entry bar: only the stop counts, its low may have come before the fill
                                    # same-bar: entry bar may also hit stop (checked in walk since j included)
                                    out.append((sym,mode,'erintes',R,day,t[j],p/(st-e),cost*abs(e)/(st-e)))
                    mx=max(mx,h[j])
                    if not doneW and c[j]<bot and c[j]<=(h[j]+l[j])/2 and j+1<len(t):
                        e=c[j]; st=mx+.1*ht; doneW=True
                        if st-e>=.0005*abs(e):
                            for R in(3,2): out.append((sym,mode,'kanoc',R,day,t[j],walk(m,o,h,l,c,t,j+1,e,st,e-R*(st-e),t[j]+86400)/(st-e),cost*abs(e)/(st-e)))
                if c[j]>top: break
                if doneT and doneW: break
    return out
rows=[]
for s,cst in(('BTC',.00075),('ETH',.00075),('GOLD',.0001)): rows+=run(s,cst); print(s,len(rows),file=sys.stderr)
r=pd.DataFrame(rows,columns=['sym','irany','belepo','R','day','t','raw','k']); r.to_csv('/tmp/sf/izk.csv',index=False)
def streak(v):
    m=c=0
    for a in v: c=c+1 if a<0 else 0; m=max(m,c)
    return m
def line(q,col):
    if len(q)<5: return f"n={len(q)}"
    mid=(q.t.min()+q.t.max())/2; s=q.groupby('day')[col].sum(); tt=s.mean()/(s.std(ddof=1)/len(s)**.5) if s.std()>0 else 0
    return f"n={len(q):5d} átlag {100*q[col].mean():+6.1f} € nyerő {100*(q[col]>0).mean():3.0f}% felek {100*q[q.t<mid][col].mean():+6.1f}/{100*q[q.t>=mid][col].mean():+6.1f} t {tt:+5.1f} bukósor {streak(q[col].values):2d}"
r['net']=r.raw-r.k; r['net2']=r.raw-2*r.k
for s in('BTC','ETH','GOLD','MIND'):
    print(f"\n== {s}")
    for ir in('teljes','nelkul'):
        for b in('kanoc','erintes'):
            for R in(3,2):
                q=r[(r.irany==ir)&(r.belepo==b)&(r.R==R)&((r.sym==s)|(s=='MIND'))].sort_values('t')
                print(f"{ir:7s} {b:8s} {R}R | {line(q,'net')} | költség nélkül {100*q.raw.mean():+6.1f} | dupla költség {100*q.net2.mean():+6.1f} | átlag költség {100*q.k.mean():4.1f}")
