import re
s=open('model.py').read();s=s[:s.index("if not SH:")];exec(s)
sg=T[:,2:3]*grp[row][:,:6];ag=(sg>0).sum(1);d=pd.DataFrame(dict(si=T[:,8].astype(int),t=Tc,g=T[:,3],r=T[:,4],q=0.,te=T[:,7]))
for a,b in((0,1),(2,3),(4,4),(5,6)):
    x=d[(ag>=a)&(ag<=b)];print('egyetért',a,b,'díj előtt n,m,t',cl(x.g.values,x.t.values))
st=np.array(K)[T[:,1].astype(int)];nm=sym[T[:,8].astype(int)];tt=sec[T[:,8].astype(int)]
c=np.zeros(len(T),bool)
for k,s_,f in(('day_range','GOLD',900),('orb','GOLD',900),('flag','GOLD',3600),('double_top','BTC',900)):
    m=(st==k)&(nm==s_)&(tt==f);c|=m;rep(k+' '+s_,d[m]);rep('   egyetért>=4',d[m&(ag>=4)])
gd=c&(nm=='GOLD')
for n,m in(('arany hármas',gd),('mind a 4',c&(Tc>=d.t[gd].min()))):
    for k in(99,2,1):
        x=cap(d[m],k);rep(f'{n} napi max {k}',x)
    x=cap(d[m],2);mo=pd.Series(x.r.values).groupby(pd.to_datetime(x.t.values,unit='s').strftime('%Y')).agg(['size','sum']);print(mo.round(1).to_string());print('kötés/nap',len(x)/((x.t.max()-x.t.min())/86400*5/7))
