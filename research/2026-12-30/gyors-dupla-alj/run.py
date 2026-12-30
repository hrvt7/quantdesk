import numpy as np,pandas as pd,sys
from numba import njit
F=sys.argv[1] if len(sys.argv)>1 else '/tmp/goldutc.csv'
d=pd.read_csv(F,header=None).iloc[:,:5].astype(float)
t=d[0].to_numpy().astype(np.int64);P=[d[k].to_numpy() for k in(1,2,3,4)];N=len(t)
v=pd.to_datetime(t,unit='s',utc=True).tz_convert('Europe/Vienna');hr=v.hour.to_numpy();day=(v.tz_localize(None).asi8//(86400*10**9 if v.unit=='ns' else 86400)).astype(np.int64)
g=pd.DataFrame({'d':day,'h':P[1],'l':P[2]}).groupby('d').agg(h=('h','max'),l=('l','min'),n=('h','size'));rg=(g.h-g.l)[g.n>300]
adr=rg.rolling(14,min_periods=5).mean().shift(1).reindex(g.index).ffill();ADR=adr.reindex(day).to_numpy()
@njit
def ex(j,en,st,tg,t,o,h,l,c,first):
  rk=en-st;k=j
  while k<len(t) and t[k]<t[j]+28800:
    if l[k]<=st:return k,(-1. if k==j else (min(st,o[k])-en)/rk)
    if h[k]>=tg and (k>j or first):return k,(tg-en)/rk
    k+=1
  return k-1,(c[k-1]-en)/rk
@njit
def core(t,o,h,l,c,s,e,O,H,L,C,hr,day,ADR,hh,early,tgt):
  out=[];busy=-1;p1=-1;dl=1e18;D=-10**9;low=0.;nk=0.;ni=-1;m2=1e18;mi=-1;drop=0.;done=True
  for b in range(300,len(C)-1):
    if day[s[b]]!=D:D=day[s[b]];dl=1e18
    if p1>=0 and t[s[b]]-t[s[p1]]>14400:p1=-1
    if p1>=0:
      Hh=nk-low;ok=ni-p1>=2 and Hh>=.15*drop
      if early and ok and not done and b-p1>=5 and L[b]<=low and b>ni:
        done=True
        if 8<=hr[s[b]]<22 and s[b]>busy:
          for k in range(s[b],e[b]):
            if l[k]<=low:
              en=min(low,o[k]);st=low-.5*Hh
              if en<=st:break
              rk=en-st;tg=en+2*rk if tgt==0 else low+.5*drop
              if tg-en<rk:break
              x,r=ex(k,en,st,tg,t,o,h,l,c,False);busy=x;out.append((k,r,rk/abs(en),(tg-en)/rk,en,st,tg));break
      if L[b]<low and not(ok and low-L[b]<=.25*Hh and b-p1>=5):p1=-1
      elif b>ni and L[b]<m2 and ok:m2=L[b];mi=b
      if p1>=0:
        val=ok and mi>ni and mi-p1>=5 and m2<=low+.25*Hh
        if val:
          if C[b]>nk and b>mi:
            if not early and not done and 8<=hr[e[b]-1]<22 and e[b]<len(t) and e[b]>busy and t[e[b]]-t[s[b]]<900:
              j=e[b];en=o[j];st=min(low,m2)-.1*Hh;rk=en-st;tg=en+2*rk if tgt==0 else low+.5*drop
              if rk>0 and tg-en>=rk:
                x,r=ex(j,en,st,tg,t,o,h,l,c,True);busy=x;out.append((j,r,rk/abs(en),(tg-en)/rk,en,st,tg))
            p1=-1
        elif H[b]>nk:nk=H[b];ni=b;m2=1e18;mi=-1
    if L[b]<dl:
      dl=L[b]
      if p1<0:
        q=hh[b]-L[b]
        if q>=.5*ADR[s[b]]:p1=b;low=L[b];nk=-1e18;ni=-1;m2=1e18;mi=-1;drop=q;done=False
  return out
R=[]
for sec in(60,300):
  for sd in(1,-1):
    o,h,l,c=P if sd>0 else(-P[0],-P[2],-P[1],-P[3]);k=t//sec
    s=np.flatnonzero(np.append(True,k[1:]!=k[:-1]));e=np.append(s[1:],N);O=o[s];H=np.maximum.reduceat(h,s);L=np.minimum.reduceat(l,s);C=c[e-1]
    hh=pd.Series(H,index=pd.to_datetime(t[s],unit='s')).rolling('4h').max().to_numpy()
    k4=t//14400;i4=np.flatnonzero(np.append(True,k4[1:]!=k4[:-1]));c4=c[np.append(i4[1:],N)-1];em=pd.Series(c4).ewm(span=50,adjust=False).mean();up=(em>em.shift(5)).to_numpy()
    for ea in(0,1):
      for tg in(0,1):
        for j,r,rk,rr,en,st,ta in core(t,o,h,l,c,s,e,O,H,L,C,hr,day,ADR,hh,ea,tg):
          q=np.searchsorted(i4,j,'right')-2;R.append((sec//60,ea,tg,sd,int(t[j]),1970+int(t[j]/31556952),r,rk,rr,bool(q>=0 and up[q]),sd*en,sd*st,sd*ta))
r=pd.DataFrame(R,columns='tf ea tg s t y r rk rr up en st ta'.split());r['n']=r.r-.0002/r.rk;r.to_pickle('/tmp/fastdb.pkl')
if len(sys.argv)>1:
  r['mikor']=pd.to_datetime(r.t,unit='s',utc=True).dt.tz_convert('Europe/Vienna');print(r.drop(columns=['t','y']).tail(24).to_string());sys.exit()
for tf in(1,5):
  for ea in(0,1):
    for tg in(0,1):
      for sd in(0,1,-1):
        x=r[(r.tf==tf)&(r.ea==ea)&(r.tg==tg)&((r.s==sd)|(sd==0))];u=x[x.y>=2022]
        print('M%d'%tf,'EARLY' if ea else 'BREAK','HALF' if tg else '2R  ',{0:'mind',1:'alj ',-1:'csucs'}[sd],'%5d netto %+.3f t %+5.2f brutto %+.3f | 09-17 %+.3f 18-26 %+.3f 22-26 %+.3f (%d) | %2.0f%% cel %.1fR stop %.2f%% | trenddel %+.3f (%d) ellen %+.3f (%d)'%(len(x),x.n.mean(),x.n.mean()/x.n.std()*len(x)**.5,x.r.mean(),x[x.y<2018].n.mean(),x[x.y>=2018].n.mean(),u.n.mean(),len(u),(x.r>0).mean()*100,x.rr.median(),x.rk.median()*100,x[x.up].n.mean(),x.up.sum(),x[~x.up].n.mean(),(~x.up).sum()))
