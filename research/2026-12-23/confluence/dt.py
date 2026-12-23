s=open('model.py').read();s=s[:s.index("if not SH:")];exec(s)
h=np.array(json.load(open('h4.json')));st=np.array(K)[T[:,1].astype(int)];nm=sym[T[:,8].astype(int)];tt=sec[T[:,8].astype(int)]
m=(st=='double_top')&(nm=='BTC')&(tt==900);x=T[m];i=np.searchsorted(h[:,0]+14400,x[:,6],side='right')-1;ok=i>5
sl=np.where(ok,np.sign(h[i,2]-h[i-5,2]),0);d=pd.DataFrame(dict(si=x[:,8].astype(int),t=x[:,6],g=x[:,3],r=x[:,4],q=0.,te=x[:,7]))
f=sl==x[:,2];rep('4 órás szűrővel',d[f]);rep('szűrő ellen',d[~f])
for y in range(2021,2027):
    z=d[f&(pd.to_datetime(d.t,unit='s').dt.year.values==y)];print(y,len(z),round(z.r.mean(),3))
rep('2025-től',d[f&(d.t.values>=1735689600)]);rep('2025 előtt',d[f&(d.t.values<1735689600)])
