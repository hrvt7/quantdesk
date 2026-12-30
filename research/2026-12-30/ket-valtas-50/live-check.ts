import { readFileSync } from "node:fs";
import { twoShift, mixBars } from "/home/claude/quantdesk/lib/ketvaltas";
const b = readFileSync("/tmp/gold15utc.csv","utf8").trim().split("\n").map(l=>l.split(",").map(Number)).filter(x=>x[0]>0&&x[4]>0).map(x=>({time:x[0],open:x[1],high:x[2],low:x[3],close:x[4],volume:1,sec:900}));
const ev = twoShift(b, b.at(-1)!.time+900);
const vh=(t:number)=>+new Date(t*1000).toLocaleString("en-GB",{timeZone:"Europe/Vienna",hour:"2-digit",hourCycle:"h23"});
const R=ev.map(x=>{const k=Math.abs(x.entry-x.stop);let r=NaN,j=x.i+1;for(;j<b.length&&j<=x.i+640;j++){const c=b[j];if(x.side>0?c.low<=x.stop:c.high>=x.stop){r=x.side*((x.side>0?Math.min(x.stop,c.open):Math.max(x.stop,c.open))-x.entry)/k;break}if(x.side>0?c.high>=x.target:c.low<=x.target){r=2;break}}if(isNaN(r))r=x.side*(b[Math.min(j,b.length)-1].close-x.entry)/k;return{...x,r:r-0.0002*x.entry/k,y:new Date(x.time*1000).getUTCFullYear(),h:vh(x.end)}});
const st=(a:typeof R)=>{const m=a.reduce((q,x)=>q+x.r,0)/a.length,s=Math.sqrt(a.reduce((q,x)=>q+(x.r-m)**2,0)/a.length);return `${a.length} ${m.toFixed(3)} t ${(m/s*Math.sqrt(a.length)).toFixed(2)}`};
for(const k of["full","half"])for(const[n,f]of[["minden ora",()=>true],["8-22",(x:any)=>x.h>=8&&x.h<22]] as const){const a=R.filter(x=>x.kind===k&&f(x));console.log(k,n,st(a),"| 09-17",st(a.filter(x=>x.y<2018)),"| 18-",st(a.filter(x=>x.y>=2018)),"| vetel",st(a.filter(x=>x.side>0)),"| eladas",st(a.filter(x=>x.side<0)))}
// live window (1000 x 15m + 1000 x 1h) against the full history
const gh=(a:typeof b)=>{const o:any[]=[];for(const x of a){const t=Math.floor(x.time/3600)*3600,l=o.at(-1);if(l?.time===t){l.high=Math.max(l.high,x.high);l.low=Math.min(l.low,x.low);l.close=x.close}else o.push({...x,time:t})}return o};
let same=0,miss=0,extra=0;const from=b.length-40000;const last=ev.filter(x=>x.i>=from);const S=new Set(ev.map(x=>x.kind+x.time+x.side));
const chk=(i:number)=>{const m=b.slice(i-849,i+1),h=gh(b.slice(i-6000,i+1)).slice(-1020);const e=twoShift(mixBars(h,m),b[i].time+900);return e.filter(x=>x.end===b[i].time+900)};
for(const x of last){const e=chk(x.i).find(q=>q.kind===x.kind&&q.side===x.side&&Math.abs(q.stop-x.stop)<.02);e?same++:(miss++,console.log("miss",x.kind,new Date(x.time*1000).toISOString(),new Date(x.shift*1000).toISOString()))}
for(let i=from;i<b.length;i+=7)for(const q of chk(i))if(!S.has(q.kind+q.time+q.side))extra++;
console.log("ablak: egyezik",same,"hianyzik",miss,"folos (minden 7. gyertyan)",extra);
console.log(ev.slice(-4).map(x=>[x.kind,x.side,new Date(x.end*1000).toISOString(),x.entry,x.stop,x.target]));
