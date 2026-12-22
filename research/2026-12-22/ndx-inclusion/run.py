import json,subprocess,time,math,os,statistics as S,datetime as dt
EV="""2026-06-22 ALAB CRWV NBIS RKLB TER
2026-05-18 LITE
2026-04-20 SNDK
2026-01-20 WMT
2025-12-22 ALNY FER INSM MPWR STX WDC
2025-07-28 TRI
2025-05-19 SHOP
2024-12-23 PLTR MSTR AXON
2024-11-18 APP
2024-07-22 SMCI
2024-06-24 ARM
2024-03-18 LIN
2023-12-18 CDW CCEP DASH MDB ROP SPLK
2023-12-14 TTWO
2023-07-17 TTD
2023-06-20 ON
2023-06-07 GEHC
2022-12-19 CSGP RIVN WBD GFS BKR FANG
2022-11-21 ENPH
2022-02-22 AZN
2022-01-24 ODFL
2021-12-20 ABNB FTNT PANW LCID ZS DDOG
2021-08-26 CRWD
2021-07-21 HON
2020-12-21 AEP MRVL MTCH OKTA PTON TEAM
2020-10-19 KDP
2020-08-24 PDD
2020-07-20 MRNA
2020-06-22 DOCU
2020-04-30 ZM
2020-04-20 DXCM
2019-12-23 ANSS CDW CPRT CSGP SGEN SPLK
2019-11-21 EXC
2018-12-24 AMD LULU NTAP UAL VRSN WTW
2018-11-19 XEL
2018-11-05 NXPI
2018-07-23 PEP
2017-12-18 ASML CDNS SNPS TTWO WDAY
2017-10-23 ALGN
2017-06-19 MELI
2017-04-24 WYNN
2017-03-20 IDXX
2017-02-07 JBHT
2016-12-19 CTAS HAS HOLX KLAC
2016-10-19 SHPG
2016-07-18 MCHP
2016-06-20 XRAY
2016-03-16 NTES
2016-02-16 CSX
2015-12-21 TCOM ENDP EXPE MXIM NCLH TMUS ULTA
2015-11-11 PYPL
2015-10-07 INCY
2015-08-03 SWKS
2015-07-29 JD
2015-07-27 BMRN
2015-03-23 WBA"""
os.makedirs("/tmp/ndx",exist_ok=True)
def get(s):
    f=f"/tmp/ndx/{s}.json"
    if not os.path.exists(f):
        subprocess.run(["curl","-s","-m","20","-A","Mozilla/5.0","-o",f,f"https://query1.finance.yahoo.com/v8/finance/chart/{s}?period1=1388534400&period2=1798000000&interval=1d"]);time.sleep(.4)
    try:
        r=json.load(open(f))["chart"]["result"][0];q=r["indicators"]["quote"][0]
        return {dt.datetime.fromtimestamp(t,dt.timezone.utc).strftime("%F"):(o,h,l,c) for t,o,h,l,c in zip(r["timestamp"],q["open"],q["high"],q["low"],q["close"]) if None not in(o,h,l,c)}
    except Exception: return {}
Q=get("QQQ");qd=sorted(Q);rows=[];miss=[]
for line in EV.split("\n"):
    d,*ts=line.split()
    for s in ts:
        b=get(s);ds=sorted(b);i=next((k for k,x in enumerate(ds) if x>=d),None)
        if i is None or i<30 or i+19>=len(ds) or (dt.date.fromisoformat(ds[i])-dt.date.fromisoformat(d)).days>4: miss.append(s+" "+d);continue
        c=[b[x][3] for x in ds];ex={}
        for n in(1,5,10,20): ex[n]=(c[i+n-1]/c[i-1]-Q[ds[i+n-1]][3]/Q[ds[i-1]][3])*100
        pre=(c[i-1]/c[i-11]-1)*100
        tr=[max(b[ds[k]][1]-b[ds[k]][2],abs(b[ds[k]][1]-c[k-1]),abs(b[ds[k]][2]-c[k-1])) for k in range(i-14,i)];A=sum(tr)/14
        e=b[ds[i]][0];st=e+2*A;tg=e-4*A;x=None
        for k in range(i,i+10):
            o,h,l,_=b[ds[k]]
            if h>=st:x=max(st,o);break
            if l<=tg:x=min(tg,o);break
        x=x or c[i+9]
        rows.append(dict(s=s,d=d,pre=pre,ex=ex,R=(e-x-.001*e)/(2*A)))
def cl(r,f):
    g={}
    for z in r:g.setdefault(z["d"],[]).append(f(z))
    m=[S.mean(v) for v in g.values()];return S.mean(m)/(S.stdev(m)/math.sqrt(len(m))) if len(m)>2 else float("nan")
def show(n,r):
    print(f"\n{n}: {len(r)} events, {len({z['d'] for z in r})} dates")
    for k in(1,5,10,20):
        v=[z["ex"][k] for z in r];print(f"  {k:>2}d vs QQQ mean {S.mean(v):+.2f}% median {S.median(v):+.2f}% fell {100*sum(a<0 for a in v)/len(v):.0f}% t {cl(r,lambda z:z['ex'][k]):+.2f}")
    v=[z["R"] for z in r];print(f"  short {S.mean(v):+.3f}R win {100*sum(a>0 for a in v)/len(v):.0f}% t {cl(r,lambda z:z['R']):+.2f}")
print("missing",miss);rows.sort(key=lambda z:z["d"])
show("ALL",rows);h=len(rows)//2;show("first half "+rows[0]["d"]+".."+rows[h-1]["d"],rows[:h]);show("second half",rows[h:])
hot=[z for z in rows if z["pre"]>=15];show("UP >=15% BEFORE",hot)
for z in hot:print("   ",z["s"],z["d"],f"pre {z['pre']:+.0f}% 1d {z['ex'][1]:+.1f} 10d {z['ex'][10]:+.1f} 20d {z['ex'][20]:+.1f} R {z['R']:+.2f}")
