import json,glob,numpy as np,collections as C
G={'arany':['GOLD'],'kripto':['BTC','ETH'],'deviza_2ev':['EURUSD','GBPUSD','USDJPY','USDCHF','USDCAD','AUDUSD','NZDUSD','EURJPY','GBPJPY','EURGBP'],'index_2ev':['i_US30','i_US100','i_US500','i_DAX'],'nyersanyag_2ev':['i_CL','i_BZ','i_NG','SILVER','i_XPT','i_XCU']}
G['rovid_egyutt']=G['deviza_2ev']+G['index_2ev']+G['nyersanyag_2ev']
def st(r,h):
    r=np.array(r); n=len(r)
    if n<2: return f"n={n}"
    t=r.mean()/r.std(ddof=1)*n**.5; a,b=r[~h],r[h]
    return f"n={n:5d} atlag={r.mean():+.3f}R nyero={100*(r>0).mean():4.1f}% t={t:+5.2f} felek={a.mean() if len(a) else 0:+.3f}/{b.mean() if len(b) else 0:+.3f}"
out=[]
for g,ks in G.items():
    d=C.defaultdict(lambda:([],[]))
    for k in ks:
        j=json.load(open(f'/tmp/bt/out2/{k}.json')); mid=(j['from']+j['to'])/2
        for x in j['trades']: d[(x['cls'],x['cell'])][0].append(x['r']); d[(x['cls'],x['cell'])][1].append(x['t']>=mid)
    out.append(f"\n== {g} ({', '.join(ks)})")
    for cls in('with','against','none'):
        for cell in('WG','W2R','W24','AG','A2R','A24'):
            r,h=d[(cls,cell)]; out.append(f"  {cls:8s}{cell:4s} {st(r,np.array(h,bool))}")
out.append("\n== FO cella (with WG) piaconkent")
for k in sorted(set(sum(G.values(),[]))):
    j=json.load(open(f'/tmp/bt/out2/{k}.json')); mid=(j['from']+j['to'])/2; x=[q for q in j['trades'] if q['cls']=='with' and q['cell']=='WG']; out.append(f"  {k:9s}{st([q['r'] for q in x],np.array([q['t']>=mid for q in x],bool))}")
j=json.load(open('/tmp/bt/out2/GOLD.json')); x=[q for q in j['trades'] if q['cls']=='with' and q['cell']=='WG']; out.append("\n== arany FO cella evente: "+' '.join(f"{y}:{np.mean([q['r'] for q in x if 1970+q['t']//31557600==y]):+.2f}({sum(1 for q in x if 1970+q['t']//31557600==y)})" for y in range(2009,2027) if any(1970+q['t']//31557600==y for q in x)))
open('eredmeny.txt','w').write('\n'.join(out)); print('\n'.join(out))
