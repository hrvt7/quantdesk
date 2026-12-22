import json,datetime as dt,math
J=json.load(open('/mnt/user-data/uploads/projects/mt5-quant-engine/research/ideas_dec22/bars.json'))
def st(r):
    n=len(r); m=sum(r)/n; sd=math.sqrt(sum((x-m)**2 for x in r)/(n-1)); return n,m,m/(sd/math.sqrt(n)),sum(x>0 for x in r)/n
def monthly(k):
    d=J[k]; out={}
    for t,o,h,l,c in d:
        q=dt.datetime.utcfromtimestamp(t); key=(q.year,q.month)
        if key not in out: out[key]=[o,c]
        else: out[key][1]=c
    ks=sorted(out); return [(k,out[k][1]/out[ks[i-1]][1]-1) for i,k in enumerate(ks) if i]
COST=0.0015   # spread + roll per round trip
for k,name in (('USO|1d','USO (WTI-alap, görgetési költséggel)'),('BNO|1d','BNO (Brent-alap)'),('CL=F|1d','WTI folyamatos határidő (nem kereskedhető pontosan így)')):
    m=monthly(k); print(f"\nD) {name}: {m[0][0]} → {m[-1][0]}, {len(m)} hónap")
    n,a,t,w=st([r for _,r in m]); print(f"   csak tartás: havi átlag {a*100:+.2f}%  t={t:.2f}")
    # (1) walk-forward calendar-month sign
    tr=[]; 
    for i,((y,mo),r) in enumerate(m):
        past=[x for (yy,mm),x in m[:i] if mm==mo]
        if len(past)<5: continue
        s=1 if sum(past)/len(past)>0 else -1; tr.append(((y,mo),s*r-COST))
    n,a,t,w=st([r for _,r in tr]); h=len(tr)//2
    print(f"   (1) szezonális irány (előző évek azonos hónapja): n={n} havi átlag {a*100:+.2f}%  nyerő {w*100:.0f}%  t={t:.2f}  félidők {st([r for _,r in tr[:h]])[1]*100:+.2f}% / {st([r for _,r in tr[h:]])[1]*100:+.2f}%")
    # (2) long Feb–Jun
    yrs=sorted({y for (y,_),_ in m}); res=[]
    for y in yrs:
        rr=[r for (yy,mm),r in m if yy==y and 2<=mm<=6]
        if len(rr)==5:
            p=1
            for x in rr: p*=1+x
            res.append((y,p-1-COST))
    n,a,t,w=st([r for _,r in res]); print(f"   (2) long február–június: n={n} év, átlag {a*100:+.1f}%  nyerő {w*100:.0f}%  t={t:.2f}   évek: "+" ".join(f"{y%100:02d}:{r*100:+.0f}" for y,r in res))
    rest=[]
    for y in yrs:
        rr=[r for (yy,mm),r in m if (yy==y and mm>=7) or (yy==y+1 and mm==1)]
        if len(rr)==7:
            p=1
            for x in rr: p*=1+x
            rest.append(p-1)
    if len(rest)>2: n,a,t,w=st(rest); print(f"       összevetésül július–január tartva: átlag {a*100:+.1f}%  t={t:.2f}")
