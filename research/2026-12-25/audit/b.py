import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('audit.py').read())
for f in('1h','4h','1D'):
    J=j.resample(f).last().dropna(); print('corr with OKX',f,round(J.m.pct_change().corr(J.o.pct_change()),4))
u=j.o.pct_change()-j.m.pct_change(); print('share of 15m moves differing by over 0.1%',round((u.abs()>.001).mean()*100,1),'%; median abs difference %',round(u.abs().median()*100,4), 'by month corr',j.assign(a=j.m.pct_change(),b=j.o.pct_change()).groupby(j.index.strftime('%Y-%m')).apply(lambda x:round(x.a.corr(x.b),3)).to_dict())
# early_range: the system's signals (identical in both languages), my own trade simulation
pos={int(t.timestamp()):i for i,t in enumerate(m.index)}; es=[]
for l in open('/tmp/sc.txt'):
    p=l.strip().split(',')
    if p[0]=='early' and int(p[6])>=3 and int(p[1]) in pos: es.append((pos[int(p[1])],int(p[2]),float(p[3]),float(p[4]),int(p[5])))
es.sort(); R['early']=(m,900,es,vm)
for sl,nx in((False,False),(True,True)):
    q=run(m,900,es,vm,sl,nx); print('early_range slippage',sl,len(q),round(q.r.mean(),3),'t',round(q.r.mean()/q.r.std()*len(q)**.5,2),'long',round(q.r[q.s>0].mean(),3),'short',round(q.r[q.s<0].mean(),3))
# luck and drift: same number of trades, same direction, same time of day, same stop and target distance, but on a random other day within +-60 days
rng=np.random.default_rng(1); tot=[];T0=[]
for k,(x,sec,sig,vt) in R.items():
    real=run(x,sec,sig,vt,True,True); cl=x.close.values; per=86400//sec; base=[]
    for rep in range(200):
        z=[]
        for i,s,st,tg,mx in sig:
            i2=i+int(rng.integers(-42,43))*(92 if sec==900 else 23)
            if 300<i2<len(cl)-2: z.append((i2,s,cl[i2]-(cl[i]-st),cl[i2]+(tg-cl[i]),mx))
        z.sort(); base.append(run(x,sec,z,vt,True,True).r.mean())
    base=np.array(base); print(f"{k:10} real {real.r.mean():+.3f} | random day {base.mean():+.3f} | better than real in {100*(base>=real.r.mean()).mean():.1f}% of 200",flush=True)
    tot.append(real)
A=pd.concat(tot); print('all five together',len(A),'avg',round(A.r.mean(),3),'by year',A.groupby(A.t.dt.year).r.mean().round(3).to_dict())
