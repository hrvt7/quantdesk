import json,urllib.request as u,numpy as np,pandas as pd,time
def g(x): return json.load(u.urlopen(u.Request(x,headers={'User-Agent':'x'}),timeout=20))['data']
def bars(bar,n):
  out=[];a=''
  while len(out)<n:
    d=g(f"https://www.okx.com/api/v5/market/{'history-index-candles' if a else 'index-candles'}?instId=XAU-USD&bar={bar}&limit=100"+(f"&after={a}" if a else ''))
    if not d: break
    out+=d;a=d[-1][0];time.sleep(.12)
  d=pd.DataFrame([[int(k[0])//1000]+[float(v) for v in k[1:5]] for k in out],columns=list('tohlc')).sort_values('t').reset_index(drop=True);return d
END=1798754400  # Dec 31 22:00 UTC, broker close
def openh(t):  # drop closed hours roughly: after END, weekends 22:00 Fri-23:00 Sun UTC, daily 22-23 UTC
  d=pd.to_datetime(t,unit='s');wd=d.dt.weekday;h=d.dt.hour
  return (t<END)&~((wd==5)|((wd==4)&(h>=22))|((wd==6)&(h<23))|(h==22))&~((d.dt.month==12)&(d.dt.day==25))
R={}
for nm,bar,n in(('heti','1Wutc',120),('napi','1Dutc',320),('4 oras','4H',600),('1 oras','1H',900),('15 perces','15m',700)):
  d=bars(bar,n);
  if nm in('4 oras','1 oras','15 perces'): d=d[openh(d.t)].reset_index(drop=True)
  else: d=d[d.t<END].reset_index(drop=True)
  if nm=='napi': d=d[pd.to_datetime(d.t,unit='s').dt.weekday<5].reset_index(drop=True)
  R[nm]=d;c=d.c;e20,e50,e200=[c.ewm(span=k,adjust=False).mean() for k in(20,50,200)];s20,s200=c.rolling(20).mean(),c.rolling(200).mean()
  pc=c.shift();atr=(np.maximum(d.h,pc)-np.minimum(d.l,pc)).rolling(14).mean()
  # swings 3-3
  H=d.h.values;L=d.l.values;sh=[i for i in range(3,len(d)-3) if H[i]==H[i-3:i+4].max()];sl=[i for i in range(3,len(d)-3) if L[i]==L[i-3:i+4].min()]
  f=lambda i:pd.to_datetime(d.t[i],unit='s').strftime('%m-%d %H:%M')
  print(f"\n== {nm} ({len(d)} gyertya, utolso {f(len(d)-1)}) zaro {c.iloc[-1]:.1f} ATR {atr.iloc[-1]:.1f}")
  print(f"  EMA20 {e20.iloc[-1]:.1f} ({'fol' if c.iloc[-1]>e20.iloc[-1] else 'al'}ott, lejtes {e20.iloc[-1]-e20.iloc[-6]:+.1f}/5) EMA50 {e50.iloc[-1]:.1f} ({e50.iloc[-1]-e50.iloc[-6]:+.1f}) EMA200 {e200.iloc[-1]:.1f} SMA20 {s20.iloc[-1]:.1f} SMA200 {s200.iloc[-1] if len(d)>=200 else float('nan'):.1f}")
  print('  utolso csucsok:',[(f(i),round(H[i],1)) for i in sh[-4:]],'\n  utolso aljak:',[(f(i),round(L[i],1)) for i in sl[-4:]])
  print(f"  utolso 5 gyertya valtozas: {[round(x,1) for x in (d.c-d.o).tail(5)]}; 20 gyertyas sav {d.l.tail(20).min():.1f}-{d.h.tail(20).max():.1f}, hely {100*(c.iloc[-1]-d.l.tail(20).min())/(d.h.tail(20).max()-d.l.tail(20).min()):.0f}%")
d=R['napi'];print('\nnapi utolso 12:');print(d.tail(12).assign(nap=pd.to_datetime(d.t,unit='s').dt.strftime('%m-%d %a'))[['nap','o','h','l','c']].to_string(index=False))
w=R['heti'];print('heti utolso 8:');print(w.tail(8).assign(nap=pd.to_datetime(w.t,unit='s').dt.strftime('%m-%d'))[['nap','o','h','l','c']].to_string(index=False));print('heti csucs',w.h.max(),pd.to_datetime(w.t[w.h.idxmax()],unit='s'))
# history: downtrend bounce day
a=pd.read_csv('/tmp/goldutc.csv',header=None,names=list('tohlc'));a.index=pd.to_datetime(a.t,unit='s');D=a.resample('1D').agg(dict(o='first',h='max',l='min',c='last')).dropna();D=D[D.index.weekday<5]
c=D.c;e20=c.ewm(span=20,adjust=False).mean();e50=c.ewm(span=50,adjust=False).mean();pc=c.shift();atr=(np.maximum(D.h,pc)-np.minimum(D.l,pc)).rolling(14).mean().shift()
ret=(c-pc)/atr;down=(c<e20)&(e20<e50)&(e20<e20.shift(5));up=(c>e20)&(e20>e50)&(e20>e20.shift(5))
f1=(c.shift(-1)-c)/atr.shift(-1);f3=(c.shift(-3)-c)/atr.shift(-1);f5=(c.shift(-5)-c)/atr.shift(-1)
def st(m,nm):
  x=f1[m].dropna();print(f"{nm}: n={len(x)} | kov. nap fel {100*(x>0).mean():.0f}% atlag {x.mean():+.2f} ATR | 3 nap {f3[m].mean():+.2f} (fel {100*(f3[m]>0).mean():.0f}%) | 5 nap {f5[m].mean():+.2f} (fel {100*(f5[m]>0).mean():.0f}%)")
print('\nMULT 2009-2026, napi:');st(pd.Series(True,index=D.index),'barmely nap');st(down,'eso trend (zaro<EMA20<EMA50)');st(down&(ret>=.8),'eso trendben nagy fel-nap (>=0,8 ATR), zaro meg EMA20 alatt');st(down&(ret>=.8)&(c>c.shift(1))&(D.l<D.l.rolling(10).min().shift()),'...es aznap 10 napos uj mely is volt (kisopres-nap)')
st(up&(ret<=-.8),'tukor: emelkedo trendben nagy le-nap');print('mai helyzet: ret',round((R['napi'].c.iloc[-1]-R['napi'].c.iloc[-2])/ (np.maximum(R['napi'].h,R['napi'].c.shift())-np.minimum(R['napi'].l,R['napi'].c.shift())).rolling(14).mean().iloc[-2],2),'ATR')
