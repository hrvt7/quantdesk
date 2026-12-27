exec(open('bos.py').read().split("E=[];X=[]")[0])
R=[];Bd=[]
@njit
def after(T,O,H,L,C,starts,sides,sec):
    # every break in the new direction between one turn of the structure and the next, same swings as run()
    n=len(C);res=[];q=0;ph=pl=np.nan;uh=ul=False
    for i in range(30,n):
        if T[i]-T[i-1]>5*86400: uh=ul=False;continue
        c=i-5
        if H[c]==H[c-5:i+1].max(): ph=H[c];uh=True
        if L[c]==L[c-5:i+1].min(): pl=L[c];ul=True
        while q+1<len(starts) and starts[q+1]<=i:q+=1
        for s in(1,-1):
            lev=ph if s>0 else pl;ok=uh if s>0 else ul
            if not ok or (C[i]-lev)*s<=0:continue
            if s>0:uh=False
            else:ul=False
            if starts[q]<i and sides[q]==s:res.append((q,i))
    return res
for m in ['GOLD','BTC','ETH','ADA','BNB','LTC','XRP','SOL','LINK','DOGE','AVAX','EUR']:
    b=np.fromfile('/tmp/g1m.bin').reshape(-1,5) if m=='GOLD' else m1(m) if m in('BTC','ETH') else z5(m)
    f=lambda p:max(.4,p*.00013) if m=='GOLD' else p*(.0007 if m in('BTC','ETH') else .00015 if m=='EUR' else .001)
    for tf,sec in(('15p',900),('1ó',3600),('4ó',14400)):
        T,O,H,L,C=agg(b,sec).T.copy();A=atr(np.c_[T,O,H,L,C]);ev,_=run(T,O,H,L,C,A,sec);N=len(C)
        st=np.array([int(e[0]) for e in ev]);sd=np.array([int(e[1]) for e in ev]);k={}
        for q,i in after(T,O,H,L,C,st,sd,sec):k.setdefault(int(q),[]).append(int(i))
        for q in range(len(ev)-1):
            i0,s,cnt=st[q],sd[q],ev[q][3];bs=[i0]+k.get(q,[]);end=st[q+1]
            if end+5>=N or T[end]-T[i0]>400*86400:continue
            assert len(bs)-1==ev[q+1][3] or T[end]-T[i0]>5*86400
            seg=H[i0:end+1].max()-C[i0] if s>0 else C[i0]-L[i0:end+1].min()
            for mm,i in enumerate(bs[:5]):
                e=O[i+1];v,_z=trade(T,O,H,L,C,i+1,e,s,e-s*2*A[i],2.,f(e),0)
                R.append((m,tf,T[i],s,cnt,mm,len(bs)-1,race(T,H,L,i+1,C[i],s,2*A[i]),seg/A[i0],v,(C[i]-O[i])*s/A[i]))
R=pd.DataFrame(R,columns='m tf t s n k tot a move r body'.split());R.to_pickle('/tmp/R.pkl')
cut=pd.Timestamp('2025-01-01').timestamp();R['w']=(R.t//604800).astype(int);R['old']=R.t<cut;R['g']=R.n.clip(upper=3).astype(int)
def cs(v,w):
    m=v.mean();q=(v-m).groupby(w).sum();return m,np.sqrt((q**2).sum())/len(v)
def line(d,g,k):
    o=d[(d.g==g)&(d.k==k)];x=o[o.old&o.r.notna()];y=o[~o.old&o.r.notna()]
    if len(x)<60:return
    r=o[o.a!=0];mm,ss=cs((r.a>0).astype(float),r.w);e,se=cs(x.r,x.w);h=len(x)//2;x=x.sort_values('t')
    return (g,k,len(o),(o.tot>k).mean()*100,mm*100,ss*196,o[o.tot==k].move.median(),e*1000,e/se,x.r[:h].mean()*1000,x.r[h:].mean()*1000,len(y),y.r.mean()*1000)
pd.set_option('display.width',220);col='elotte utana n jon_meg_BOS% elobb_2ATR% +- ha_itt_vege_ment_ATR eur t fel1 fel2 n_uj uj'.split()
for tf in('mind','15p','1ó','4ó'):
    d=R if tf=='mind' else R[R.tf==tf];z=[line(d,g,k) for g in range(4) for k in range(5)];print('\n##',tf);print(pd.DataFrame([q for q in z if q],columns=col).round(1).to_string(index=False))
for m in('GOLD','BTC'):
    d=R[R.m==m];z=[line(d,g,k) for g in range(4) for k in range(4)];print('\n##',m);print(pd.DataFrame([q for q in z if q],columns=col).round(1).to_string(index=False))
f=R[R.k==0];print('\nAtlagos utana-szam elotte szerint',f.groupby('g').tot.mean().round(2).to_dict(),'mediant ment ATR',f.groupby('g').move.median().round(2).to_dict())
print('Adam peldaja: elotte 2, utana 3+:',round((f[f.g==2].tot>=3).mean()*100,1),'% | elotte 0:',round((f[f.g==0].tot>=3).mean()*100,1),'% elotte 3+:',round((f[f.g==3].tot>=3).mean()*100,1))
print('\nNagy CHoCH gyertya, L1, 2 ATR stop, 2R')
for tf,q in(('15p',1.6),('1ó',1.7),('4ó',1.6)):
    x=f[(f.tf==tf)&(f.body>q)&f.r.notna()].sort_values('t')
    for nm,x in(('mind',x),('GOLD',x[x.m=='GOLD']),('BTC',x[x.m=='BTC'])):
        a=x[x.old];b=x[~x.old];e,se=cs(a.r,a.w);h=len(a)//2;print(tf,nm,len(a),round(e*1000),'t',round(e/se,1),'felek',round(a.r[:h].mean()*1000),round(a.r[h:].mean()*1000),'| friss',len(b),round(b.r.mean()*1000))
