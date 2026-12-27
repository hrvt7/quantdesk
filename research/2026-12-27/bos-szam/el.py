import pandas as pd,numpy as np
E=pd.read_pickle('/tmp/E.pkl');X=pd.read_pickle('/tmp/X.pkl');cut=pd.Timestamp('2025-01-01').timestamp()
for D in(E,X):D['g']=D.n.clip(upper=4).astype(int);D['w']=(D.t//604800).astype(int);D['old']=D.t<cut
def se(v,w): # weekly cluster
    m=v.mean();q=(v-m).groupby(w).sum();return m,np.sqrt((q**2).sum())/len(v)
def pct(d,c):
    d=d[d[c]!=0];return (d[c]>0).astype(float),d.w
def row(d,c):
    v,w=pct(d,c)
    if len(v)<20:return f'   –   ({len(v)})'
    m,s=se(v,w);return f'{m*100:5.1f}% ±{s*196:3.1f} ({len(v)})'
def diff(a,b,c):
    v,w=pct(a,c);u,x=pct(b,c);m,s=se(v,w);n,r=se(u,x);return f'{(m-n)*100:+.1f} t {(m-n)/np.hypot(s,r):+.1f}'
print('ESEMENY',len(E),'BOS-szam eloszlas',E.g.value_counts(normalize=True).sort_index().round(3).to_dict())
for tf in['15p','1ó','4ó','mind']:
  for old in(True,False):
    d=E[(E.old==old)&((E.tf==tf)|(tf=='mind'))];print('\n##',tf,'tanulo' if old else 'friss 2025-')
    for g in range(5):
        k=d[d.g==g];b=k[k.b.notna()];bm=b.b.mean()*100
        print(f' elotte {g}{"+" if g==4 else " "} BOS | A 2ATR {row(k,"a")} | B uj BOS elobb {bm:5.1f}% | kint marad 3 gy {k.hold.mean()*100:4.1f}% -> onnan {row(k[k.hold],"a2")} | elso uj BOS utan {row(k[k.has4],"a4")}')
    print('  osszes',row(d,'a'),'| lepcso',row(d[d.hold],'a2'),'| BOS utan',row(d[d.has4],'a4'),'| 0-1 vs 3+:',diff(d[d.g<=1],d[d.g>=3],'a'))
print('\nPIACONKENT 0-1 vs 3+ (minden idosik, teljes)')
for m,d in E.groupby('m'):print(m,row(d[d.g<=1],'a'),row(d[d.g==2],'a'),row(d[d.g>=3],'a'))
print('\nELOZMENY otodok')
for c in['size','dur','body']:
    for tf in['15p','1ó','4ó']:
        d=E[E.tf==tf];q=d[d.old][c].quantile([.2,.4,.6,.8]).values;k=np.digitize(d[c],q)
        for old in(True,False):
            e=d[d.old==old];kk=k[(d.old==old).values];print(c,tf,'tan ' if old else 'uj  ',np.round(q,1),' '.join(row(e[kk==i],'a') for i in range(5)),'| also-felso',diff(e[kk==0],e[kk==4],'a'))
print('\nKOTESEK (euro 1000 kockazattal)')
R=[]
for (tf,l,st,rr),d in X.groupby(['tf','l','st','rr']):
  for gn,f in(('mind',d.g>=0),('0',d.g==0),('1',d.g==1),('2',d.g==2),('3',d.g==3),('4+',d.g==4)):
    for mk,h in(('osszes',d.m!=''),('GOLD',d.m=='GOLD'),('BTC',d.m=='BTC')):
      a=d[f&h&d.old].sort_values('t');b=d[f&h&~d.old]
      if len(a)<100:continue
      m,s=se(a.r,a.w);z=len(a)//2;R.append((mk,tf,l,st,rr,gn,len(a),m*1000,m/s,a.r[:z].mean()*1000,a.r[z:].mean()*1000,len(b),b.r.mean()*1000 if len(b) else np.nan))
R=pd.DataFrame(R,columns='piac tf lepcso stop cel bos n eur t fel1 fel2 n_uj uj'.split());pd.set_option('display.width',220)
print(len(R),'cella; plusz',(R.eur>0).sum(),'t>=2',(R.t>=2).sum(),'atment',((R.t>=3.5)&(R.eur>50)&(R.fel1>0)&(R.fel2>0)&(R.uj>0)).sum())
print(R.sort_values('t',ascending=False).head(14).round(1).to_string());print(R[(R.piac=='osszes')&(R.bos=='mind')&(R.cel==2)].round(1).to_string())
