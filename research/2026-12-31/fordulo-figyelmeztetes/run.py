import json,glob,numpy as np,pandas as pd
g=pd.read_csv('/tmp/ej_900.csv',header=None).values;t=g[:,0].astype(np.int64);O,H,L,C=g[:,1:5].T;n=len(t)
def ema(x):return pd.Series(x).ewm(span=20,adjust=False).mean().values
E=ema(C)
def piv(h):
    last=np.full(len(h),-1);c=-1
    for j in range(4,len(h)):
        p=j-2
        if h[p]>=h[p-2:p+3].max(): c=p
        last[j]=c
    return last
P={1:piv(-L),-1:piv(H)}
def trade(s,i,en,st,tg,mx):
    o,h,l,c,e=(O,H,L,C,E) if s>0 else (-O,-L,-H,-C,-E);en,st,tg=s*en,s*st,s*tg;R=en-st;best=en;end=min(i+mx,n-1);p=P[s];w={};hold=None
    for k in range(i,end+1):
        if l[k]<=st: hold=(min(st,o[k]) if k>i else st);break
        if h[k]>=tg: hold=tg;break
        best=max(best,h[k])
        if k-i<4 or k+1>=n or len(w)==6: continue
        q=p[k];f=int(q>=0 and c[k]<l[q])+int(c[k]<l[k-4:k].min())+int(c[k]<e[k])+int(c[k]<=best-.25*(best-st))
        if (t[k]//900)%4==3: f+=int(c[k]<l[k-7:k-3].min())
        half=best-en>=.5*(tg-en)
        for lv in(3,4,5):
            if f>=lv:
                if 'E%d'%lv not in w: w['E%d'%lv]=o[k+1]
                if half and 'H%d'%lv not in w: w['H%d'%lv]=o[k+1]
    if hold is None: hold=c[end]
    return (hold-en)/R,{k:(v-en)/R for k,v in w.items()},best
rows=[]
k=pd.read_pickle('/tmp/korai.pkl');k=k[k.v=='K4 2R']
# korai.pkl times are New York local seconds; to UTC
u=pd.to_datetime(k.t,unit='s').dt.tz_localize('America/New_York',ambiguous=True,nonexistent='shift_forward').dt.tz_convert('UTC');ku=u.dt.tz_localize(None).astype('datetime64[s]').astype('int64').values
for a,s,rk in zip(ku,k.s,k.rk):
    i=np.searchsorted(t,a//900*900)
    if i>=n-5 or t[i]!=a//900*900: continue
    en=O[i];rows.append(('K4',t[i],*trade(s,i,en,en-s*rk,en+2*s*rk,960)))
d=pd.DataFrame(sum([json.load(open(f)) for f in glob.glob('/tmp/ej_3600_*.json')],[]),columns='k t s n r c tx'.split());d=d[d.k=='turtle55'].drop_duplicates('t').sort_values('t');free=0
for a,s,cc,tx in zip(d.t,d.s,d.c,d.tx):
    if a<free: continue
    free=tx+1;i=np.searchsorted(t,a);rk=O[i]/cc
    if t[i]!=a: continue
    rows.append(('T55',a,*trade(s,i,O[i],O[i]-s*rk,O[i]+2*s*rk,400)))
D=pd.DataFrame(rows,columns='k t hold w best'.split());half=pd.Timestamp('2018-01-01').timestamp()
print('szab jel  kotes figyelm. | tartas kiszallas kulonbseg(osszes kotesre) t  elso masodik 2022ota | figyelmeztetes utan: celba ert % / stop %')
for r in('K4','T55'):
    x=D[D.k==r]
    for m in('H3','H4','H5','E3','E4','E5'):
        z=np.array([(b[m] if m in b else np.nan) for b in x.w]);h=x.hold.values;has=~np.isnan(z);df=np.where(has,z-h,0);T=x.t.values
        a=T<half;b=T>=1640995200
        print(r.ljust(4),m,len(x),has.sum(),'| %+.3f %+.3f | %+.3f t %+.1f  %+.3f %+.3f %+.3f | %.0f%% / %.0f%%  kiszallaskor atlag %+.2f R, tartva %+.2f R'%(h.mean(),(h+df).mean(),df.mean(),df.mean()/df.std()*len(df)**.5,df[a].mean(),df[~a].mean(),df[b].mean(),100*(h[has]>1.9).mean(),100*(h[has]<-.95).mean(),z[has].mean(),h[has].mean()))
