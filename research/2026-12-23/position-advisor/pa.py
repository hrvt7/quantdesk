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
def F(d,trend):
    u,v=np.log(d.a),np.log(d.b);o=[u,v,u*u,v*v,u*v]
    if trend:o+=[d['T'],d['T']*u,d['T']*v]
    return np.stack(o,1)
def rep(nm,P,d):
    y=d.y.values;w=0;out=[]
    for k,lab in((1,'fel'),(2,'le'),(0,'egyik sem')):
        p=P[:,k];z=np.minimum((p*10).astype(int),9)
        for q in range(10):
            s=z==q
            if s.sum()>=500:e=(y[s]==k).mean()-p[s].mean();out.append((abs(e),lab,q,round(p[s].mean()*100),round((y[s]==k).mean()*100),int(s.sum())))
    out.sort(reverse=True);print(nm,'n',len(d),'átl. eltérés %.1f pont, legnagyobb %.1f'%(100*np.average([o[0] for o in out],weights=[o[5] for o in out]),100*out[0][0]),out[:2])
M={}
for trend in(False,True):
    m=LogisticRegression(C=1e3,max_iter=2000).fit(F(A[tr],trend),A[tr].y);M[trend]=m;P=m.predict_proba(F(A[te],trend));print('\n== trend',trend,'log-veszteség teszt %.5f'%log_loss(A[te].y,P));rep('összes',P,A[te])
    for k in D:
        s=(A[te].m==k).values;print('  ',k,'%.5f'%log_loss(A[te].y[s],P[s]),end=' ');rep('',P[s],A[te][s])
d=A[te];P=M[False].predict_proba(F(d,False));print('\nTartás várható R-je trend szerint (cél a, stop b, 24 óra végén a semleges kimenet 0-nak véve), vételre és eladásra:')
for lo,hi,n in((-4,-3,'mind ellene'),(-2,-1,'inkább ellene'),(0,0,'vegyes'),(1,2,'inkább mellette'),(3,4,'mind mellette')):
    r=[]
    for s in(1,-1):
        q=A[(A['T']*s>=lo)&(A['T']*s<=hi)];tg,st=(q.a,q.b) if s>0 else (q.b,q.a);w=1 if s>0 else 2;r.append(np.where(q.y==w,tg/st,np.where(q.y==0,0,-1.)))
    r=np.concatenate(r);print('  ',n,len(r),'%+.3f'%np.clip(r,-1,5).mean())
json.dump({str(k):dict(c=v.coef_.tolist(),i=v.intercept_.tolist(),classes=v.classes_.tolist()) for k,v in M.items()},open('pa_model.json','w'))
