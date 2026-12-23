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
type D={t:number;dir:number;sent:boolean;pl:number;ph:number;atr:number;lo5:number;hi5:number};
function days(H:Bar[]):D[]{const d=agg(H,86400).filter(x=>{const w=new Date(x.time*1e3).getUTCDay();return w>0&&w<6;}),a=atrS(d,14),out:D[]=[];let sh=NaN,sl=NaN,dir=0;
 for(let i=6;i<d.length;i++){ // state known after day i closed
  const k=i-2;if(k>=2){if(d[k].high>d[k-1].high&&d[k].high>d[k-2].high&&d[k].high>d[k+1].high&&d[k].high>d[k+2].high)sh=d[k].high;if(d[k].low<d[k-1].low&&d[k].low<d[k-2].low&&d[k].low<d[k+1].low&&d[k].low<d[k+2].low)sl=d[k].low;}
  if(d[i].close>sh){dir=1;sh=NaN;}else if(d[i].close<sl){dir=-1;sl=NaN;}
  const b=d[i],body=(b.close-b.open)*dir,w=d.slice(i-4,i+1);out.push({t:b.time+86400,dir,sent:body>0&&Math.abs(b.close-b.open)>=.5*(b.high-b.low),pl:b.low,ph:b.high,atr:a[i],lo5:Math.min(...w.map(x=>x.low)),hi5:Math.max(...w.map(x=>x.high))});}
 return out;}
function gen(A:Bar[],sec:number,DD:D[],zone:"A"|"B",S:boolean,rr:number,W:Bar[],wsec:number,maxB:number,from:number,to:number){const at=atrS(A,14),out:{t:number;r:number}[]=[];let hs:number[]=[],busy=0,di=0;
 const ls:number[]=[];
 for(let i=20;i<A.length-1;i++){const k=i-2;if(A[k].high>A[k-1].high&&A[k].high>A[k-2].high&&A[k].high>A[k+1].high&&A[k].high>A[k+2].high)hs.push(A[k].high);if(A[k].low<A[k-1].low&&A[k].low<A[k-2].low&&A[k].low<A[k+1].low&&A[k].low<A[k+2].low)ls.push(A[k].low);
  const t=A[i].time+sec;if(t<from||t>=to||t<busy||!inHours(t))continue;while(di+1<DD.length&&DD[di+1].t<=A[i].time)di++;const d=DD[di];if(!d||d.t>A[i].time||A[i].time-d.t>4*86400||!d.dir||!(d.atr>0)||(S&&!d.sent))continue;const s=d.dir,b=A[i];
  const piv=s>0?hs:ls;if(piv.length<2)continue;const p1=piv[piv.length-1],p0=piv[piv.length-2];if(s>0?!(p1<p0&&b.close>p1&&A[i-1].close<=p1):!(p1>p0&&b.close<p1&&A[i-1].close>=p1))continue;
  if(!((b.close-b.open)*s>0&&Math.abs(b.close-b.open)>=.6*(b.high-b.low)&&b.high-b.low>=at[i]))continue;
  const w=A.slice(i-11,i+1),ext=s>0?Math.min(...w.map(x=>x.low)):Math.max(...w.map(x=>x.high));let zl:number,zh:number;if(zone==="A"){if(s>0){zl=d.pl-.1*d.atr;zh=d.pl+.4*d.atr;}else{zl=d.ph-.4*d.atr;zh=d.ph+.1*d.atr;}}else{const m=(d.lo5+d.hi5)/2;if(s>0){zl=d.lo5-9e9;zh=m;}else{zl=m;zh=9e9;}}
  if(!w.some(x=>x.low<=zh&&x.high>=zl))continue;
  const e=b.close,stop=ext-s*.1*at[i],risk=Math.abs(e-stop);if(!(s*(e-stop)>0)||risk<.0003*e)continue;const wi=idx(W,t)-1,we=Math.min(W.length-1,idx(W,t+maxB*sec)-1);if(wi<0||we<=wi)continue;
  const x:E={rule:"dc",i:wi,side:s,e,stop,own:e+s*rr*risk,end:we,t},q=sim(W,x,VS[0],wsec);busy=W[q.j].time+wsec;out.push({t,r:q.r});}
 return out;}
const Hn=uniq([...oH.slice(-24*60),...h1]),Dn=days(Hn),Do=days(oH),res:any[]=[];const MB={"15m":96,"1h":48,"4h":30} as Record<string,number>;
const st=(x:{t:number;r:number}[])=>{const n=x.length,m=av(x.map(q=>q.r)),mid=n?(x[0].t+x[n-1].t)/2:0,a=x.filter(q=>q.t<mid),b=x.filter(q=>q.t>=mid);return{n,m:f(m),t:+wkt(x).toFixed(1),w:Math.round(100*x.filter(q=>q.r>0).length/(n||1)),h:[f(av(a.map(q=>q.r))),f(av(b.map(q=>q.r)))]};};
for(const [tf,A,Ao] of [["15m",m15,null],["1h",h1,oH],["4h",h4,o4]] as [string,Bar[],Bar[]|null][])for(const z of ["A","B"] as const)for(const S of [true,false])for(const rr of [2,3]){
 const n=gen(A,SECS[tf],Dn,z,S,rr,m15,900,MB[tf],CUT,9e12),o=Ao?gen(Ao,SECS[tf],Do,z,S,rr,oH,3600,MB[tf],0,CUT):[];const a=st(n),b=st(o);res.push({tf,z,S,rr,a,b});
 console.log(`${tf.padEnd(3)} zóna ${z} ${S?"hangulattal":"hangulat nélk"} ${rr}R | új n=${a.n} ${a.m}R t=${a.t} nyerő ${a.w}% felek ${a.h} | régi n=${b.n} ${b.m}R t=${b.t} felek ${b.h}`);}
writeFileSync("dc.json",JSON.stringify(res));
