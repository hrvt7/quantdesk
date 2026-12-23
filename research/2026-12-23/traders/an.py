import json,re,html,math,statistics as st
C=json.load(open('c.json')); L=[]
f=lambda x:float(x.replace(' ','').replace('\xa0','').replace('−','-'))
for d in C:
    s=open('pg/'+d['id']+'.html').read()
    t=html.unescape(re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',re.sub(r'<script.*?</script>','',s,flags=re.S))))
    g=lambda r:(lambda m:m and m.group(1))(re.search(r,t))
    q=re.search(r'growth_chart"\),acc,res,\{chart:\[\],table:\{years:\[(.*?)\]',s,re.S)
    if not q: print('nincs havi',d['id'],d['name'],len(s)); continue
    M=[];Y={}
    for y,yr,ms in re.findall(r'year:(\d+),yearly:([\-\d.eE]+),months:\{(.*?)\}',q[1]):
        Y[int(y)]=float(yr)*100
        for m,v in re.findall(r'"(\d+)":([\-\d.eE]+)',ms): M.append((int(y),int(m)+1,float(v)*100))
    M.sort(); r=[x[2] for x in M]
    d['eq']=f(g(r'By Equity: ([\d.]+)%') or '-1'); d['bal']=f(g(r'By Balance: ([\d.]+)%') or '-1')
    pp=re.search(r'Gross Profit: [\-\d ,.]+ \w+ ?\( ?([\d ]+) pips',t); pl=re.search(r'Gross Loss: [\-\d ,.]+ \w+ ?\( ?([\d ]+) pips',t)
    d['pip']=(f(pp[1])/max(1,f(pl[1]))) if pp and pl else None
    d['hold']=g(r'Avg holding time: ([\w ]+?) Recovery'); d['last']=g(r'Latest trade: ([\w ]+? ago)')
    d['aw']=f(g(r'Average Profit: ([\-\d ,.]+?) \w') or '0'); d['al']=f(g(r'Average Loss: ([\-\d ,.]+?) \w') or '0')
    d['algo']=g(r'Algo trading: (\d+)%'); d['broker']=g(r'growth since \d+ [\d ,\-]+% (\S+)'); d['sym']=g(r'Distribution Symbol Deals Sell Buy (.*?) \d')
    d['Y']={k:round(v) for k,v in Y.items()}; d['n']=len(r); d['r']=r; d['M']=M
    d['t']=st.mean(r)/(st.stdev(r)/math.sqrt(len(r))); d['l24']=(math.prod(1+x/100 for x in r[-24:])**(12/min(24,len(r)))-1)*100
    d['annM']=(math.prod(1+x/100 for x in r)**(12/len(r))-1)*100; d['worst']=min(r)
    L.append(d)
json.dump(L,open('full.json','w'))
def why(d):
    w=[]
    if d['eq']>25: w.append('nyitott visszaesés %.0f%%'%d['eq'])
    if (d['plus'] or 0)>=90: w.append('90%+ nyerés')
    if d['pip'] and d['pip']<1: w.append('pipben veszteséges')
    if d['l24']<=0: w.append('utóbbi 2 év mínusz')
    if d['last'] and ('month' in d['last'] or 'year' in d['last'] or (re.match(r'(\d+) days',d['last']) and int(d['last'].split()[0])>30)): w.append('nem aktív')
    if d['annM']/max(d['eq'],d['bal'],1)<.5: w.append('arány<0,5')
    if d['aw'] and -d['al']>3*d['aw']: w.append('átl. bukó >3× nyerő')
    return w
ok=[]
for d in L:
    w=why(d); 
    if not w: ok.append(d)
    print(('OK  ' if not w else '--  ')+d['id'],d['name'][:24],'eq %.0f bal %.0f'%(d['eq'],d['bal']),'év %.0f l24 %.0f t %.1f'%(d['annM'],d['l24'],d['t']),'pip',d['pip'] and round(d['pip'],2),'; '.join(w))
print(len(ok))
for d in ok: print('\n',d['id'],d['name'],d['pl'],d['broker'],d['sym'],'ár',d['price'],'egy',d['balance'],'tart',d['hold'],'utolsó',d['last'],'nyer',d['plus'],'aw/al',d['aw'],d['al'],'algo',d['algo'],'legrosszabb hó %.0f'%d['worst'],'1:%d'%d['leverage'],'előfiz',d['subscribers'],'\n',d['Y'])
