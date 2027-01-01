import glob,numpy as np,pandas as pd
def crypto(s): 
    x=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob(f'/tmp/bn/{s}-*.pkl'))]).drop_duplicates('t').sort_values('t'); return x[x.t<1798761600][['t','o','h','l','c']]
def gold():
    x=pd.read_csv('/tmp/goldutc.csv',header=None,names=['t','o','h','l','c']); x=x[x.t<1798761600]; return agg(x,300)
def agg(x,s): g=x.groupby(x.t//s*s); return pd.DataFrame(dict(o=g.o.first(),h=g.h.max(),l=g.l.min(),c=g.c.last())).reset_index()
def trade(o,h,l,c,e,stop,i,tgt,trail,cost):       # sell at open of bar i; mirrored prices for buys
    R=max(stop-e,abs(e)*.001); s=e+R; T=e-2*R if tgt is None else tgt
    for j in range(i,min(i+144,len(o))):
        if h[j]>=s: x=max(s,o[j]) if j>i else s; break
        if not trail and l[j]<=T: x=T; break
        if trail: s=min(s,max(h[max(i-12,j-11):j+1].max(),c[j]))
    else: j=min(i+143,len(o)-1); x=c[j]
    return (e-x)/R, cost*abs(e)/R, j
def scan(x,m,lo,hi,cost):
    o,c=m*x.o.values,m*x.c.values; h,l=(x.h.values,x.l.values) if m==1 else (-x.l.values,-x.h.values); t=x.t.values; rg=h-l; av=pd.Series(rg).shift(1).rolling(50).mean().values; step=np.median(np.diff(t[:5000]))
    ev=np.where((rg>=lo*av)&(rg<hi*av)&(o-c>=.6*rg)&(rg>0))[0]; out=[];imm=[];free=-1;freeA=-1
    for i in ev:
        if i<60 or i+170>=len(o): continue
        if i>freeA: 
            r,k,j=trade(o,h,l,c,o[i+1],h[i]+.1*av[i],i+1,None,False,cost); imm.append((t[i],r,k)); freeA=j
        if i<=free or t[i+24]-t[i]>step*24*4: continue
        low,peak,hit=l[i],-np.inf,False
        for j in range(i+1,i+25):
            if h[j]>h[i]: break
            peak=max(peak,h[j])
            if h[j]>=low+.5*rg[i]: hit=True
            if l[j]<low: low=l[j]; peak=h[j] if c[j]>o[j] else max(c[j],o[j])*0+h[j]; hit=False; continue
            if hit and c[j]<o[j] and c[j]<l[j-1]:
                e=o[j+1]; st=peak+.1*av[i]
                if e>=st: break
                r,k,q=trade(o,h,l,c,e,st,j+1,None,False,cost); r1,_,_=trade(o,h,l,c,e,st,j+1,low if low<e else e-abs(e)*.0005,False,cost); r2,_,_=trade(o,h,l,c,e,st,j+1,None,True,cost)
                out.append((t[i],r,k,r1,r2)); free=q; break
    return pd.DataFrame(out,columns=['t','r','k','r1','r2']),pd.DataFrame(imm,columns=['t','r','k'])
def st(a): a=np.asarray(a,float); return f"n {len(a):5d} {a.mean():+.3f}R nyerő {100*(a>0).mean():3.0f}% t {a.mean()/(a.std(ddof=1)/len(a)**.5):+.1f}" if len(a)>5 else f"n {len(a)}"
for name,f,cost in(('BTC',lambda:crypto('BTCUSDT'),.00075),('ETH',lambda:crypto('ETHUSDT'),.00075),('ARANY',gold,.0001)):
    base=f()
    for tf in(5,15):
        x=base if tf==5 else agg(base,900); P=[scan(x,m,3,99,cost) for m in(1,-1)]; C=[scan(x,m,1,1.5,cost)[0] for m in(1,-1)]
        a=pd.concat([p[0] for p in P]); i=pd.concat([p[1] for p in P]); c=pd.concat(C); mid=(x.t.iloc[0]+x.t.iloc[-1])/2; n=a.r-a.k
        print(f"\n== {name} {tf} perc | {pd.to_datetime(x.t.iloc[0],unit='s').date()}– | költség medián {a.k.median():.2f}R")
        print('FŐ 2R      ',st(n),f"| felek {n[a.t<mid].mean():+.3f}/{n[a.t>=mid].mean():+.3f} | költség nélkül {a.r.mean():+.3f}")
        print('  esés     ',st(P[0][0].r-P[0][0].k)); print('  emelkedés',st(P[1][0].r-P[1][0].k))
        print('M1 mélypont',st(a.r1-a.k),f"| költség nélkül {a.r1.mean():+.3f}"); print('M2 követő  ',st(a.r2-a.k),f"| költség nélkül {a.r2.mean():+.3f}")
        print('A azonnal  ',st(i.r-i.k),f"| költség nélkül {i.r.mean():+.3f}"); print('B kis gyertya',st(c.r-c.k),f"| költség nélkül {c.r.mean():+.3f}")
