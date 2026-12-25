import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('audit2.py').read())
def rdh(f,fix):
    x=pd.read_csv(f); x['time']=pd.to_datetime(x.time,utc=True); return x.set_index('time')
for n,f in(('as used',D+'gold_entries/data/XAUUSD_H1.csv'),('clock fixed','H1_fixed.csv')):
    x=rdh(f,0); x=x[x.index<'2022-09-14']
    for k,fn in(('turtle55',donch),('flag',flag)):
        q=run(x,3600,fn(x),None,True,True); print(n,k,'2015-2022',len(q),round(q.r.mean(),3),'t',round(q.r.mean()/q.r.std()*len(q)**.5,2))
A=[]
for k,(x,sec,sig,vt) in R.items(): A.append(run(x,sec,sig,vt,True,True))
es=[]; pos={int(t.timestamp()):i for i,t in enumerate(m.index)}
for l in open('/tmp/scf.txt'):
    p=l.strip().split(',')
    if p[0]=='early' and int(p[6])>=3 and int(p[1]) in pos: es.append((pos[int(p[1])],int(p[2]),float(p[3]),float(p[4]),int(p[5])))
es.sort(); A.append(run(m,900,es,vm,True,True)); A=pd.concat(A).sort_values('t')
wk=A.groupby(A.t.dt.tz_localize(None).dt.to_period('W')).r.sum(); print('five rules',len(A),'avg',round(A.r.mean(),3),'t by week',round(wk.mean()/wk.std()*len(wk)**.5,2))
