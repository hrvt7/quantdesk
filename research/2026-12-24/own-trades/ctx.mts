import { hm, type Bar } from "./bt.mts";
const sma=(c:number[],n:number)=>{const o=Array(c.length).fill(NaN);let s=0;for(let i=0;i<c.length;i++){s+=c[i];if(i>=n)s-=c[i-n];if(i>=n-1)o[i]=s/n;}return o as number[];};
export function ind(b:Bar[]){const n=b.length,tr=Array(n).fill(0),pd=Array(n).fill(0),md=Array(n).fill(0);for(let i=1;i<n;i++){tr[i]=Math.max(b[i].high,b[i-1].close)-Math.min(b[i].low,b[i-1].close);const u=b[i].high-b[i-1].high,d=b[i-1].low-b[i].low;pd[i]=u>d&&u>0?u:0;md[i]=d>u&&d>0?d:0;}
 const atr=Array(n).fill(NaN),adx=Array(n).fill(NaN);let T=0,P=0,M=0,A=0;for(let i=1;i<n;i++){if(i<=14){T+=tr[i];P+=pd[i];M+=md[i];}else{T+=tr[i]-T/14;P+=pd[i]-P/14;M+=md[i]-M/14;}if(i>=14){atr[i]=T/14;const s=P+M,dx=s?100*Math.abs(P-M)/s:0;if(i<28)A+=dx/14;else A+=(dx-A)/14;if(i>=27)adx[i]=A;}}
 const av=Array(n).fill(NaN);let s=0;for(let i=14;i<n;i++){s+=atr[i];if(i>=114)s-=atr[i-100];if(i>=113)av[i]=s/100;}return{b,atr:atr as number[],adx:adx as number[],av:av as number[],c:b.map(x=>x.close)};}
export type S={h1:ReturnType<typeof ind>;s200:number[];h4:Bar[];s4:number[];d:Bar[];sd:number[]};
export const mk=(h1:Bar[],h4:Bar[],d:Bar[]):S=>({h1:ind(h1),s200:sma(h1.map(x=>x.close),200),h4,s4:sma(h4.map(x=>x.close),50),d,sd:sma(d.map(x=>x.close),50)});
const last=(b:Bar[],sec:number,t:number)=>{let l=0,r=b.length;while(l<r){const m=(l+r)>>1;if(b[m].time+sec<=t)l=m+1;else r=m;}return l-1;};
export function ctx(S:S,t:number,side:number,e:number,stop:number){const {h1}=S,b=h1.b,i=last(b,3600,t),j=last(S.h4,14400,t),k=last(S.d,86400,t);if(i<114||j<0||k<0)return null;const sg=(c:number,m:number)=>Number.isNaN(m)?NaN:Math.sign(c-m)*side,A=h1.atr[i],mv=hm(t,"Europe/Vienna");
 const from=t-mv*60;let hi=-1e18,lo=1e18,n=0;for(let q=i;q>=0&&b[q].time>=from;q--){hi=Math.max(hi,b[q].high);lo=Math.min(lo,b[q].low);n++;}
 const pos=n>=3?side>0?(e-lo)/(hi-lo):(hi-e)/(hi-lo):NaN,D=S.d[k];
 return{t1:sg(b[i].close,S.s200[i]),t4:sg(S.h4[j].close,S.s4[j]),td:sg(D.close,S.sd[k]),adx:h1.adx[i],vol:A/h1.av[i],h:mv/60,stopA:Math.abs(e-stop)/A,pos,pd:side>0?e>D.high:e<D.low,mv3:i>=3?side*(b[i].close-b[i-3].close)/A:NaN};}
export const REV=new Set(["bb_fade","vwap_revert","rsi2","head_shoulders","double_top","rsi_div","macd_div","pd_sweep","asian_sweep","liq_cascade"]);
import { SPEC, slipCost } from "../../../lib/costs";
/** Cost share known at entry: spread, commission and two market fills. The booked cost depends on how the trade ended (a target does not slip), so it may not be used to sort trades. */
export const pre=(sym:string,e:number,stop:number)=>{const s=SPEC[sym];return (s.spread+2*s.commSide+slipCost(sym,e,1,2))/Math.abs(e-stop);};
export const kind=(s:string)=>s.startsWith("c_")?"candle":REV.has(s)?"reversal":"breakout/trend";
const bk=(x:number,c:number[],n:string[])=>Number.isNaN(x)?null:n[c.findIndex(q=>x<q)>=0?c.findIndex(q=>x<q):n.length-1];
export function groups(x:any):string[]{const c=x.c,o:string[]=[`tf ${x.tf}`,`side ${x.side>0?"long":"short"}`,`kind ${kind(x.s)}`,"cost "+bk(x.pre,[.05,.1,.2],["<5%","5-10%","10-20%",">20%"])];if(x.crowd!=null)o.push("crowd "+(x.crowd===0?"0":x.crowd<3?"1-2":"3+"));if(!c)return o;const p=(n:string,v:string|null)=>v&&o.push(n+" "+v);
 for(const [n,v] of [["1h trend",c.t1],["4h trend",c.t4],["day trend",c.td]] as const)if(!Number.isNaN(v)&&v)o.push(`${n} ${v>0?"with":"against"}`);if(![c.t1,c.t4,c.td].some(Number.isNaN))o.push(`trends agreeing ${[c.t1,c.t4,c.td].filter((q:number)=>q>0).length}`);
 p("adx",bk(c.adx,[20,30],["<20","20-30",">30"]));p("vol",bk(c.vol,[.8,1.2],["<0.8","0.8-1.2",">1.2"]));p("session",c.h>=8&&c.h<12?"08-12":c.h>=12&&c.h<15?"12-15":c.h>=15&&c.h<18?"15-18":c.h>=18&&c.h<22?"18-22":"other");p("stop",bk(c.stopA,[.5,1,2],["<0.5ATR","0.5-1ATR","1-2ATR",">2ATR"]));p("day range",bk(c.pos,[.333,.667,1.0001],["bottom 1/3","middle 1/3","top 1/3","beyond"]));o.push(`prev day ${c.pd?"beyond":"inside"}`);p("3h move",bk(c.mv3,[-1,0,1],["<-1ATR","-1..0","0..1",">1ATR"]));
 o.push(`${kind(x.s)} & ${c.t1>0?"with":"against"} 1h trend`);return o;}
/** group vs rest, clustered */
export function cmp(T:any[],k:(x:any)=>string,f:(x:any)=>number,half:(x:any)=>number){const G=new Map<string,any[]>();for(const x of T)for(const g of groups(x))(G.get(g)??G.set(g,[]).get(g)!).push(x);const av=(a:number[])=>a.reduce((s,x)=>s+x,0)/(a.length||1),rows:any[]=[];
 for(const [g,a] of G){if(a.length<15||a.length>T.length-15)continue;const A=new Set(a),b=T.filter(x=>!A.has(x)&&(x.c||!/trend|adx|vol|session|stop|range|prev|move|&/.test(g)));const d=(a:any[],b:any[])=>av(a.map(f))-av(b.map(f)),ma=av(a.map(f)),mb=av(b.map(f)),cl=new Map<string,number>();for(const x of a)cl.set(k(x),(cl.get(k(x))??0)+(f(x)-ma)/a.length);for(const x of b)cl.set(k(x),(cl.get(k(x))??0)-(f(x)-mb)/b.length);let v=0;for(const z of cl.values())v+=z*z;
  const h=[0,1].map(q=>d(a.filter(x=>half(x)===q),b.filter(x=>half(x)===q)));rows.push({g,n:a.length,w:Math.round(100*a.filter(x=>x.r>0).length/a.length),eur:Math.round(1000*av(a.map(x=>x.r))),gross:Math.round(1000*av(a.map(x=>x.r+x.cost))),diff:Math.round(1000*(ma-mb)),t:+((ma-mb)/Math.sqrt(v)).toFixed(1),h1:Math.round(1000*h[0]),h2:Math.round(1000*h[1])});}
 return rows.sort((a,b)=>Math.abs(b.t)-Math.abs(a.t));}
