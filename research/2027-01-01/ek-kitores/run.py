import json,numpy as np
def load(k,sec):
    b=np.array(json.load(open(f'/tmp/bt/{k}.json')),float); t=(b[:,0]//sec*sec).astype(np.int64); u,idx=np.unique(t,return_index=True); end=np.r_[idx[1:],len(t)]
    return u,np.array([b[i,1] for i in idx]),np.array([b[i:j,2].max() for i,j in zip(idx,end)]),np.array([b[i:j,3].min() for i,j in zip(idx,end)]),np.array([b[j-1,4] for j in end])
def run(k,sec,cost):
    t,o,h,l,c=load(k,sec); n=len(c); pc=np.r_[c[0],c[:-1]]; tr=np.maximum(h,pc)-np.minimum(l,pc); atr=np.convolve(tr,np.ones(14)/14,'full')[:n]; e=c.copy(); a=2/201
    for i in range(1,n): e[i]=e[i-1]+a*(c[i]-e[i-1])
    SH=[];SL=[];out=[];busy={}
    for i in range(210,n-1):
        p=i-3
        if h[p]>=h[p-3:p].max() and h[p]>h[p+1:p+4].max(): SH.append(p)
        if l[p]<=l[p-3:p].min() and l[p]<l[p+1:p+4].min(): SL.append(p)
        if len(SH)<3 or len(SL)<3: continue
        for s in (1,-1):
            A=SH[-3:] if s>0 else SL[-3:]; B=SL[-3:] if s>0 else SH[-3:]; pa=(h if s>0 else l); pb=(l if s>0 else h)   # A: the line that breaks
            a1,a2,a3=[s*pa[x] for x in A]; b1,b2,b3=[s*pb[x] for x in B]
            if not(a1>a2>a3 and b1>b2>b3): continue
            sa=(a3-a1)/(A[2]-A[0]); sb=(b3-b1)/(B[2]-B[0]); la=lambda x:a1+sa*(x-A[0]); lb=lambda x:b1+sb*(x-B[0])
            if not(sa<0 and sb<0 and sa<sb): continue
            st=min(A[0],B[0]); ln=i-st
            if ln<20 or ln>150: continue
            ws=la(st)-lb(st); wi=la(i)-lb(i)
            if not(ws>0 and wi>0 and wi<=0.7*ws): continue
            if abs(a2-la(A[1]))>0.5*atr[i] or abs(b2-lb(B[1]))>0.5*atr[i]: continue
            if not(s*c[i]>la(i) and s*c[i-1]<=la(i-1)): continue
            en=c[i]; stop=(l[A[2]:i+1].min()-0.1*atr[i]) if s>0 else (h[A[2]:i+1].max()+0.1*atr[i]); R=s*(en-stop)
            if R<=0 or R>4*atr[i]: continue
            top=pa[A[0]]
            for ex in('2R','T','30'):
                if busy.get((s,ex),-1)>=i and busy.get((-s,ex),-1)>=i: pass
                if max(busy.get((1,ex),-1),busy.get((-1,ex),-1))>=i: continue
                tg=en+s*2*R if ex=='2R' else top if ex=='T' else None
                if ex=='T' and s*(top-en)<0.5*R: continue
                last=min(n-1,i+(30 if ex=='30' else 60)); r=None
                for j in range(i+1,last+1):
                    if (l[j]<=stop if s>0 else h[j]>=stop): r=s*((min(o[j],stop) if s>0 else max(o[j],stop))-en)/R; break
                    if tg is not None and (h[j]>=tg if s>0 else l[j]<=tg): r=s*(tg-en)/R; break
                    if j==last: r=s*(c[j]-en)/R
                if r is None: continue
                busy[(s,ex)]=j; out.append((t[i],s,ex,r-(cost if cost>=0.01 else cost*en)/R,1 if s*(c[i]-e[i])>0 else -1))
    return out,t[210],t[-1]
def st(x,mid):
    if len(x)<2: return f"n={len(x)}"
    r=np.array([q[3] for q in x]); hf=np.array([q[0]>=mid for q in x]); tt=r.mean()/r.std(ddof=1)*len(r)**.5
    return f"n={len(r):4d} atlag={r.mean():+.3f}R nyero={100*(r>0).mean():4.1f}% t={tt:+5.2f} felek={r[~hf].mean() if (~hf).any() else 0:+.3f}/{r[hf].mean() if hf.any() else 0:+.3f}"
L=[]
for name,ks,cost in(('arany',['GOLD'],0.3),('BTC+ETH',['BTC','ETH'],0.0007)):
    for sec,tf in((14400,'4h'),(3600,'1h')):
        allx=[];mid=0
        for k in ks: x,a,b=run(k,sec,cost); allx+=x; mid=(a+b)/2
        for ex in('2R','T','30'):
            y=[q for q in allx if q[2]==ex]; L.append(f"{name:8s}{tf} {ex:3s} {st(y,mid)}")
            if ex=='2R': L+= [f"           csak vetel (eso ek): {st([q for q in y if q[1]>0],mid)}",f"           csak eladas (emelkedo ek): {st([q for q in y if q[1]<0],mid)}",f"           EMA200 iranyaba: {st([q for q in y if q[4]>0],mid)}",f"           EMA200 ellen: {st([q for q in y if q[4]<0],mid)}"]
open(__file__.replace('run.py','eredmeny.txt'),'w').write('\n'.join(L)); print('\n'.join(L))
