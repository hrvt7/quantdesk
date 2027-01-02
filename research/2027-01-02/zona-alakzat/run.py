import numpy as np, pandas as pd, sys
sys.path.insert(0,'research/2027-01-02/irany-zona-kanoc')
def load(s):
    a=np.fromfile(f'/tmp/sf/{s}.f64').reshape(-1,7); x=pd.DataFrame(a[:,:5],columns=list('tohlc')); x['t']=x.t.astype('int64'); return x
def agg(x,sec):
    g=x.groupby(x.t//sec*sec); return pd.DataFrame({'t':g.t.first()//sec*sec,'o':g.o.first(),'h':g.h.max(),'l':g.l.min(),'c':g.c.last()}).reset_index(drop=True)
def walk(o,h,l,c,t,i0,e,stop,tgt,tend):   # always a sell on (mirrored) prices
    for j in range(i0,len(t)):
        if h[j]>=stop: return e-max(stop,o[j])
        if l[j]<=tgt: return e-min(tgt,o[j])
        if t[j]+300>=tend or (j+1<len(t) and t[j+1]-t[j]>3*3600): return e-c[j]
    return e-c[-1]
def run(sym,cost):
    x=load(sym); gold=sym=='GOLD'; P=pd.read_csv(f'/tmp/sf/pat-{sym}.csv')
    vt=pd.to_datetime(x.t,unit='s',utc=True).dt.tz_convert('Europe/Vienna'); x['day']=vt.dt.strftime('%Y-%m-%d'); x['min']=vt.dt.hour*60+vt.dt.minute; x['dow']=vt.dt.dayofweek
    xs=x.assign(tw=(x.t-4*86400)//(7*86400)); g=xs.groupby('tw'); W=pd.DataFrame({'end':(g.tw.first()+1)*7*86400+4*86400,'o':g.o.first(),'c':g.c.last()}).reset_index(drop=True)
    Dd=agg(x,86400); Dd['end']=Dd.t+86400; H4=agg(x,14400); H4['end']=H4.t+14400
    pt=P.t.values; out=[]
    for day,d in x.groupby('day',sort=True):
        if gold and d.dow.iloc[0]>4: continue
        pre=d[d['min']<780]; post=d[(d['min']>=780)&(d['min']<1320)]
        if len(pre)<60 or len(post)<12: continue
        t13=int(post.t.iloc[0]); t22=int(post.t.iloc[-1])+300
        w=W[W.end<=t13]; dd=Dd[Dd.end<=t13]; h4=H4[H4.end<=t13]
        if len(w)<2 or len(dd)<2 or len(h4)<1: continue
        full=wkb=0
        for m in(1,-1):
            wk=(m*(w.o.iloc[-1]-w.c.iloc[-1])>0) and (m*w.c.iloc[-1] < m*(min if m==1 else max)(w.o.iloc[-2],w.c.iloc[-2]))
            dy=(m*dd.h.iloc[-1]<m*dd.h.iloc[-2]) and (m*dd.l.iloc[-1]<m*dd.l.iloc[-2])
            if wk: wkb=m
            if wk and dy and m*(h4.o.iloc[-1]-h4.c.iloc[-1])>0: full=m
        q=agg(pre,900); body=(q.o-q.c).values; anyd=1 if abs(body.max())>=abs(body.min()) else -1
        i1=int(x.index[x.t==t13][0]); seg=x.iloc[i1:i1+12*24+2]
        sig=P.iloc[np.searchsorted(pt,t13+300):np.searchsorted(pt,t22,side='right')]
        for mode,m in(('teljes',full),('heti',wkb),('nelkul',anyd)):
            if m==0: continue
            k=int(np.argmax(m*body))
            if m*body[k]<=0: continue
            f=(lambda v:v) if m==1 else (lambda v:-v)
            bot=f(q.o.iloc[k]); top=max(f(q.h.iloc[k] if m==1 else q.l.iloc[k]), f((q.h if m==1 else q.l).iloc[k-1]) if k>0 else -1e18); ht=top-bot
            if ht<=0: continue
            zc=int(q.t.iloc[k])+900; mid=pre[pre.t>=zc]
            if len(mid) and f(mid.h if m==1 else mid.l).max()>=bot: continue
            o=f(seg.o).values; c=f(seg.c).values; h=f(seg.h if m==1 else seg.l).values; l=f(seg.l if m==1 else seg.h).values; t=seg.t.values
            over=np.where(c[:len(post)]>top)[0]; tdead=t[over[0]]+300 if len(over) else 1e18
            s=sig[(sig.side==-m)&(f(sig.stop)>=bot)&(sig['last']>=zc)&(sig.t<=tdead)]
            for key,ss in(('dupla',s[s.key=='dupla']),('fejvall',s[s.key=='fejvall']),('barmelyik',s)):
                if not len(ss): continue
                r0=ss.iloc[0]; e=f(r0.e); st=f(r0.stop)
                if st-e<.0005*abs(e): continue
                j=int(np.searchsorted(t,r0.t))   # first bar after the signal bar closes
                if j>=len(t): continue
                for R in(3,2): out.append((sym,mode,key,R,day,int(r0.t),walk(o,h,l,c,t,j,e,st,e-R*(st-e),r0.t+86400)/(st-e),cost*abs(e)/(st-e)))
    return out
rows=[]
for s,cst in(('BTC',.00075),('ETH',.00075),('GOLD',.0001)): rows+=run(s,cst)
r=pd.DataFrame(rows,columns=['sym','irany','alakzat','R','day','t','raw','k']); r['net']=r.raw-r.k; r['net2']=r.raw-2*r.k; r.to_csv('/tmp/sf/za.csv',index=False)
def streak(v):
    m=c=0
    for a in v: c=c+1 if a<0 else 0; m=max(m,c)
    return m
def line(q):
    if len(q)<5: return f"n={len(q)}"
    mid=(q.t.min()+q.t.max())/2; s=q.groupby('day').net.sum(); tt=s.mean()/(s.std(ddof=1)/len(s)**.5) if s.std()>0 else 0
    return f"n={len(q):5d} átlag {100*q.net.mean():+6.1f} € nyerő {100*(q.net>0).mean():3.0f}% felek {100*q[q.t<mid].net.mean():+6.1f}/{100*q[q.t>=mid].net.mean():+6.1f} t {tt:+5.1f} bukósor {streak(q.net.values):2d} | költség nélkül {100*q.raw.mean():+6.1f} | dupla költség {100*q.net2.mean():+6.1f} | átlag költség {100*q.k.mean():4.1f}"
for s in('BTC','ETH','GOLD','MIND'):
    print(f"\n== {s}")
    for ir in('teljes','heti','nelkul'):
        for a in('dupla','fejvall','barmelyik'):
            for R in(3,2): print(f"{ir:7s} {a:9s} {R}R | {line(r[(r.irany==ir)&(r.alakzat==a)&(r.R==R)&((r.sym==s)|(s=='MIND'))].sort_values('t'))}")
