import { readFileSync } from "fs";
type X={c:string;m:string;t:number;xt:number;side:number;r:number};
const M=["GOLD","SILVER","BTC","ETH","EURUSD"],A:X[]=[];for(const m of M)for(const [s,tf,t,xt,side,r] of JSON.parse(readFileSync(`rank_${m}.json`,"utf8")))A.push({c:`${m} ${s} ${tf}`,m,t,xt,side,r});
A.sort((a,b)=>a.t-b.t);const T0=Date.UTC(2022,8,19)/1e3,T1=Date.UTC(2026,11,23)/1e3,MID=(T0+T1)/2,Y3=3*31557600;
const Q:number[]=[T0];for(let y=2022;y<2027;y++)for(const k of [0,3,6,9]){const t=Date.UTC(y,k,1)/1e3;if(t>T0&&t<T1)Q.push(t);}
type S={n:number;p:number;w:number};const cells=new Map<string,X[]>();for(const x of A)(cells.get(x.c)??cells.set(x.c,[]).get(x.c)!).push(x);for(const c of cells.values())c.sort((a,b)=>a.xt-b.xt);
const rank:Map<string,S>[]=Q.map(q=>{const o=new Map<string,S>();for(const [c,x] of cells){const z=x.filter(v=>v.xt<=q&&v.xt>q-Y3),n=z.length;if(n<50)continue;const s=z.reduce((a,v)=>a+v.r,0),mu=s/n,w=new Map<number,number>();for(const v of z){const k=Math.floor(v.t/604800);w.set(k,(w.get(k)??0)+v.r-mu);}let vv=0;for(const g of w.values())vv+=g*g;o.set(c,{n,p:s/(n+200),w:vv?s/Math.sqrt(vv):0});}return o;});
const E=A.filter(x=>x.t>=T0&&x.t<T1),qi=(t:number)=>{let i=Q.length-1;while(Q[i]>t)i--;return i;},QI=E.map(x=>qi(x.t));
const df=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Vienna"}),dc=new Map<number,string>(),day=(t:number)=>{const k=Math.floor(t/900);let v=dc.get(k);if(!v)dc.set(k,v=df.format(new Date(t*1e3)));return v;};
let seed=1;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;let z=seed;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return((z^z>>>14)>>>0)/4294967296;};
type O={mk:string[];max:number;ok:Set<string>[];rand?:boolean;picks?:Map<string,number>};
function acct(o:O){let open:X[]=[];const done:X[]=[];let i=0;const mk=new Set(o.mk);
 while(i<E.length){let j=i;const t=E[i].t;while(j<E.length&&E[j].t===t)j++;let g=[];for(let k=i;k<j;k++)if(mk.has(E[k].m)&&o.ok[QI[k]].has(E[k].c))g.push(E[k]);const R=rank[QI[i]];i=j;if(!g.length)continue;
  const cl=open.filter(p=>p.xt<=t).sort((a,b)=>a.xt-b.xt);if(cl.length){done.push(...cl);open=open.filter(p=>p.xt>t);}
  const d=day(t);let sum=0,run=0,k=done.length-1;const td=[];while(k>=0&&day(done[k].xt)===d)td.push(done[k--].r);for(const r of td.reverse()){sum+=r;run=r<0?run+1:0;}if(sum<=-3||run>=3)continue;
  if(o.rand)g=g.map(x=>[rnd(),x] as const).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);else g.sort((a,b)=>(R.get(b.c)!.p-R.get(a.c)!.p)||(a.c<b.c?-1:1));
  for(const x of g){if(open.filter(p=>p.m===x.m).length>=o.max)continue;open.push(x);if(o.picks)o.picks.set(x.c,(o.picks.get(x.c)??0)+1);}}
 done.push(...open.sort((a,b)=>a.xt-b.xt));let c=0,p=0,dd=0,h=0;for(const x of done){c+=x.r;if(x.t<MID)h+=x.r;p=Math.max(p,c);dd=Math.max(dd,p-c);}const e=(v:number)=>Math.round(v*1000),z=22.724/dd;return{n:done.length,tot:e(c),h1:e(h),h2:e(c-h),dd:e(dd),s1:e(h*z),s2:e((c-h)*z),st:e(c*z)};}
const sel=(f:(s:S)=>boolean,top=99)=>rank.map(r=>{const o=new Set<string>();for(const m of M){[...r].filter(([c,s])=>c.startsWith(m+" ")&&f(s)).sort((a,b)=>b[1].p-a[1].p).slice(0,top).forEach(([c])=>o.add(c));}return o;});
const all=sel(()=>true),pos=sel(s=>s.p>0&&s.n>=100&&s.w>=1),top=sel(s=>s.p>0&&s.n>=100&&s.w>=1,3),base=rank.map((r,i)=>M.map(m=>[m,[...r].filter(([c,s])=>c.startsWith(m+" ")&&s.n>=100).map(x=>x[0])] as const));
const draw=(ok:Set<string>[])=>ok.map((o,i)=>{const z=new Set<string>();for(const [m,l] of base[i]){const n=[...o].filter(c=>c.startsWith(m+" ")).length,a=[...l];for(let k=0;k<n&&a.length;k++)z.add(a.splice(Math.floor(rnd()*a.length),1)[0]);}return z;});
console.log("cellák",cells.size,"jelek",E.length,"| indulható cella negyedévente: mind",all.map(x=>x.size).join(" "),"| pozitív",pos.map(x=>x.size).join(" "));
const pc=(a:number[],q:number)=>[...a].sort((x,y)=>x-y)[Math.floor(q*(a.length-1))];
for(const [mn,mk] of [["ÖT PIAC",M],["CSAK ARANY",["GOLD"]]] as [string,string[]][]){console.log("==",mn);for(const [n,ok,max,sw] of [["1 legerősebb",all,1,0],["2 top 3 egyszerre",all,3,0],["3 csak pozitív",pos,1,1],["3b pozitív, 3 cella",top,1,1],["3c pozitív, 3 nyitva",pos,3,1]] as [string,Set<string>[],number,number][]){
 const picks=new Map<string,number>(),a=acct({mk,max,ok,picks}),z=[];for(let i=0;i<200;i++){seed=i*7919+1;z.push(acct({mk,max,ok:sw?draw(ok):ok,rand:true}));}
 console.log(n.padEnd(22),JSON.stringify(a),"véletlen össz átl",Math.round(z.reduce((s,x)=>s+x.tot,0)/200),"5–95%",pc(z.map(x=>x.tot),.05),pc(z.map(x=>x.tot),.95),"egyenlő visszaesésen 95%",pc(z.map(x=>x.st),.95),"jobb a véletlenek",Math.round(z.filter(x=>x.tot<a.tot).length/2)+"%-ánál","\n    ",[...picks].sort((x,y)=>y[1]-x[1]).slice(0,7).map(x=>x.join(":")).join(", "));}}
{const f=new Set(["flag 1h","turtle55 1h","early_range 15m","day_range 15m","orb 15m"].map(x=>"GOLD "+x)),ok=rank.map(()=>f);seed=1;console.log("5 újraszámolva ezen a motoron",JSON.stringify(acct({mk:["GOLD"],max:1,ok,rand:true})));for(const c of f)console.log("  ",c,"rangsorban pozitív negyedévek",pos.filter(o=>o.has(c)).length+"/"+Q.length,"utolsó",JSON.stringify(rank.at(-1)!.get(c)));}
const L=rank.at(-1)!;console.log("mostani lista:",[...pos.at(-1)!].map(c=>[c,L.get(c)!] as const).sort((a,b)=>b[1].p-a[1].p).map(([c,s])=>`${c} n${s.n} pont ${s.p.toFixed(3)} t${s.w.toFixed(1)}`).join("; "));
// does the rank carry over? next quarter's mean R by rank third
{const b:number[][]=[[],[],[],[]];for(let i=0;i<E.length;i++){const s=rank[QI[i]].get(E[i].c);if(!s||s.n<100)continue;b[s.p>0&&s.w>=1?3:s.p>0?2:s.p>-.1?1:0].push(E[i].r);}console.log("következő negyedév átlaga € kötésenként: pont<-0,1 / -0,1..0 / 0.. / pozitív t≥1:",b.map(x=>Math.round(1000*x.reduce((a,v)=>a+v,0)/x.length)+" ("+x.length+")").join(" / "));}
