import re,subprocess,time,json,html
out={}
def get(u):
    for _ in range(3):
        r=subprocess.run(['curl','-s','-m','20',u],capture_output=True); s=r.stdout.decode('utf8','ignore')
        if len(s)>20000: return s
        time.sleep(2)
    return ''
def num(x):
    x=re.sub(r'[^\d.\-KM]','',x); m=1000 if 'K' in x else 1e6 if 'M' in x else 1
    try: return float(re.sub('[KM]','',x))*m
    except: return None
for n in ('mt5','mt4'):
    for p in range(1,80):
        s=get(f'https://www.mql5.com/en/signals/{n}/list/page{p}?orderby=weeks')
        rows=s.split('<div class="row signal">')[1:]
        if not rows: print(n,p,'empty',len(s)); break
        w=[]
        for r in rows:
            i=re.search(r'/signals/(\d+)"',r); 
            if not i: continue
            g=lambda c:(lambda m:num(html.unescape(re.sub('<[^>]+>','',m.group(1)))) if m else None)(re.search(r'<div class="col-'+c+r'[^"]*"[^>]*>(.*?)</div>',r,re.S))
            nm=re.search(r'class="name">(.*?)</span>',r); st=re.search(r'ico_state (\w+)',r); pm=re.search(r'Profit/Month: ([\-\d.]+)',r)
            d=dict(id=i[1],pl=n,name=html.unescape(nm[1]) if nm else '',state=st[1] if st else '',pm=pm and float(pm[1]),**{c:g(c) for c in ('price','growth','subscribers','balance','weeks','experts','trades','plus','pf','drawdown','leverage')})
            out[i[1]]=d; w.append(d['weeks'] or 0)
        if p in(1,2) or p%10==0: print(n,p,len(w),w[:2],w[-1:],flush=True)
        if w and max(w)<104: break
        time.sleep(.4)
json.dump(list(out.values()),open('sig.json','w')); print(len(out))
