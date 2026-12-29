exec(open('/home/claude/quantdesk/research/2026-12-29/lendulet-szint/data.py.txt').read().split("def run(side)")[0])
P={}
def outcome(i,s):
  a=atr[i];C=.0002*c[i]/(2*a)
  for j in range(1,49):
    if s*(c[i]-(l if s>0 else h)[i+j])>=2*a:return -1-C,j
    if s*((h if s>0 else l)[i+j]-c[i])>=4*a:return 2-C,j
  return s*(c[i+48]-c[i])/(2*a)-C,48
OK=[i for i in range(60,n-48) if atr[i]>0 and H[i+48]-H[i]<144 and 8<=vh[i]+1<=20]
okset=np.zeros(n,bool);okset[OK]=1
O={s:{i:outcome(i,s) for i in OK} for s in(1,-1)}
def st(R):
  y=np.array([yr[i] for i,_ in R]);r=np.array([x for _,x in R]);
  return len(r),r.mean(),r.mean()/r.std()*len(r)**.5,r[y<2018].mean(),r[y>=2018].mean(),(r>0).mean()
def run(cond,s):
  R=[];i=60
  while i<n-48:
    if okset[i] and cond(i): r,j=O[s][i];R.append((i,r));i+=j
    else:i+=1
  return R
base={}
for s in(1,-1):
  x=run(lambda i:True,s);base[s]=st(x)[1];a=np.array([O[s][i][0] for i in OK]);base[s]=a.mean();print('szuro nelkul','vetel' if s>0 else 'eladas','%d kotes %+.3f; minden ora atlaga %+.3f'%(*st(x)[:2],a.mean()))
for s in(-1,1):
  print('\nELADAS eses utan' if s<0 else '\nVETEL emelkedes utan');print('ora  $   kotes atlagR   t    09-17   18-26  nyero  jobb-a-semminel')
  for back in(2,4,8,16,24):
    for d in(20,30,40,50,62,80,100):
      k=d/12.9
      R=run(lambda i:H[i]-H[i-back]<100 and s*(c[i]-c[i-back])>k*atr[i],s)
      if len(R)<20:continue
      z=st(R);ok=z[0]>=100 and z[1]>.05 and z[3]>0 and z[4]>0 and z[2]>=3 and z[1]-base[s]>=.05
      print('%3d %4d %6d %+.3f %+5.2f %+.3f %+.3f %4.0f%% %+.3f %s'%(back,d,*z[:2],z[2],z[3],z[4],z[5]*100,z[1]-base[s],'<<<' if ok else ''))
