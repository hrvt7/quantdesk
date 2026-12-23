import json,numpy as np,itertools,math
from collections import defaultdict
from scipy.stats import norm,skew,kurtosis
C=defaultdict(list)
for a,b,t,ts,r in json.load(open('reftrades.json')):C[f'{a}|{b}|{t}'].append((ts,r))
C['orb_ny|QQQ|15m']=[tuple(x) for x in json.load(open('qqq_orb.json'))]
C={k:np.array(sorted(v)) for k,v in C.items() if len(v)>=100}
cand=['day_range|GOLD|15m','orb|GOLD|15m','flag|GOLD|1h','double_top|BTC|15m','orb_ny|QQQ|15m'];names=list(C);print('cellák 100+',len(names))
wk=np.array([(x//604800) for v in C.values() for x in v[:,0]]).astype(int);w0,W=wk.min(),wk.max()-wk.min()+1
S=np.zeros((len(names),W));t=np.zeros(len(names));m=np.zeros(len(names))
for i,k in enumerate(names):
    v=C[k];m[i]=v[:,1].mean();np.add.at(S[i],(v[:,0]//604800).astype(int)-w0,v[:,1]-m[i]);t[i]=v[:,1].sum()/np.sqrt((S[i]**2).sum())
sd=np.sqrt((S**2).sum(1));rng=np.random.default_rng(7);B=5000;mx=np.empty(B);ge=np.zeros(len(names))
for b in range(B):
    e=rng.choice([-1.,1.],W);q=(S@e)/sd;mx[b]=q.max();ge+=q>=t
o=np.argsort(-t);print('szerencse legjobb t: medián %.2f, 95%% %.2f'%(np.median(mx),np.quantile(mx,.95)));print('top 12:');[print('  ',names[i],len(C[names[i]]),'%+.3f'%m[i],'t %.2f'%t[i],'családi p %.3f'%(mx>=t[i]).mean()) for i in o[:12]]
print('t>=2 cellák valóságban',int((t>=2).sum()),'szerencséből várható (nulla előny) ~%.1f'%(len(names)*.023))
print('JELÖLTEK');SR=np.array([C[k][:,1].mean()/C[k][:,1].std(ddof=1) for k in names]);V=SR.var();N=len(names);g=.5772;sr0=math.sqrt(V)*((1-g)*norm.ppf(1-1/N)+g*norm.ppf(1-1/(N*math.e)))
z0=(1-g)*norm.ppf(1-1/N)+g*norm.ppf(1-1/(N*math.e))
for k in cand:
    r=C[k][:,1];n=len(r);sr=r.mean()/r.std(ddof=1);a,b_=skew(r),kurtosis(r,fisher=False);den=math.sqrt(1-a*sr+(b_-1)/4*sr*sr);i=names.index(k)
    d=lambda s0:norm.cdf((sr-s0)*math.sqrt(n-1)/den)
    print(f"  {k:22s} n {n} átlag {r.mean():+.3f} t {t[i]:.2f} egyedi p {ge[i]/B:.4f} családi p {(mx>=t[i]).mean():.3f} | DSR (tanulmány) {d(sr0):.3f}, DSR (nulla előny szórással) {d(z0/math.sqrt(n)):.3f}")
def pbo(ks,a,z,label):
    ks=[k for k in ks if ((C[k][:,0]>=a)&(C[k][:,0]<z)).sum()>=100];e=np.linspace(a,z,17);n=np.zeros((len(ks),16));s=n.copy();q=n.copy()
    for i,k in enumerate(ks):
        v=C[k];j=np.searchsorted(e,v[:,0],side='right')-1;h=(j>=0)&(j<16)
        np.add.at(n[i],j[h],1);np.add.at(s[i],j[h],v[h,1]);np.add.at(q[i],j[h],v[h,1]**2)
    def T(c):
        N_=n[:,c].sum(1);S_=s[:,c].sum(1);Q=q[:,c].sum(1);M=S_/np.maximum(N_,1);sd=np.sqrt(np.maximum(Q/np.maximum(N_,1)-M*M,1e-9));return np.where(N_>=30,M/sd*np.sqrt(N_),-9),M
    L=[];O=[];I=[];pick=defaultdict(int)
    for c in itertools.combinations(range(16),8):
        c=list(c);d=[x for x in range(16) if x not in c];ti,mi=T(c);to,mo=T(d);b=int(ti.argmax());pick[ks[b]]+=1;L.append((to<to[b]).mean());O.append(mo[b]);I.append(mi[b])
    L=np.array(L);print(f"PBO {label}: cellák {len(ks)}, felosztás {len(L)}, túlillesztés valószínűsége {(L<.5).mean()*100:.1f}% | a legjobb átlaga kiválasztáskor {np.mean(I):+.3f}R, utána {np.mean(O):+.3f}R, utána mínuszos {(np.array(O)<0).mean()*100:.0f}% | leggyakrabban",sorted(pick.items(),key=lambda x:-x[1])[:4])
import datetime as dt
D=lambda *a:dt.datetime(*a,tzinfo=dt.timezone.utc).timestamp()
pbo([k for k in names if '|GOLD|' in k],D(2022,9,19),D(2026,12,22),'arany 2022-09-től')
pbo(names,D(2025,1,3),D(2026,11,30),'minden piac 2025-től')
