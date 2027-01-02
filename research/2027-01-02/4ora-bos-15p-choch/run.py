import numpy as np, pandas as pd
def load(s):
    a=np.fromfile(f'/tmp/sf/{s}.f64').reshape(-1,7); return a[:,0].astype('int64'),a[:,1],a[:,2],a[:,3],a[:,4]
def agg(t,o,h,l,c,sec):
    k=t//sec; i=np.r_[0,np.flatnonzero(np.diff(k))+1]; e=np.r_[i[1:],len(t)]-1
    return k[i]*sec+sec,o[i],np.maximum.reduceat(h,i),np.minimum.reduceat(l,i),c[e]   # first item: END time
def atr(h,l,c,n=14):
    p=np.r_[c[0],c[:-1]]; return pd.Series(np.maximum(h,p)-np.minimum(l,p)).ewm(alpha=1/n,adjust=False).mean().values
def last_low(l,w=3):
    """index of the last pivot low confirmed at or before each bar (known only w bars later)"""
    n=len(l); m=np.full(n,-1)
    for i in range(w,n-w):
        if l[i]<l[i-w:i].min() and l[i]<=l[i+1:i+w+1].min(): m[i+w]=i
    return np.maximum.accumulate(m)
def half(t5,o5,h5,l5,c5,i0,e,st,R):
    d=st-e; tg=e-R*d; tend=t5[i0]+10*86400
    j1=min(len(t5),i0+2881); H=h5[i0:j1]>=st; G=l5[i0:j1]<=tg
    a=int(H.argmax()) if H.any() else 10**9; b=int(G.argmax()) if G.any() else 10**9; z=int(np.searchsorted(t5[i0:j1],tend))-1; z=min(z,j1-i0-1)
    if min(a,b)>z: return (e-c5[i0+z])/d,z
    if a<=b: return (e-max(st,o5[i0+a]))/d,a
    return (e-min(tg,o5[i0+b]))/d,b
def bos_list(E4,l4,c4):
    p=last_low(l4); ok=p>=0; lv=np.where(ok,l4[p],-np.inf); out=[]
    for i in range(1,len(c4)):
        if p[i]>=0 and c4[i]<lv[i] and c4[i-1]>=lv[i]: out.append((i,p[i]))
    return out
def side(m,raw,cost,gold,opp):
    t,o,h,l,c=raw
    if m<0: o,h,l,c=-o,-l,-h,-c
    E4,o4,h4,l4,c4=agg(t,o,h,l,c,14400); E,oq,hq,lq,cq=agg(t,o,h,l,c,900); A=atr(hq,lq,cq); pv=last_low(lq)
    vie=pd.to_datetime(E,unit='s',utc=True).tz_convert('Europe/Vienna').hour.values
    B=bos_list(E4,l4,c4); ends=np.sort(np.r_[[E4[i] for i,_ in B],opp]); rows=[]; free={k:0 for k in 'ABCD'}
    def add(v,q,e,st,i0=None):
        if gold and not 8<=vie[q]<22: return False
        if st-e<.0005*abs(e): return False
        if E[q]<free[v]: return True
        i=int(np.searchsorted(t,E[q])) if i0 is None else i0
        if i>=len(t): return True
        k=cost(abs(e))/(st-e); r3,a=half(t,o,h,l,c,i,e,st,3); r5,b=half(t,o,h,l,c,i,e,st,5); free[v]=t[min(len(t)-1,i+max(a,b))]+300
        rows.append((v,'eladas' if m>0 else 'vetel',int(E[q]),r3,r5,k,(a+b)/2/12,100*(st-e)/abs(e))); return True
    for i,p in B:
        H=i-int(np.argmax(h4[p:i+1][::-1])); top=h4[H]; z=H
        for q in range(H,max(H-4,-1),-1):
            if c4[q]>o4[q]: z=q; break
        bot=l4[z]; t0=E4[i]; nx=np.searchsorted(ends,t0,side='right'); stop_t=min(t0+60*14400,ends[nx] if nx<len(ends) else 1<<60)
        q0=int(np.searchsorted(E,t0,side='right')); q1=int(np.searchsorted(E,stop_t,side='right'))
        low=l4[i]; touch=-1; prem=False
        # D: first 15m CHoCH after the BOS, no zone
        for q in range(q0,q1):
            if cq[q]>top: break
            x=pv[q]
            if x>=0 and E[x]-900>=t0 and cq[q]<lq[x] and cq[q-1]>=lq[x]:
                s=max(0,x-3); 
                if add('D',q,cq[q],hq[s:q+1].max()+.05*A[q]): break
        for q in range(q0,q1):
            if hq[q]>=bot: touch=q; prem=bot>=(top+low)/2; break
            low=min(low,lq[q])
        if touch<0: continue
        if prem:   # C: limit at the zone's lower edge, filled inside the 15m bar
            f0=int(np.searchsorted(t,E[touch]-900)); f=f0
            while f<len(t) and h[f]<bot: f+=1
            e=max(bot,o[f]); st=top+.05*A[touch-1]
            if e<st:
                if h[f]>=st:
                    if not(gold and not 8<=vie[touch]<22) and st-e>=.0005*abs(e) and E[touch]>=free['C']:
                        r=(e-max(st,o[f]))/(st-e); rows.append(('C','eladas' if m>0 else 'vetel',int(E[touch]),r,r,cost(abs(e))/(st-e),0,100*(st-e)/abs(e)))
                else: add('C',touch,e,st,f+1)
        for q in range(touch,min(q1,touch+97)):
            if cq[q]>top: break
            x=pv[q]
            if x>=0 and E[x]-900>=t0 and cq[q]<lq[x] and cq[q-1]>=lq[x]:
                st=hq[max(0,touch-3):q+1].max()+.05*A[q]
                okb=add('B',q,cq[q],st)
                if prem: add('A',q,cq[q],st)
                if okb: break
    return rows,[E4[i] for i,_ in B]
def streak(v):
    m=c=0
    for a in v: c=c+1 if a<0 else 0; m=max(m,c)
    return m
allr=[]
for s in('BTC','ETH','GOLD'):
    raw=load(s); gold=s=='GOLD'; cost=(lambda e:max(.4,.00013*e)) if gold else (lambda e:.00075*e)
    t,o,h,l,c=raw; _,_,h4,l4,c4=agg(*raw,14400); E4=agg(*raw,14400)[0]
    dn=[E4[i] for i,_ in bos_list(E4,l4,c4)]; up=[E4[i] for i,_ in bos_list(E4,-h4,-c4)]
    for m,op in((1,up),(-1,dn)): allr+=[(s,)+r for r in side(m,raw,cost,gold,op)[0]]
r=pd.DataFrame(allr,columns=['sym','v','irany','t','r3','r5','k','ora','stop']); r['rh']=(r.r3+r.r5)/2; r['day']=r.t//86400; r.to_csv('/tmp/sf/bos4.csv',index=False)
N={'A':'A minden feltétel','B':'B premium nélkül','C':'C CHoCH nélkül, limit','D':'D zóna nélkül'}
for s in('BTC','ETH','GOLD'):
    print(f'\n== {s}'); z=r[r.sym==s]; mid=(z.t.min()+z.t.max())/2
    for v in 'ABCD':
        q=z[z.v==v].sort_values('t')
        if len(q)<5: print(N[v],'n=',len(q)); continue
        print(f"{N[v]:22s} n={len(q)} stop medián {q.stop.median():.2f}% tartás átlag {q.ora.mean():.0f} óra, költség átlag {100*q.k.mean():.1f} €")
        for nm,col in(('fele-fele','rh'),('mind 3R','r3'),('mind 5R','r5')):
            x=q[col]-q.k; d=x.groupby(q.day).sum(); tt=d.mean()/(d.std(ddof=1)/len(d)**.5)
            print(f"   {nm:9s} {100*x.mean():+6.1f} € | pluszos {100*(x>0).mean():3.0f}% | felek {100*x[q.t<mid].mean():+6.1f} ({(q.t<mid).sum()}) / {100*x[q.t>=mid].mean():+6.1f} ({(q.t>=mid).sum()}) | t {tt:+.1f} | bukósor {streak(x.values)} | költség nélkül {100*q[col].mean():+6.1f} | dupla költség {100*(x-q.k).mean():+6.1f} | eladás {100*x[q.irany=='eladas'].mean():+.1f} vétel {100*x[q.irany=='vetel'].mean():+.1f}")
