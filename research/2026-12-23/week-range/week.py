import csv,math,datetime as D
from zoneinfo import ZoneInfo as Z
U="/mnt/user-data/uploads/projects/mt5-quant-engine/research/";V=Z("Europe/Vienna")
b={}
for f in("gold_entries/data/XAUUSD_H1.csv","gold_entries/data/XAUUSD_M15.csv","ideas_dec22/XAUUSD_M15.csv"):
    for r in csv.DictReader(open(U+f)): b[D.datetime.fromisoformat(r['time'])]=(float(r['open']),float(r['close']))
W={};daily={}
for t in sorted(b):
    v=t.astimezone(V);k=(v+D.timedelta(hours=1 if v.weekday()==6 else 0)).date();k-=D.timedelta(days=k.weekday())
    if v.weekday()==6:k=(v.date()+D.timedelta(days=1))
    w=W.setdefault(k,{});
    if v.weekday()==0 and v.hour>=8 and 'ref' not in w:w['ref']=b[t][0]
    w['close']=b[t][1];w['last']=v
    daily[v.date()]=b[t][1]
ks=[k for k in sorted(W) if 'ref' in W[k] and W[k]['last'].weekday()>=3];ks=ks[:-1]
m=[(k,math.log(W[k]['close']/W[k]['ref'])) for k in ks];print(len(m),m[0][0],m[-1][0])
dd=sorted(daily);dr={dd[i]:math.log(daily[dd[i]]/daily[dd[i-1]]) for i in range(1,len(dd)) if dd[i].weekday()<5}
drk=sorted(dr)
def q(x,p):
    x=sorted(x);i=p*(len(x)-1);l=int(i);return x[l]+(x[min(l+1,len(x)-1)]-x[l])*(i-l)
def rep(n,f):
    h=[];wd=[]
    for i in range(104,len(m)):
        z=f(i)
        h.append(abs(m[i][1])<=z);wd.append(z)
    y={}
    for i,a in zip(range(104,len(m)),h):y.setdefault(m[i][0].year,[]).append(a)
    # longest miss streak
    print(f"{n:28s} {100*sum(h)/len(h):.1f}% széles ±{100*sum(wd)/len(wd):.2f}%  "+' '.join(f"{k%100}:{100*sum(v)/len(v):.0f}" for k,v in y.items()))
def vol(i,n):
    d=m[i][0];x=[dr[k] for k in drk if k<d][-n:];return math.sqrt(sum(a*a for a in x)/len(x))
import functools;vol=functools.lru_cache(None)(vol)
for N in(26,52,104):rep(f"kvantilis {N} hét",lambda i:q([abs(m[j][1]) for j in range(i-N,i)],.8))
for n in(10,20,40):
    for N in(52,104,):
        rep(f"szórás {n} nap, arány {N} hét",lambda i:vol(i,n)*q([abs(m[j][1])/vol(j,n) for j in range(max(4,i-N),i)],.8))
    for c in(2.4,2.6,2.8):rep(f"szórás {n} nap × {c}",lambda i:vol(i,n)*c)
print("vol20 most",vol(len(m)-1,20))
print("=== UTC napok, hétköznap")
daily={}
for t in sorted(b):
    if t.weekday()<5:daily[t.date()]=b[t][1]
dd=sorted(daily);dr={dd[i]:math.log(daily[dd[i]]/daily[dd[i-1]]) for i in range(1,len(dd))};drk=sorted(dr);vol.cache_clear()
R=[(i,abs(m[i][1])/vol(i,20)) for i in range(4,len(m))]
for p in(.7,.75,.8):
    c=q([r for _,r in R],p);h=q([r for i,r in R if i<len(m)//2],p);h2=[r<=h for i,r in R if i>=len(m)//2];print(p,"szorzó",round(c,2),"első félből",round(h,2),"→ második fél találat",round(100*sum(h2)/len(h2),1))
    rep(f"20 nap × {c:.2f}",lambda i:vol(i,20)*c)
print("most",vol(len(m)-1,20),daily[dd[-1]],[ (str(k),round(100*x,2)) for k,x in m[-8:]])
