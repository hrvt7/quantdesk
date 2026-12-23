import { readFileSync, readdirSync, writeFileSync } from "fs";
import { csv, uniq, agg, stat, inHours, type Bar } from "./bt";
import { tradeCost, slipCost } from "/home/claude/quantdesk/lib/costs";
const U="/mnt/user-data/uploads/projects/mt5-quant-engine/research/",K="/tmp/claude-0/s/837942895978/scratchpad/kl/",N="/home/claude/ideas/kl_old/";
const J=JSON.parse(readFileSync(U+"ideas_dec22/bars2.json","utf8"));
const yb=(k:string):Bar[]=>((J[k]??[]) as number[][]).map(([t,o,h,l,c,v])=>({time:t,open:o,high:h,low:l,close:c,volume:v||1})).filter(b=>b.high>b.low||b.volume>1);
function kl(sym:string){const m=new Map<number,Bar>();for(const D of [N,K])for(const f of readdirSync(D).filter(x=>x.startsWith(`${sym}-15m-`)&&x.endsWith(".csv")).sort())for(const line of readFileSync(D+f,"utf8").split("\n")){const r=line.split(",");if(r.length<10||isNaN(+r[0]))continue;let t=+r[0];t=t>1e14?Math.floor(t/1e6):Math.floor(t/1000);m.set(t,{time:t,open:+r[1],high:+r[2],low:+r[3],close:+r[4],volume:+r[5]});}return [...m.values()].sort((a,b)=>a.time-b.time);}

const g=uniq([...csv(U+"gold_entries/data/XAUUSD_M15.csv"),...csv(U+"ideas_dec22/XAUUSD_M15.csv")]);
const eu=kl("EURUSDT").filter(b=>{const x=new Date(b.time*1e3),w=x.getUTCDay(),hh=x.getUTCHours();return !(w===6||w===5&&hh>=22||w===0&&hh<22);});
for(const [k,b] of [["GOLD",g],["BTC",kl("BTCUSDT")],["ETH",kl("ETHUSDT")],["EURUSD",eu]] as any)writeFileSync(`pa_${k}.bin`,Buffer.from(new Float64Array(b.flatMap((x:any)=>[x.time,x.high,x.low,x.close])).buffer));
