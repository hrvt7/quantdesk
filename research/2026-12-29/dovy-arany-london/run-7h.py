import pickle,numpy as np,pandas as pd,glob
P='/home/claude/esteban/old/M1_XAUUSD/DAT_MT_XAUUSD_M1_%d.csv'
F=[]
for y in range(2009,2026):
  try:d=pd.read_csv(P%y,header=None)
  except FileNotFoundError:continue
  d.index=pd.to_datetime(d[0]+' '+d[1],format='%Y.%m.%d %H:%M');F.append(d[[2,3,4,5]].set_axis(list('ohlc'),axis=1))
x=np.array(pickle.load(open('/tmp/x1m.pkl','rb')))[:,:5];o=pd.DataFrame(x[:,1:],columns=list('ohlc'),index=pd.to_datetime(x[:,0].astype('int64'),unit='ms',utc=True).tz_convert('America/New_York').tz_localize(None))
F.append(o[(o.index>='2026-01-01 18:00')&(o.index<'2026-12-27')])
D=pd.concat(F);D=D[~D.index.duplicated()].sort_index()
hh=D.index.hour;wd=D.index.weekday
D=D[~((wd==5)|((wd==6)&(hh<17))|((wd==4)&(hh>=17)))]
D['day']=(D.index+pd.Timedelta(hours=7)).normalize()
g=D.groupby('day').agg(o=('o','first'),h=('h','max'),l=('l','min'),c=('c','last'),n=('c','size'));g=g[g.n>300]
wk=g.groupby(g.index.to_period('W-SUN')).agg(o=('o','first'),c=('c','last'))
def lon(day):return (day+pd.Timedelta(hours=7)).tz_localize('Europe/London').tz_convert('America/New_York').tz_localize(None)
def bars(d,f):return d.resample(f).agg({'o':'first','h':'max','l':'min','c':'last'}).dropna()
days=list(g.index);grp={k:v[list('ohlc')] for k,v in D.groupby('day')};sma=g.c.rolling(20).mean()
S=[]
for i in range(21,len(days)):
  d,p=days[i],days[i-1]
  if (d-p).days>4:continue
  pw=wk.index.get_indexer([d.to_period('W-SUN')])[0]-1
  if pw<0 or (d.to_period('W-SUN')-wk.index[pw]).n!=1:continue
  wdir=np.sign(wk.c.iloc[pw]-wk.o.iloc[pw]);ddir=np.sign(g.c[p]-sma[p])
  L8=lon(d);L12=L8+pd.Timedelta(hours=5)
  for side in(1,-1):
    f=lambda z:z if side>0 else pd.DataFrame({'o':-z.o,'h':-z.l,'l':-z.h,'c':-z.c})
    P0=f(grp[p]);T0=f(grp[d]);B=bars(P0,'15min')
    pc=B.c.shift();atr=pd.concat([B.h-B.l,(B.h-pc).abs(),(B.l-pc).abs()],axis=1).max(axis=1).rolling(14).mean().shift()
    ny=B.index>=p+pd.Timedelta(hours=7);zone=None
    for k in np.where(ny)[0]:
      if k<16 or not B.c.iloc[k]-B.o.iloc[k]>=1.5*atr.iloc[k]:continue
      n0=np.where(ny)[0][0]
      if k>n0 and B.h.iloc[k:].max()<=B.h.iloc[n0:k].max():continue
      zone=(B.l.iloc[k-2:k].min(),B.h.iloc[k-2:k].max());break
    if zone is None:continue
    lo,hi=zone;ht=hi-lo
    A=T0[(T0.index>=d-pd.Timedelta(hours=5))&(T0.index<L8)];W=T0[T0.index>=L8]
    if len(A)<200 or len(W)<300:continue
    al=A.l.min();b15=bars(T0,'15min');b5=bars(T0,'5min')
    wt=W.index.values;wl=W.l.values;cm=np.minimum.accumulate(wl)
    def low(te):
      j=np.searchsorted(wt,np.datetime64(te))-1;return cm[j] if j>=0 else np.inf
    dead=b15[(b15.index>=L8)&(b15.c<lo-ht)].index;dead=dead[0] if len(dead) else pd.Timestamp.max
    for sw in(0,1):
      for cf in'AB':
        b,st=(b15,15) if cf=='A' else (b5,5);s0=b.index.searchsorted(L8);h=b.h.values;c=b.c.values;op=b.o.values;ent=None
        for k in range(s0,len(b)):
          te=b.index[k]+pd.Timedelta(minutes=st)
          if te>L12 or b.index[k]>=dead:break
          m=low(te)
          if m>hi or (sw and m>=al):continue
          if c[k]<=lo or (sw and c[k]<=al):continue
          if cf=='A':
            r=[q for q in range(k-1,max(k-9,-1),-1) if c[q]<op[q]]
            ok=bool(r) and c[k]>op[r[0]]
          else:
            r=[q for q in range(k-3,max(k-25,1),-1) if h[q]>max(h[q-1],h[q-2],h[q+1],h[q+2])]
            ok=bool(r) and c[k]>h[r[0]]
          if ok:ent=(te,m);break
        if not ent:continue
        te,m=ent;j=np.searchsorted(wt,np.datetime64(te))
        if j>=len(W)-1:continue
        e=W.o.values[j];stop=m-.1*ht;r=e-stop
        if r<.0004*abs(e):continue
        cost=max(.3,.00017*abs(e));Hh=W.h.values[j:];Ll=wl[j:];Oo=W.o.values[j:]
        si=np.argmax(Ll<=stop) if (Ll<=stop).any() else 10**9
        for tg in(2,4,6):
          t=e+tg*r;ti=np.argmax(Hh>=t) if (Hh>=t).any() else 10**9
          px=min(stop,Oo[si]) if si<=ti and si<10**9 else t if ti<10**9 else W.c.values[-1]
          S.append((te,side,int(wdir==side and ddir==side),sw,cf,tg,(px-e-cost)/r,(px-e)/r,side*e,side*stop,r/abs(e)))
R=pd.DataFrame(S,columns='t side bias sweep conf tgt R R0 e stop risk'.split());R.to_pickle('/tmp/dovy_gold7.pkl')
print(D.index[0],D.index[-1],len(days),'days');mid=days[len(days)//2]
for bi in(0,1):
  for sw in(1,0):
    for cf in'AB':
      for tg in(2,4,6):
        q=R[(R.sweep==sw)&(R.conf==cf)&(R.tgt==tg)];q=q[q.bias==1] if bi else q
        v=q.R;print('BIAS' if bi else 'none','SWEEP' if sw else 'free ',cf,f'{tg}R n={len(q):4} win {(v>0).mean():.0%} R {v.mean():+.3f} t={v.mean()/v.std()*len(v)**.5:+.1f} halves {v[q.t<mid].mean():+.2f}/{v[q.t>=mid].mean():+.2f} buy {v[q.side>0].mean():+.2f} sell {v[q.side<0].mean():+.2f} nofee {q.R0.mean():+.3f} 2025-26 {v[q.t>="2025"].mean():+.2f}')
print(R[(R.t>='2025-02-04')&(R.t<'2025-02-05')].to_string())
