import json,urllib.request,pandas as pd,numpy as np,time
U="XLK XLE XLF XLV XLI XLP XLY XLU XLB XLRE XLC SMH IGV IBB XBI ITA KRE XHB XRT GDX SIL COPX URA TAN ICLN LIT BUG CIBR HACK IHAK BOTZ SKYY ARKK JETS".split()
def get(s):
    u=f"https://query1.finance.yahoo.com/v8/finance/chart/{s}?interval=1d&period1=1136073600&period2=1798848000"
    for k in range(3):
        try:
            r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":"Mozilla/5.0"}),timeout=25))["chart"]["result"][0]
            return pd.Series(r["indicators"]["adjclose"][0]["adjclose"],index=pd.to_datetime(r["timestamp"],unit="s").normalize(),name=s).astype(float)
        except Exception as e: err=e; time.sleep(2)
    print(s,err); return None
P=pd.concat([x for x in map(get,U+["SPY"]) if x is not None],axis=1).sort_index(); P=P[~P.index.duplicated()]; P.to_pickle("/tmp/etf.pkl"); spy=P.pop("SPY"); P=P[spy.notna()]; spy=spy.dropna()
print("ETF",P.shape,P.index[0].date(),P.index[-1].date())
y=P.index[P.index.year==2025][-1]; e=(P.iloc[-1]/P.loc[y]-1).sort_values(ascending=False); print("2026 hozam %:",(e*100).round().dropna().astype(int).to_dict(),"SPY",round((spy.iloc[-1]/spy.loc[y]-1)*100,1))
me=pd.Series(range(len(P)),index=P.index).groupby([P.index.year,P.index.month]).last().values; me=me[me<len(P)-2]; sma=P.rolling(200).mean()
def test(N,flt):
    R=[];old=set()
    for a,b in zip(me,list(me[1:])+[len(P)-2]):
        if a<N: continue
        m=(P.iloc[a]/P.iloc[a-N]-1).dropna()
        if len(m)<15: continue
        f=P.iloc[b+1]/P.iloc[a+1]-1; top=list(m.sort_values().index[-3:]); hold=[s for s in top if not flt or P[s].iloc[a]>sma[s].iloc[a]]
        r=sum(f[s] for s in hold)/3-0.001*2*len(set(hold)-old)/3; old=set(hold); R.append((P.index[b],r,f[m.index].mean(),spy.iloc[b+1]/spy.iloc[a+1]-1))
    return pd.DataFrame(R,columns=["d","top","ew","spy"]).set_index("d")
an=lambda x:((1+x).prod()**(12/len(x))-1)*100
dd=lambda x:((1+x).cumprod()/(1+x).cumprod().cummax()-1).min()*100
for N in (63,126,252):
    for flt in (0,1):
        q=test(N,flt); d=q.top-q.ew; h=len(d)//2; print(f"N{N} szuro{flt} honap {len(q)} | evi top3 {an(q.top):.1f}% mind {an(q.ew):.1f}% SPY {an(q.spy):.1f}% | tobblet/ho {d.mean()*100:+.2f}% t {d.mean()/d.std()*len(d)**.5:+.1f} felek {d[:h].mean()*100:+.2f}/{d[h:].mean()*100:+.2f} | max eses top3 {dd(q.top):.0f}% SPY {dd(q.spy):.0f}%")
# when would the rule have bought cyber in 2026
for a in me:
    if P.index[a].year>=2026:
        m=(P.iloc[a]/P.iloc[a-126]-1).dropna().sort_values(ascending=False); print(P.index[a].date(),[f"{s} {m[s]*100:.0f}%" for s in m.index[:4]],"BUG helye",list(m.index).index("BUG")+1)
