exec(open('/home/claude/quantdesk/research/2026-12-29/lendulet-szint/data.py.txt').read().split("def run(side)")[0])
P=3552
def study(N,pct,s):
  ev=[];i=200
  while i<n-60:
    if H[i]-H[i-N]<=N+60:
      ref=(l[i-N+1:i+1].min() if s>0 else h[i-N+1:i+1].max());m=s*(c[i]-ref)/ref
      if m>=pct and H[i+48]-H[i]<144: ev.append((i,m));i+=48;continue
    i+=1
  if len(ev)<8:print(N,pct,s,len(ev));return
  ch={k:np.array([s*(c[i+k]/c[i]-1)*P for i,_ in ev]) for k in(1,4,12,24,48)}
  dep=[];hrs=[]
  for i,m in ev:
    best=c[i];t=0;back=m*c[i]/3
    for j in range(1,49):
      adv=(best-l[i+j]) if s>0 else (h[i+j]-best)
      if adv>=back:break
      x=h[i+j] if s>0 else l[i+j]
      if s*(x-best)>0:best=x;t=j
    dep.append(s*(best/c[i]-1)*P);hrs.append(t)
  R=[]
  for i,_ in ev:
    a=atr[i];r=None
    for j in range(1,49):
      if s*(c[i]-(l if s>0 else h)[i+j])>=2*a:r=-1;break
      if s*((h if s>0 else l)[i+j]-c[i])>=4*a:r=2;break
    if r is None:r=s*(c[i+48]-c[i])/(2*a)
    R.append(r-.0002*c[i]/(2*a))
  R=np.array(R);y=np.array([yr[i] for i,_ in ev])
  print('%2d ora >= %.1f%% (%d$) %s n=%d (2026: %d)'%(N,pct*100,pct*P,'EMELKEDES' if s>0 else 'ESES',len(ev),(y==2026).sum()))
  for k in ch:print('   +%2d ora: tovabb ment %2.0f%%, atlag %+.1f$ median %+.1f$ t %.1f'%(k,(ch[k]>0).mean()*100,ch[k].mean(),np.median(ch[k]),ch[k].mean()/ch[k].std()*len(ev)**.5))
  print('   fordulat elott meg: kvart/median/kvart',np.percentile(dep,[25,50,75]).round(0),'$, ora',np.percentile(hrs,[25,50,75]),' kotes %+.3fR t %.2f 09-17 %+.2f 18-26 %+.2f 2022+ %+.2f'%(R.mean(),R.mean()/R.std()*len(R)**.5,R[y<2018].mean(),R[y>=2018].mean(),R[y>=2022].mean()))
for s in(-1,1):
  for N,p in((5,.014),(10,.021),(10,.015),(5,.02)):study(N,p,s)
