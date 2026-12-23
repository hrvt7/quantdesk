import numpy as np,pandas as pd,json
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import log_loss
rng=np.random.default_rng(11);D={}
def ema(x,p):return pd.Series(x).ewm(span=p,adjust=False).mean().values
def last(tc,te):return np.searchsorted(te,tc,side='right')-1
for m in('GOLD','BTC','ETH','EURUSD'):
    B=np.fromfile(f'pa_{m}.bin').reshape(-1,4);t,h,l,c=B.T;n=len(t);pc=np.r_[c[0],c[:-1]];tr=np.maximum(h,pc)-np.minimum(l,pc);sc=pd.Series(tr).rolling(96).mean().values*np.sqrt(96)
    end=t+900;T=np.zeros(n)
    def agg(sec,off=0):
        k=np.floor((t-off)/sec);i=np.r_[np.where(np.diff(k)>0)[0],n-1];return (k[i]+1)*sec+off,c[i]
    def add(sg,te):
        j=last(end,te);v=np.where(j>=0,sg[np.maximum(j,0)],0);return v
    for sec,p,b in((3600,50,5),(14400,50,5)):
        te,x=agg(sec);e=ema(x,p);T+=add(np.r_[np.zeros(b),np.sign(e[b:]-e[:-b])],te)
    te,x=agg(86400);T+=add(np.sign(x-ema(x,20)),te);te,x=agg(604800,4*86400);e=ema(x,10);T+=add(np.r_[0,np.sign(np.diff(e))],te)
    warm=np.searchsorted(t,t[0]+100*86400);i=np.sort(rng.integers(warm,n-97,40000));a=np.exp(rng.uniform(np.log(.12),np.log(1.5),len(i)));b=np.exp(rng.uniform(np.log(.12),np.log(1.5),len(i)))
    H=np.lib.stride_tricks.sliding_window_view(h,96)[i+1]>=(c[i]+a*sc[i])[:,None];L=np.lib.stride_tricks.sliding_window_view(l,96)[i+1]<=(c[i]-b*sc[i])[:,None]
    fu=np.where(H.any(1),H.argmax(1),999);fd=np.where(L.any(1),L.argmax(1),999);y=np.where((fu==999)&(fd==999),0,np.where(fu<fd,1,2));ok=~((fu==fd)&(fu<999))
    gap=t[i+96]-t[i]<96*900*3.2
    k=ok&gap;D[m]=pd.DataFrame(dict(t=t[i],a=a,b=b,T=T[i],y=y,m=m))[k];print(m,n,k.sum(),'kétes %.1f%%'%(100*(~ok).mean()))
A=pd.concat(D.values());tr=A.t<1735689600-2*86400;te=A.t>=1735689600
def F(d,f):
    u,v=np.log(d.a),np.log(d.b);o=[u,v,u*u,v*v,u*v]
    if f>=1:o+=[d.a,d.b,d.a*d.b]
    if f>=2:o+=[u**3,v**3,u*u*v,u*v*v]
    if f>=3:o+=[np.minimum(d.a,d.b),1/d.a,1/d.b,d.a**2,d.b**2]
    return np.stack(o,1)
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
def fit(d,f):return make_pipeline(StandardScaler(),LogisticRegression(C=1e3,max_iter=5000)).fit(F(d,f),d.y)
def rep(nm,P,d):
    y=d.y.values;w=0;out=[]
    for k,lab in((1,'fel'),(2,'le'),(0,'egyik sem')):
        p=P[:,k];z=np.minimum((p*10).astype(int),9)
        for q in range(10):
            s=z==q
            if s.sum()>=500:e=(y[s]==k).mean()-p[s].mean();out.append((abs(e),lab,q,round(p[s].mean()*100),round((y[s]==k).mean()*100),int(s.sum())))
    out.sort(reverse=True);print(nm,'n',len(d),'átl. eltérés %.1f pont, legnagyobb %.1f'%(100*np.average([o[0] for o in out],weights=[o[5] for o in out]),100*out[0][0]),out[:2])

t1=A.t<1704067200-2*86400;va=(A.t>=1704067200)&tr
best=None
for f in range(4):
    m=fit(A[t1],f);P=m.predict_proba(F(A[va],f));ll=log_loss(A[va].y,P);print('forma',f,'2024 log-veszteség %.5f'%ll);rep('  2024',P,A[va]);best=min(best or (9,0),(ll,f))
f=best[1];print('VÁLASZTOTT forma',f);m=fit(A[tr],f);P=m.predict_proba(F(A[te],f));print('ELLENŐRZÉS 2025–2026: log-veszteség %.5f'%log_loss(A[te].y,P));rep('összes',P,A[te])
for k in D:
    s=(A[te].m==k).values;rep('  '+k,P[s],A[te][s])
sc,lr=m[0],m[1];c=lr.coef_/sc.scale_;b0=lr.intercept_-(c*sc.mean_).sum(1);json.dump(dict(form=f,c=c.tolist(),b=b0.tolist()),open('pa_model.json','w'))
for a,b in((.5,.5),(.2,.6),(.6,.2),(1.4,1.4)):
    q=pd.DataFrame(dict(a=[a],b=[b]));print(a,b,np.round(m.predict_proba(F(q,f))[0],3))
print('CSAK CÉL / STOP esélye, minden sáv 300+ mintával:')
for k in ['összes']+list(D):
    s=np.ones(te.sum(),bool) if k=='összes' else (A[te].m==k).values;y=A[te].y.values[s];o=[]
    for c_ in(1,2):
        p=P[s][:,c_];z=np.minimum((p*10).astype(int),9)
        for q in range(10):
            w=z==q
            if w.sum()>=300:o.append(((y[w]==c_).mean()-p[w].mean(),q*10,w.sum()))
    e=np.array([abs(x[0]) for x in o]);print(k,'átl %.1f max %.1f'%(100*np.average(e,weights=[x[2] for x in o]),100*e.max()),[f"{x[1]}-{x[1]+10}%:{100*x[0]:+.1f}" for x in o[:10]])
