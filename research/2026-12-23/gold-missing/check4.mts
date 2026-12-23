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
/** one trade: exits on W; tp list [R,share]; after the first target the stop moves to entry when be */
function one(b:Bar[],sec:number,W:Bar[],ws:number,at:number[],S:Sg[],A:number[],ex:{st:number;tp:[number,number][];be?:boolean;ee?:(j:number,s:number)=>boolean;max:number}){const r:{t:number;r:number}[]=[];let busy=0;for(const {i,s} of S){const t=b[i].time+sec;if(t<busy||!(A[i]>0)||i>=b.length-1)continue;const e=b[i].close,R=ex.st*A[i];let st=-1,rem=1,h=0,p=0,c=sl1(e,1),t1=0;const end=Math.min(b.length-1,i+ex.max);
 for(let j=i+1;j<=end&&!t1;j++){for(let w=j===i+1?at[i]:idx(W,b[j].time);w<W.length&&W[w].time<b[j].time+sec;w++){const x=W[w],lo=(s>0?x.low-e:e-x.high)/R,hi=(s>0?x.high-e:e-x.low)/R,op=s*(x.open-e)/R;if(lo<=st){p+=rem*Math.min(st,op);c+=sl1(e,rem);t1=x.time+ws;break;}let mv=false;while(h<ex.tp.length&&hi>=ex.tp[h][0]){const q=Math.min(rem,ex.tp[h][1]);p+=q*ex.tp[h][0];rem-=q;h++;mv=true;}if(rem<1e-9){t1=x.time+ws;break;}if(mv&&ex.be)st=0;}
  if(!t1&&(j===end||ex.ee?.(j,s))){p+=rem*s*(b[j].close-e)/R;c+=sl1(e,rem);t1=b[j].time+sec;}}
 r.push({t,r:p-(c+cost(e,1,t,t1,s))/R});busy=t1;}return r;}

const yr=(x:{t:number;r:number}[])=>{const g=new Map<number,number[]>();for(const q of x){const y=new Date(q.t*1e3).getUTCFullYear();(g.get(y)??g.set(y,[]).get(y)!).push(q.r);}return [...g].sort((a,b)=>a[0]-b[0]).map(([y,r])=>`${y}: ${av(r).toFixed(2)} (${r.length})`).join("  ");};
const pdS=(b:Bar[],off:number):Sg[]=>{const pd:Sg[]=[];let cd=-1,pH=NaN,pL=NaN,H=-1e9,L=1e9,done=false;b.forEach((x,i)=>{let d=Math.floor((x.time+off*3600)/86400);if(off===2.0001&&new Date(d*864e5).getUTCDay()===0)d++;if(d!==cd){if(H>0){pH=H;pL=L;}H=-1e9;L=1e9;cd=d;done=false;}if(!done&&pH){const s=x.close>pH?1:x.close<pL?-1:0;if(s){pd.push({i,s});done=true;}}H=Math.max(H,x.high);L=Math.min(L,x.low);});return pd;};
const go=(b:Bar[],W:Bar[],ws:number,off:number,ex:any,f2=(q:Sg)=>true)=>one(b,14400,W,ws,b.map(x=>idx(W,x.time+14400)),pdS(b,off).filter(q=>q.i>220&&inHours(b[q.i].time+14400)&&f2(q)),atrS(b),ex);

const wd=(x:{t:number;r:number}[])=>[1,2,3,4,5].map(d=>{const q=x.filter(y=>new Date((y.t+0)*1e3).getUTCDay()===d);return `${["","H","K","Sze","Cs","P"][d]} ${av(q.map(y=>y.r)).toFixed(2)} (${q.length})`;}).join("  ");
for(const off of [2.0001])for(const st of [1.5,2,2.5])for(const tg of [2,3]){const ex={st,tp:[[tg,1]] as [number,number][],max:96},a=go(h4,m15,900,off,ex),o=go(o4,oH,3600,off,ex),A=summ(a),O=summ(o);console.log("JAVÍTOTT naptár",st,tg+"R",A.n,A.a,"t",A.t,A.h1,A.h2,"| régi",O.n,O.a,"t",O.t);if(st===2&&tg===2)console.log("    ",wd(a),"| régi",wd(o));}

const ex={st:2,tp:[[2,1]] as [number,number][],max:96};console.log(yr(go(o4,oH,3600,2.0001,ex)),"||",yr(go(h4,m15,900,2.0001,ex)));writeFileSync("pd4.json",JSON.stringify(go(h4,m15,900,2.0001,ex)));
