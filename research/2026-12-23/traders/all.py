import json,subprocess,os,re,math,statistics as st
from concurrent.futures import ThreadPoolExecutor
S=[d for d in json.load(open('sig.json')) if (d['weeks'] or 0)>=156 and d['state']=='real']
def g(d):
    f='pg/'+d['id']+'.html'
    if not os.path.exists(f) or os.path.getsize(f)<50000: subprocess.run(['curl','-s','-m','25','-o',f,'https://www.mql5.com/en/signals/'+d['id']])
with ThreadPoolExecutor(3) as e: list(e.map(g,S))
P=[]
for d in S:
    try: s=open('pg/'+d['id']+'.html').read()
    except: continue
    q=re.search(r'growth_chart"\),acc,res,\{chart:\[\],table:\{years:\[(.*?)\]',s,re.S)
    if not q: continue
    M=sorted((int(y),int(m)+1,float(v)) for y,ms in re.findall(r'year:(\d+),yearly:[\-\d.eE]+,months:\{(.*?)\}',q[1]) for m,v in re.findall(r'"(\d+)":([\-\d.eE]+)',ms))
    e=re.search(r'By Equity:.*?([\d.]+)%',s,re.S)
    P.append((d,M,float(e[1]) if e else None))
def stat(r):
    e=p=1;dd=0
    for x in r: e*=1+x; p=max(p,e); dd=max(dd,1-e/p)
    return e,dd
R=[]
for d,M,eq in P:
    a=[x[2] for x in M if x[0]<=2024]; b=[x[2] for x in M if x[0]>=2025]
    if len(a)<24 or len(b)<6: continue
    e,dd=stat(a); an=e**(12/len(a))-1 if e>0 else -1; e2,d2=stat(b); a2=e2**(12/len(b))-1 if e2>0 else -1
    R.append(dict(n=d['name'],id=d['id'],an=an,dd=dd,cal=an/max(dd,.01),a2=a2,d2=d2,k=len(a),eq=eq))
print('oldal',len(P),'értékelhető',len(R))
sel=sorted([x for x in R if x['dd']<=.25 and x['cal']>=.5],key=lambda x:-x['cal']); top=sel[:10]; ids={x['id'] for x in sel}; rest=[x for x in R if x['id'] not in ids]
f=lambda n,X:print(n,len(X),'medián előtte %.0f%% utána %.0f%%/év, visszaesés utána medián %.0f%%, pluszos %d, átlag %.0f%%'%(100*st.median(x['an'] for x in X),100*st.median(x['a2'] for x in X),100*st.median(x['d2'] for x in X),sum(x['a2']>0 for x in X),100*st.mean(x['a2'] for x in X)))
f('mind',R);f('szűrt',sel);f('top10',top);f('kiesett',rest)
for x in top: print(x['id'],x['n'][:28],'előtte %.0f dd %.0f | utána %.0f dd %.0f | nyitott dd'%(100*x['an'],100*x['dd'],100*x['a2'],100*x['d2']),x['eq'])
rk=lambda v:{i:k for k,i in enumerate(sorted(range(len(v)),key=lambda i:v[i]))}
A=rk([x['cal'] for x in R]);B=rk([x['a2']/max(x['d2'],.01) for x in R]); n=len(R)
print('rang-korreláció %.2f'%(1-6*sum((A[i]-B[i])**2 for i in range(n))/(n*(n*n-1))))
# non-grid style: average win > average loss
