import { readFileSync } from "fs";
import { csv, uniq, agg, inHours, type Bar } from "./bt";
import { writeFileSync } from "fs";
import { SCALPS } from "/home/claude/quantdesk/lib/scalp";
import { prepare, signal } from "/home/claude/quantdesk/lib/scalp";
import { earlyRange, fourTrends, agree } from "/home/claude/quantdesk/lib/earlyrange";
import { tradeCost, slipCost } from "/home/claude/quantdesk/lib/costs";
const U="/mnt/user-data/uploads/projects/mt5-quant-engine/research/",old=uniq(csv(U+"gold_entries/data/XAUUSD_H1.csv")),m15=uniq([...csv(U+"gold_entries/data/XAUUSD_M15.csv"),...csv(U+"ideas_dec22/XAUUSD_M15.csv")]),CUT=Date.parse("2022-09-14T17:00Z")/1000;
type E={rule:string;i:number;side:number;e:number;stop:number;own:number;end:number;t:number};
type V={n:string;tp:[number|"own",number][];be?:number;beTo?:number;be2?:number;arm?:number;trail?:number};   // tp: level in R and share; be: after which target the stop moves to beTo (R)
const T3=1/3,VS:V[]=[{n:"0 MOST: egy cél",tp:[["own",1]]},{n:"1 mostani 3 cél 0,7/2/3",tp:[[.7,.25],[2,.375],[3,.375]],be:1},{n:"2 harmadok 1/2/3, BE 1. után",tp:[[1,T3],[2,T3],[3,T3]],be:1},{n:"3 harmadok 1/2/3, stop marad",tp:[[1,T3],[2,T3],[3,T3]]},{n:"4 harmadok 1/2/3, BE 2. után",tp:[[1,T3],[2,T3],[3,T3]],be:2},{n:"5 1,5/2,5/4, stop −0,5 majd BE",tp:[[1.5,.25],[2.5,.25],[4,.5]],be:1,beTo:-.5,be2:2},{n:"6 fele 2R, fele 4R, BE",tp:[[2,.5],[4,.5]],be:1},{n:"7 egy cél, BE +1R-nél",tp:[["own",1]],arm:1},{n:"8 egy cél, BE +1,5R-nél",tp:[["own",1]],arm:1.5},{n:"9 egy cél 3R",tp:[[3,1]]},{n:"10 nincs cél, csak idő",tp:[]},{n:"11 fele célnál, fele követő 1R",tp:[["own",.5]],trail:1}];
function sim(b:Bar[],x:E,v:V,sec:number):{r:number;j:number}{const k=Math.abs(x.e-x.stop),s=x.side,own=s*(x.own-x.e)/k,tp=v.tp.map(([a,f])=>[a==="own"?own:a,f]) as [number,number][];let st=-1,rem=1,hit=0,r=0,best=0,armed=false,j=x.i+1;const end=Math.min(x.end,b.length-1),R=(p:number)=>s*(p-x.e)/k;
 const out=(lv:number,f:number,q:number,slip:boolean)=>{r+=f*lv-(tradeCost("GOLD",x.e,f,x.t,b[q].time+sec,s).total+slipCost("GOLD",x.e,f,slip?2:1))/k;rem-=f;};
 for(;j<=end;j++){const lo=s>0?R(b[j].low):R(b[j].high),hi=s>0?R(b[j].high):R(b[j].low),o=R(b[j].open),c=R(b[j].close);
  if(lo<=st){out(Math.min(st,o),rem,j,true);return{r,j};}
  let ns=st;while(hit<tp.length&&hi>=tp[hit][0]){out(tp[hit][0],Math.min(rem,tp[hit][1]),j,false);hit++;if(v.be===hit)ns=Math.max(ns,v.beTo??0);if(v.be2===hit)ns=Math.max(ns,0);if(rem<1e-9)return{r,j};}
  if(v.arm&&!armed&&hi>=v.arm){armed=true;ns=Math.max(ns,0);}
  if(v.trail&&hit>0){best=Math.max(best,c);ns=Math.max(ns,best-v.trail);}
  if(ns>st){if(c<=ns&&!(v.trail&&hit>0&&c>best-v.trail)){out(Math.min(ns,Math.max(ns,c)),rem,j,true);return{r,j};}st=ns;}
 }
 out(R(b[end].close),rem,end,true);return{r,j:end};}
/** entries of a live rule on bars b; busy = the present single-target exit, walked on w (index mapping by time) */
function live(b:Bar[],key:string,sec:number,w:Bar[],wsec:number,from=0,to=9e9):E[]{const ix=new Map(w.map((x,i)=>[x.time,i])),at=(t:number)=>{let l=0,r=w.length-1,z=w.length;while(l<=r){const m=(l+r)>>1;if(w[m].time>=t){z=m;r=m-1;}else l=m+1;}return z;};const out:E[]=[];let busy=0;
 for(let a=0;a<b.length;a+=4000){const s0=Math.max(0,a-300),part=b.slice(s0,Math.min(b.length,a+4200)),p=prepare(part as never);for(let i=Math.max(220,a-s0);i<part.length-1&&i+s0<a+4000;i++){const t=part[i].time+sec;if(!inHours(t)||t<busy||t<from||t>=to)continue;const g=signal(key as never,p,i);if(!g)continue;const e=part[i].close;if(!(Math.abs(e-g.stop)>.0003*e))continue;
  const lb=b[Math.min(b.length-1,i+s0+g.maxBars)].time+sec,x:E={rule:key,i:at(t)-1,side:g.side,e,stop:g.stop,own:g.target,end:at(lb)-1,t};if(x.end<=x.i)continue;busy=w[sim(w,x,VS[0],wsec).j].time+wsec;out.push(x);}}return out;}
const f15=live.bind(null) as typeof live,h1=agg(m15,3600);
const early=():E[]=>{const H=uniq([...old.filter(x=>x.time<CUT),...h1]),H4=agg(H,14400),D=agg(H,86400),out:E[]=[],cut=(q:Bar[],t:number,n:number)=>{let l=0,r=q.length;while(l<r){const m=(l+r)>>1;if(q[m].time<t)l=m+1;else r=m;}return q.slice(Math.max(0,l-n),l);};
 for(let i=200;i<m15.length-2;i++){const g=earlyRange(m15.slice(i-120,i+1));if(!g)continue;const t=m15[i].time+900,tr=fourTrends(cut(H,t,600),cut(H4,t,500),cut(D,t,300),t);if(agree(tr,g.side)<3)continue;out.push({rule:"early_range",i,side:g.side,e:g.entry,stop:g.stop,own:g.target,end:i+g.maxBars,t});}return out;};
const bf=new Intl.DateTimeFormat("en-US",{timeZone:"Europe/Berlin",hourCycle:"h23",hour:"2-digit"}),bc=new Map<number,number>();const bh=(t:number)=>{if(!bc.has(t))bc.set(t,+bf.format(new Date(t*1e3)));return bc.get(t)!;};
function dayH1(b:Bar[]):E[]{const Q=[b[0].close];for(let i=1;i<b.length;i++)Q.push(Q[i-1]+(b[i].close-Q[i-1])*2/51);const out:E[]=[];for(let i=60;i<b.length-1;i++){if(b[i].time>=CUT)break;if(bh(b[i].time)!==8||b[i].time-b[i-1].time!==3600)continue;let hi=-1e9,lo=1e9,n=0;for(let j=i-1;j>=i-10&&b[i].time-b[j].time<=8*3600;j--){hi=Math.max(hi,b[j].high);lo=Math.min(lo,b[j].low);n++;}if(n<7)continue;for(let j=i;j<b.length&&b[j].time-b[i].time<8*3600;j++){const c=b[j].close,s=c>hi?1:c<lo?-1:0;if(!s)continue;if(s*(Q[j]-Q[j-5])<=0)break;const stp=s>0?lo:hi,k=Math.abs(c-stp);let end=j;while(end+1<b.length&&b[end+1].time<b[i].time+13*3600)end++;if(end===j)break;out.push({rule:"day_range",i:j,side:s,e:c,stop:stp,own:c+2*s*k,end,t:b[j].time+3600});break;}}return out;}

const av=(r:number[])=>r.reduce((a,x)=>a+x,0)/(r.length||1),f=(x:number)=>+x.toFixed(3);
const wkt=(x:{t:number;r:number}[])=>{const n=x.length,m=av(x.map(q=>q.r)),w=new Map<number,number>();for(const q of x){const k=Math.floor(q.t/604800);w.set(k,(w.get(k)??0)+q.r-m);}let v=0;for(const z of w.values())v+=z*z;return v?m/(Math.sqrt(v)/n):0;};

const h4=agg(m15,14400),oH=old.filter(x=>x.time<CUT),o4=agg(oH,14400),SECS={"15m":900,"1h":3600,"4h":14400} as Record<string,number>;
const atrS=(b:Bar[],n=14)=>{const o=Array(b.length).fill(NaN);let s=0;const tr=(i:number)=>i?Math.max(b[i].high,b[i-1].close)-Math.min(b[i].low,b[i-1].close):b[0].high-b[0].low;for(let i=0;i<b.length;i++){s+=tr(i);if(i>=n)s-=tr(i-n);if(i>=n-1)o[i]=s/n;}return o as number[];};
const emaS=(c:number[],n:number)=>{const o=[c[0]];for(let i=1;i<c.length;i++)o.push(o[i-1]+(c[i]-o[i-1])*2/(n+1));return o;};
const rsiS=(c:number[],n:number)=>{const o=Array(c.length).fill(50);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],u=Math.max(d,0),w=Math.max(-d,0);if(i<=n){g+=u/n;l+=w/n;}else{g=(g*(n-1)+u)/n;l=(l*(n-1)+w)/n;}if(i>=n)o[i]=l>0?100-100/(1+g/l):100;}return o as number[];};
const bbS=(c:number[],n=20)=>c.map((_,i)=>{if(i<n)return[NaN,NaN];const w=c.slice(i-n+1,i+1),m=av(w),s=Math.sqrt(av(w.map(x=>(x-m)**2)));return[m,s];});
const idx=(w:Bar[],t:number)=>{let l=0,r=w.length;while(l<r){const m=(l+r)>>1;if(w[m].time<t)l=m+1;else r=m;}return l;};
const summ=(x:{t:number;r:number}[])=>{if(!x.length)return{n:0,a:0,t:0,h1:0,h2:0,w:0};x=[...x].sort((a,b)=>a.t-b.t);const mid=(x[0].t+x.at(-1)!.t)/2;return{n:x.length,a:f(av(x.map(q=>q.r))),t:+wkt(x).toFixed(1),h1:f(av(x.filter(q=>q.t<mid).map(q=>q.r))),h2:f(av(x.filter(q=>q.t>=mid).map(q=>q.r))),w:Math.round(100*x.filter(q=>q.r>0).length/x.length)};};
const cost=(e:number,q:number,t0:number,t1:number,s:number)=>tradeCost("GOLD",e,q,t0,t1,s).total,sl1=(e:number,q:number)=>slipCost("GOLD",e,q,1);

type Sg={i:number;s:number};
const sigs=(b:Bar[],sec:number,k:string):Sg[]=>{const c=b.map(x=>x.close),bb=bbS(c),r14=rsiS(c,14),r2=rsiS(c,2),e=emaS(c,200),o:Sg[]=[];for(let i=220;i<b.length-1;i++){if(!inHours(b[i].time+sec))continue;let s=0;if(k==="bb"){s=c[i]>bb[i][0]+2*bb[i][1]?-1:c[i]<bb[i][0]-2*bb[i][1]?1:0;}else if(k==="rsi14")s=r14[i]<30?1:r14[i]>70?-1:0;else s=c[i]>e[i]&&r2[i]<10?1:c[i]<e[i]&&r2[i]>90?-1:0;if(s)o.push({i,s});}return o;};
type Cfg={g:number;m:number;K:number;p:number;one?:boolean};
function basket(b:Bar[],A:number[],S:Sg[],W:Bar[],at:number[],sec:number,ws:number,c:Cfg){const out:{t:number;r:number;k:number}[]=[];let busy=0;
 const q=Array.from({length:c.K},(_,k)=>c.one?(k?0:1):c.m**k),full=q.reduce((a,x,k)=>a+x*(c.K-k),0);   // in steps of g*ATR
 for(const {i,s} of S){const t=b[i].time+sec;if(t<busy||!(A[i]>0))continue;const e=b[i].close,G=c.g*A[i],stop=e-s*c.K*G,risk=full*G;let k=1,qs=1,cs=e,j=at[i];const end=Math.min(W.length-1,idx(W,t+96*sec));let pnl=0,done=false;const fee:[number,number][]=[[e,1]];let sl=sl1(e,1);
  for(;j<=end;j++){const x=W[j];const lo=s>0?x.low:-x.high,hi=s>0?x.high:-x.low,op=s*x.open,avgp=s*cs/qs;const tp=avgp+c.p*A[i];let added=false;
   while(k<c.K&&!c.one&&lo<=s*(e-s*k*G)){const lv=e-s*k*G,f0=s>0?Math.min(lv,x.open):Math.max(lv,x.open);qs+=q[k];cs+=q[k]*f0;fee.push([f0,q[k]]);k++;added=true;}
   if(lo<=s*stop){const ex=s>0?Math.min(stop,x.open):Math.max(stop,x.open);pnl=s*(ex*qs-cs);sl+=sl1(ex,qs);done=true;break;}
   if(!added&&hi>=tp){const ex=Math.max(tp,op);pnl=ex*qs-s*cs;done=true;break;}}
  if(!done){j=end;const ex=W[end].close;pnl=s*(ex*qs-cs);sl+=sl1(ex,qs);}
  const t1=W[j].time+ws;let c0=sl;for(const [p,z] of fee)c0+=cost(p,z,t,t1,s);out.push({t,r:(pnl-c0)/risk,k});busy=t1;}
 return out;}
const res:any[]=[];
for(const [tf,N,O] of [["15m",m15,null],["1h",h1,oH],["4h",h4,o4]] as [string,Bar[],Bar[]|null][]){const sec=SECS[tf];for(const k of ["bb","rsi14","rsi2"]){const mk=(b:Bar[],W:Bar[])=>({b,W,A:atrS(b),S:sigs(b,sec,k),at:b.map(x=>idx(W,x.time+sec))}),P=mk(N,m15),Q=O?mk(O,oH):null;const run=(z:any,ws:number,c:Cfg)=>basket(z.b,z.A,z.S,z.W,z.at,sec,ws,c);
 for(const K of [3,5])for(const g of [.5,1,2])for(const p of [.25,.5,1]){const b1=summ(run(P,900,{g,m:1,K,p,one:true})),b2=Q?summ(run(Q,3600,{g,m:1,K,p,one:true})):null;for(const m of [1,1.5,2]){const x=summ(run(P,900,{g,m,K,p})),y=Q?summ(run(Q,3600,{g,m,K,p})):null;res.push({tf,k,K,g,p,m,...x,oa:y?.a??null,on:y?.n??null,ot:y?.t??null,base:b1.a,bt:b1.t,obase:b2?.a??null});}}}}
writeFileSync("avg.json",JSON.stringify(res));
const ok=res.filter(x=>x.n>=100&&x.a>.05&&x.h1>0&&x.h2>0&&x.t>=3.5&&(x.oa===null||x.oa>.05));console.log("A) változat",res.length,"| pluszos",res.filter(x=>x.a>0).length,"| > +0,05R",res.filter(x=>x.a>.05).length,"| átment",ok.length,JSON.stringify(ok));
for(const tf of ["15m","1h","4h"]){const z=res.filter(x=>x.tf===tf);console.log(tf,"átlag",f(av(z.map(x=>x.a))),"nyerő%",Math.round(av(z.map(x=>x.w))),"egy belépéssel",f(av(z.map(x=>x.base))),"| régi",tf==="15m"?"-":f(av(z.map(x=>x.oa))),"pluszos",z.filter(x=>x.a>0).length+"/"+z.length,"mindkettőben +",z.filter(x=>x.a>0&&x.oa>0).length);for(const m of [1,1.5,2]){const u=z.filter(x=>x.m===m);console.log("   szorzó",m,"átlag",f(av(u.map(x=>x.a))),"nyerő",Math.round(av(u.map(x=>x.w)))+"%","régi",f(av(u.map(x=>x.oa??0))));}for(const k of ["bb","rsi14","rsi2"]){const u=z.filter(x=>x.k===k);console.log("   jel",k,f(av(u.map(x=>x.a))),"egy belépés",f(av(u.map(x=>x.base))),"régi",f(av(u.map(x=>x.oa??0))),"n",Math.round(av(u.map(x=>x.n))));}}
console.log("legjobb",JSON.stringify([...res].filter(x=>x.n>=100).sort((a,b)=>b.a-a.a).slice(0,8)));
// B) no stop
{const b=uniq([...oH,...h1]),A=atrS(b),S=sigs(b,3600,"bb");for(const m of [1,2])for(const L of [.05,.1,.2,.5]){let eq=1e5,win=0,n=0,dd=0,pk=1e5,dead=0,mx=0,busy=0,blow:string[]=[];const mon=new Map<string,number>();
 for(const {i,s} of S){if(b[i].time<busy)continue;if(eq<2000)break;const e=b[i].close,G=A[i];let q=L*eq/e,qs=q,cs=q*e,k=1,j=i+1,last=e,cst=cost(e,q,b[i].time+3600,b[i].time+7200,s)+sl1(e,q),z=0,over=false;
  for(;j<b.length;j++){const x=b[j],wp=s>0?x.low:x.high;let added=false;while(s*(last-s*G-wp)>=0){const nq=q*m**k,lv=last-s*G,fl=eq+s*(lv*qs-cs);if((qs+nq)*lv/20>fl)break;last=lv;qs+=nq;cs+=nq*lv;cst+=cost(lv,nq,x.time,x.time+3600,s);k++;added=true;}
   const fl=eq+s*(wp*qs-cs)-cst;dd=Math.max(dd,1-fl/pk);if(fl<.5*qs*wp/20){z=s*(wp*qs-cs)-cst;over=true;break;}const tp=cs/qs+s*.5*G;if(!added&&(s>0?x.high>=tp:x.low<=tp)){z=s*(tp*qs-cs)-cst;break;}}
  if(j>=b.length)break;mx=Math.max(mx,k);n++;if(z>0)win++;const was=eq;eq+=z;pk=Math.max(pk,eq);const mo=new Date(b[j].time*1e3).toISOString().slice(0,7);mon.set(mo,(mon.get(mo)??0)+z/was);if(over){dead++;blow.push(new Date(b[j].time*1e3).toISOString().slice(0,10)+" "+Math.round(was)+"→"+Math.round(eq));if(blow.length===1){eq=eq;}if(eq<2000)break;}busy=b[j].time+1;}
 const v=[...mon.values()].sort((a,c)=>a-c);console.log("B) szorzó",m,"első rész",L*100+"%","kosár",n,"nyerő",(100*win/n).toFixed(1)+"%","havi medián",(100*(v[v.length>>1]??0)).toFixed(2)+"%","legtöbb rész",mx,"| kényszerzárás",dead,blow.slice(0,3).join(" ; "),"| legnagyobb visszaesés",(100*dd).toFixed(0)+"%","| vége",Math.round(eq));}}
// C) adding to winners
for(const [tf,N,O] of [["15m",m15,null],["1h",h1,oH],["4h",h4,o4]] as [string,Bar[],Bar[]|null][])for(const [nm,b,W,ws] of [["új",N,m15,900],["régi",O,oH,3600]] as [string,Bar[]|null,Bar[],number][]){if(!b)continue;const sec=SECS[tf],A=atrS(b);for(const [mx,g] of [[1,0],[4,.5],[4,1],[3,1],[2,1]]){const out:{t:number;r:number}[]=[];let busy=0;for(let i=220;i<b.length-1;i++){const t=b[i].time+sec;if(t<busy||!inHours(t))continue;let hi=-1e9,lo=1e9;for(let j=i-55;j<i;j++){hi=Math.max(hi,b[j].high);lo=Math.min(lo,b[j].low);}const e=b[i].close,s=e>hi?1:e<lo?-1:0;if(!s)continue;const a=A[i],R=2*a;let st=e-s*R,qs=1,cs=e,last=e,c0=sl1(e,1),fee:[number,number][]=[[e,1]],pnl=NaN,j=i+1,t1=0;
  for(;j<Math.min(b.length,i+400);j++){for(let w=idx(W,b[j].time);w<W.length&&W[w].time<b[j].time+sec;w++){const x=W[w];if(s>0?x.low<=st:x.high>=st){const ex=s>0?Math.min(st,x.open):Math.max(st,x.open);pnl=s*(ex*qs-cs);c0+=sl1(ex,qs);t1=x.time+ws;break;}while(qs<mx&&(s>0?x.high>=last+g*a:x.low<=last-g*a)){const lv=s>0?Math.max(last+g*a,x.open):Math.min(last-g*a,x.open);last=last+s*g*a;qs++;cs+=lv;fee.push([lv,1]);c0+=sl1(lv,1);st=last-s*R;}}
   if(t1)break;let ex=s>0?1e9:-1e9;for(let u=j-20;u<j;u++)ex=s>0?Math.min(ex,b[u].low):Math.max(ex,b[u].high);if(s>0?b[j].close<ex:b[j].close>ex){pnl=s*(b[j].close*qs-cs);c0+=sl1(b[j].close,qs);t1=b[j].time+sec;break;}}
  if(!t1)continue;for(const [p,z] of fee)c0+=cost(p,z,t,t1,s);out.push({t,r:(pnl-c0)/R});busy=t1;}
 const z=summ(out);console.log("C)",tf,nm,mx===1?"egy rész        ":`max ${mx} rész, +${g} ATR`,JSON.stringify(z));}}
