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

const D:any={};const av=(r:number[])=>r.reduce((a,x)=>a+x,0)/(r.length||1),f=(x:number)=>+x.toFixed(3);
const wkt=(x:{t:number;r:number}[])=>{const n=x.length,m=av(x.map(q=>q.r)),w=new Map<number,number>();for(const q of x){const k=Math.floor(q.t/604800);w.set(k,(w.get(k)??0)+q.r-m);}let v=0;for(const z of w.values())v+=z*z;return v?m/(Math.sqrt(v)/n):0;};

const H=uniq([...old.filter(x=>x.time<CUT),...h1]),V=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",hourCycle:"h23",hour:"2-digit"}),vh=(t:number)=>+V.format(new Date(t*1e3));
for(const [nm,a,z] of [["22→08",22,8],["01→08",1,8],["08→22 nappal",8,22]] as [string,number,number][]){const o:{t:number;g:number;n:number;s:number}[]=[];for(let i=0;i<H.length-1;i++){if(vh(H[i].time)!==a)continue;let j=i;while(j+1<H.length&&H[j+1].time<H[i].time+16*3600&&vh(H[j].time+3600)!==z)j++;if(vh(H[j].time+3600)!==z)continue;const e=H[i].open,x=H[j].close,c=tradeCost("GOLD",e,1,H[i].time,H[j].time+3600,1),sl=slipCost("GOLD",e,1,2);o.push({t:H[i].time,g:(x/e-1)*1e4,n:((x-e-c.total-sl)/e)*1e4,s:c.swap/e*1e4});}
 for(const [en,f0,f1] of [["2015–2022",0,CUT],["2022–2026",CUT,9e9]] as [string,number,number][]){const q=o.filter(x=>x.t>=f0&&x.t<f1),m=(k:"g"|"n"|"s")=>av(q.map(x=>x[k])),t=(k:"g"|"n")=>{const M=m(k),s=Math.sqrt(av(q.map(x=>(x[k]-M)**2)));return (M/(s/Math.sqrt(q.length))).toFixed(2);};console.log(nm,en,"n",q.length,"bruttó",m("g").toFixed(2),"bp t",t("g"),"| díj után",m("n").toFixed(2),"bp t",t("n"),"| kamat",m("s").toFixed(2),"bp | összesen díj után",(100*(q.reduce((a,x)=>a*(1+x.n/1e4),1)-1)).toFixed(0)+"%","nyerő",(100*q.filter(x=>x.n>0).length/q.length).toFixed(0)+"%");}
 if(a===1){const y:any={};for(const x of o)(y[new Date(x.t*1e3).getUTCFullYear()]??=[]).push(x.n);console.log("   évek",Object.entries(y).map(([k,v]:any)=>k+": "+av(v).toFixed(1)).join("  "));}}
