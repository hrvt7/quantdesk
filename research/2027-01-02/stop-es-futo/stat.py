import pandas as pd, numpy as np
V=[f"{f}_{e}" for f in ("1","0.75","0.5","0.33") for e in ("E0","E50","E20")]+["1_E50C","0.5_E50C"]
def dt(x,day):   # t from daily sums
    s=x.groupby(day).sum(); return s.mean()/(s.std(ddof=1)/len(s)**.5) if len(s)>2 and s.std()>0 else 0
def streak(r):
    m=c=0
    for v in r: c=c+1 if v<0 else 0; m=max(m,c)
    return m
for sym in("BTC","GOLD","ETH"):
    x=pd.read_csv(f"/tmp/sf/out/{sym}.csv").sort_values("t0").reset_index(drop=True); x["day"]=x.t0//86400; mid=(x.t0.iloc[0]+x.t0.iloc[-1])/2; x["h"]=(x.t0>=mid).astype(int)
    print(f"\n{'='*20} {sym}  {pd.to_datetime(x.t0.iloc[0],unit='s').date()} – {pd.to_datetime(x.t0.iloc[-1],unit='s').date()}, fél: {pd.to_datetime(mid,unit='s').date()}")
    for name,q in(("BEJELENTETT",x[x.ann==1]),("MIND",x)):
        b=q["r1_E0"]; print(f"\n-- {name}: {len(q)} kötés, {q.day.nunique()} nap, stop a belépő medián {q.dpct.median():.2f} %-a")
        print("változat     átlag€  nyerő%  felek€        saját t  bukósor | különbség az alaphoz: átlag€  felek€        napi t | alap nyerőiből a stopon bukik")
        for v in V:
            r=q["r"+v]; d=r-b; f=v.split("_")[0]; kill=f"{100*((b>0)&(q['k'+f]=='stop')).sum()/(b>0).sum():4.0f}%" if f!="1" else "   –"
            print(f"{v:10s} {100*r.mean():+7.1f}  {100*(r>0).mean():5.0f}  {100*r[q.h==0].mean():+6.1f}/{100*r[q.h==1].mean():+6.1f}  {dt(r,q.day):+6.1f}  {streak(r.values):6d} | {100*d.mean():+7.1f}  {100*d[q.h==0].mean():+6.1f}/{100*d[q.h==1].mean():+6.1f}  {dt(d,q.day):+6.1f} | {kill}")
        d=q["r1_E50C"]-q["r1_E50"]; print(f"P3 (1_E50C − 1_E50): {100*d.mean():+.1f} €, felek {100*d[q.h==0].mean():+.1f}/{100*d[q.h==1].mean():+.1f}, napi t {dt(d,q.day):+.1f}")
        d=q["r0.5_E50C"]-q["r0.5_E50"]; print(f"   (0.5_E50C − 0.5_E50): {100*d.mean():+.1f} €, napi t {dt(d,q.day):+.1f}")
        print("idősíkonként (átlag€ | különbség az alaphoz, napi t):")
        for tf in("15m","1h","4h"):
            w=q[q.tf==tf]
            if len(w)<30: print(f"  {tf}: n={len(w)}"); continue
            print(f"  {tf:3s} n={len(w):6d} alap {100*w['r1_E0'].mean():+6.1f} | "+" | ".join(f"{v} {100*w['r'+v].mean():+6.1f} ({100*(w['r'+v]-w['r1_E0']).mean():+5.1f}, t {dt(w['r'+v]-w['r1_E0'],w.day):+.1f})" for v in("0.75_E0","0.5_E0","0.33_E0","1_E50","1_E20","1_E50C","0.5_E50")))
        print("másik költséggel ("+("IC Markets-modell" if sym!="GOLD" else "dupla költség")+"): "+" | ".join(f"{v} {100*q['a'+v].mean():+.1f} (kül. {100*(q['a'+v]-q['a1_E0']).mean():+.1f}, t {dt(q['a'+v]-q['a1_E0'],q.day):+.1f})" for v in("1_E0","0.5_E0","1_E50","1_E50C")))
    a=x[x.ann==1]; print("\nbejelentett szabályonként (n, alap€, 0.5_E0€, 1_E50€):")
    g=a.groupby(["tf","key"]).agg(n=("r1_E0","size"),alap=("r1_E0","mean"),fel=("r0.5_E0","mean"),futo=("r1_E50","mean"))
    print((g.assign(alap=100*g.alap,fel=100*g.fel,futo=100*g.futo).round(1)).to_string())
