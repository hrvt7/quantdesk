# Second, independent implementation. Shares no code with the system. Rules from their written description.
import numpy as np, pandas as pd, sys
D='/mnt/user-data/uploads/projects/mt5-quant-engine/research/'
def rd(f):
    d=pd.read_csv(D+f); d['time']=pd.to_datetime(d.time,utc=True); return d.set_index('time')
a,b=rd('gold_entries/data/XAUUSD_M15.csv'),rd('ideas_dec22/XAUUSD_M15.csv')
ov=a.index.intersection(b.index); print('two files, common bars',len(ov),'largest close difference',float((a.close[ov]-b.close[ov]).abs().max()))
m=pd.read_csv('M15_fixed.csv'); m['time']=pd.to_datetime(m.time,utc=True); m=m.set_index('time'); print('bars',len(m),m.index[0],m.index[-1],'duplicates',int(m.index.duplicated().sum()),'broken bars',int(((m.high<m[['open','close','low']].max(axis=1))|(m.low>m[['open','close']].min(axis=1))).sum()))
g=m.index.to_series().diff().dt.total_seconds()/3600; print('gaps over 4h outside weekends:',[(str(t)[:16],round(x,1)) for t,x in g[(g>4)].items() if not(t.weekday() in(6,0) and x<=75)][:14])
r=m.close.pct_change().abs(); print('largest 15m moves',[(str(t)[:16],round(x*100,2)) for t,x in r.nlargest(5).items()])
# second source: OKX swap
o=pd.read_csv('/home/claude/ideas/okx5.csv',header=None); 
if not str(o.iloc[0,0]).replace('.','').isdigit(): o=pd.read_csv('/home/claude/ideas/okx5.csv')
o.columns=['t','o','h','l','c']+list(range(o.shape[1]-5)); o.t=o.t.astype(float); o.t=np.where(o.t>1e11,o.t/1000,o.t); o['time']=pd.to_datetime(o.t,unit='s',utc=True); o=o.set_index('time').sort_index()
oc=o.c.astype(float).resample('15min').last(); j=m.close.to_frame('m').join(oc.to_frame('o'),how='inner').dropna(); d=j.o-j.m
print('OKX overlap',len(j),str(j.index[0])[:10],str(j.index[-1])[:10],'gap median',round(d.median(),2),'5-95%',d.quantile([.05,.95]).round(2).tolist(),'corr of 15m moves',round(j.m.pct_change().corr(j.o.pct_change()),4),'corr if shifted one bar',round(j.m.pct_change().corr(j.o.pct_change().shift(1)),3),round(j.m.pct_change().corr(j.o.pct_change().shift(-1)),3))
# --- rules
def atr(x,n=14):
    pc=x.close.shift(1); tr=pd.concat([x.high-x.low,(x.high-pc).abs(),(x.low-pc).abs()],axis=1).max(axis=1); return tr.rolling(n).mean().values
h=m.resample('1h').agg(dict(open='first',high='max',low='min',close='last')).dropna()
vm=m.index.tz_convert('Europe/Vienna'); vh=h.index.tz_convert('Europe/Vienna')
def donch(h):
    A=atr(h);C=h.close.values;H=h.high.rolling(55).max().shift(1).values;L=h.low.rolling(55).min().shift(1).values;out=[]
    for i in range(300,len(h)):
        if C[i]>H[i] and C[i-1]<=H[i]: out.append((i,1,C[i]-2*A[i],C[i]+4*A[i],100))
        elif C[i]<L[i] and C[i-1]>=L[i]: out.append((i,-1,C[i]+2*A[i],C[i]-4*A[i],100))
    return out
def flag(h):
    A=atr(h);C=h.close.values;H=h.high.values;L=h.low.values;out=[]
    for i in range(300,len(h)):
        for n in range(4,13):
            s=i-n; hi=H[s:i].max();lo=L[s:i].min();p=C[s-1]-C[s-9]
            if abs(p)<3*A[i] or hi-lo>.5*abs(p): continue
            if p>0 and C[i]>hi and C[i-1]<=hi: out.append((i,1,lo,C[i]+abs(p),40))
            elif p<0 and C[i]<lo and C[i-1]>=lo: out.append((i,-1,hi,C[i]-abs(p),40))
            break
    return out
e=m.close.ewm(span=200,adjust=False).mean().values; tr=np.sign(e-np.concatenate([np.full(10,np.nan),e[:-10]]))
C=m.close.values;H=m.high.values;L=m.low.values;um=np.asarray(m.index.hour*60+m.index.minute);bm=np.asarray(vm.hour*60+vm.minute);ud=np.asarray(m.index.normalize().asi8);bd=np.asarray(vm.strftime('%Y%m%d').astype(int))
def rngbreak(day,mi,a0,a1,e0,e1,need,tl):
    out=[];n=len(C);i=0
    st=np.r_[0,np.where(np.diff(day)!=0)[0]+1,n]
    for k in range(len(st)-1):
        x=np.arange(st[k],st[k+1]);z=x[(mi[x]>=a0)&(mi[x]<a1)]
        if len(z)<need: continue
        hi,lo=H[z].max(),L[z].min()
        for i in x[(mi[x]>=a1)]:
            if C[i]>hi or C[i]<lo:
                s=1 if C[i]>hi else -1
                if i>2000 and mi[i]>=e0 and mi[i]+15<=e1 and tr[i]==s:
                    stp=lo if s>0 else hi; out.append((i,s,stp,C[i]+s*2*abs(C[i]-stp),tl(mi[i])))
                break
    return out
R={'turtle55':(h,3600,donch(h),vh),'flag':(h,3600,flag(h),vh),'orb':(m,900,rngbreak(ud,um,810,840,840,1020,1,lambda q:24),vm),'day_range':(m,900,rngbreak(bd,bm,0,480,480,960,30,lambda q:round((1260-q)/15)-1),vm)}
SP,CO=.085,.07
def nights(t0,t1):
    x=pd.date_range(t0.tz_convert('America/New_York').normalize()+pd.Timedelta(hours=17),t1.tz_convert('America/New_York'),freq='D'); return sum(3 if q.weekday()==2 else 1 if q.weekday()<5 else 0 for q in x if q>t0)
def run(x,sec,sig,vt,slip,nextopen,rev=False,shift=0):
    O,HH,LL,CC=[x[k].values for k in('open','high','low','close')];T=x.index;busy=-1;out=[]
    for i,s,st,tg,mx in sig:
        c=T[i].timestamp()+sec; v=pd.Timestamp(c,unit='s',tz='UTC').tz_convert('Europe/Vienna')
        if not 8<=v.hour<22 or i<=busy or i+2>=len(CC): continue
        en=O[i+1] if nextopen else CC[i]; risk=abs(CC[i]-st)
        if risk<=.0003*CC[i] or s*(en-st)<=0: continue
        end=min(i+mx,len(CC)-1);ex=CC[end];j=end
        for q in range(i+1,end+1):
            if (LL[q]<=st if s>0 else HH[q]>=st): ex=(min(st,O[q]) if s>0 else max(st,O[q]));j=q;break
            if (HH[q]>=tg if s>0 else LL[q]<=tg): ex=tg;j=q;break
        busy=j; n=nights(T[i]+pd.Timedelta(seconds=sec),T[j]+pd.Timedelta(seconds=sec)); sw=n*en*(52/363070 if s>0 else -35.69/363070)
        cost=SP+CO+sw+(max(SP,.00003*en)*(1 if ex==tg else 2) if slip else 0)
        out.append((T[i],s,(s*(ex-en)-cost)/risk))
    return pd.DataFrame(out,columns=['t','s','r'])
ref={'turtle55':(474,.093),'flag':(145,.32),'orb':(556,.103),'day_range':(581,.109)}
allr=[]
for k,(x,sec,sig,vt) in R.items():
    p=run(x,sec,sig,vt,False,False);q=run(x,sec,sig,vt,True,True); allr.append(q.assign(k=k))
    f=lambda d:f"{len(d)} {d.r.mean():+.3f}"
    print(f"{k:10} system {ref[k]} | second program {f(p)} | + slippage, next open {f(q)} t {q.r.mean()/q.r.std()*len(q)**.5:.2f} | long {f(q[q.s>0])} short {f(q[q.s<0])} | "+' '.join(f"{y}:{d.r.mean():+.2f}" for y,d in q.groupby(q.t.dt.year)))
pd.concat(allr).to_csv('mine.csv')
