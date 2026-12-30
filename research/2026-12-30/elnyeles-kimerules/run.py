import pandas as pd,numpy as np
R=[]
for s in('BTC','ETH'):
  d=pd.read_csv(f'/tmp/of_{s}.csv',header=None).to_numpy(float);t,o0,h0,l0,c0,v,b=d.T
  for sd in(1,-1):
    o,h,l,c=(o0,h0,l0,c0) if sd>0 else(-o0,-l0,-h0,-c0);sell=(v-b) if sd>0 else b
    pc=np.r_[c[0],c[:-1]];a=pd.Series(np.maximum(h-l,np.maximum(abs(h-pc),abs(l-pc)))).rolling(14).mean().to_numpy()
    busy={}
    for i in range(40,len(c)-110):
      p=i-4 # leg p-12..p
      A=a[p]
      if not c[p-12]-c[p]>=3*A or t[i]-t[p-12]!=16*900:continue
      w=slice(p+1,i+1);lg=slice(p-11,p+1)
      cl=np.r_[c[p],c[w]]
      if cl.max()-cl.min()>A or l[w].min()<l[lg].min()-.25*A:continue
      V=v[lg].mean();W=v[w].mean()
      if V<=0 or v[w].sum()<=0:continue
      k='elnyeles' if W>=1.5*V and sell[w].sum()/v[w].sum()>=.52 else 'kimerules' if W<=.5*V and v[p-5:p+1].sum()<v[p-11:p-5].sum() else 'egyik sem'
      st=min(l[lg].min(),l[w].min())-.1*A;hi=h[w].max()
      for en in'AB':
        if busy.get((k,en),0)>i:continue
        e=i+1
        if en=='B':
          e=None
          for j in range(i+1,i+5):
            if l[j]<=st:break
            if c[j]>hi:e=j+1;break
          if e is None:continue
        x=o[e];r=x-st
        if r<=0:continue
        q=None
        for j in range(e,e+96):
          if l[j]<=st:q=(min(st,o[j]) if j>e else st);q=(q-x)/r;break
          if h[j]>=x+2*r:q=2;break
        if q is None:q=(c[j]-x)/r
        busy[(k,en)]=j;R.append((s,k,en,sd,t[e],q,abs(x)/r))
r=pd.DataFrame(R,columns='s k en sd t r n'.split()).sort_values('t');mid=(1577836800+1796082300)/2
print('jel        belepo oldal    db  dij nelkul     t | 0,02%    t    felek      | 0,07%  nyero')
for k in('elnyeles','kimerules','egyik sem'):
  for en in'AB':
    for sd in(0,1,-1):
      x=r[(r.k==k)&(r.en==en)&((r.sd==sd)|(sd==0))];q=x.r-.0002*x.n;f=lambda y:y.mean()/y.std()*len(y)**.5
      print(k.ljust(10),en,{0:'mind',1:'vetel',-1:'eladas'}[sd].ljust(6),'%6d %+.3f %+5.1f | %+.3f %+5.1f %+.3f %+.3f | %+.3f %3.0f%%'%(len(x),x.r.mean(),f(x.r),q.mean(),f(q),q[x.t<mid].mean(),q[x.t>=mid].mean(),(x.r-.0007*x.n).mean(),(x.r>0).mean()*100))
