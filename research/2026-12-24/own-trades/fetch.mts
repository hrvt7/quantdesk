import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "../../../lib/supabase";
import { loadBars, INSTRUMENTS, FX_PAIRS } from "../../../lib/market";
import { writeFileSync } from "fs";
const sb=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:false}});
const page=async(q:(a:number,b:number)=>any)=>{const o:any[]=[];for(let a=0;;a+=1000){const{data,error}=await q(a,a+999);if(error)throw error;o.push(...data);if(data.length<1000)return o;}};
const tr=await page((a,b)=>sb.from("scalp_trades").select("*").eq("account","lab").order("opened_at").order("id").range(a,b));
const bars:any={};
for(const i of [...INSTRUMENTS,...FX_PAIRS]){bars[i.key]={};for(const [tf,n] of [["15m",900],["1h",900],["4h",400],["1d",250]] as const){try{if(FX_PAIRS.includes(i)&&tf==="15m")continue;bars[i.key][tf]=await loadBars(i.binance,tf as any,n);}catch(e){console.log(i.key,tf,String(e).slice(0,100));}}}
for(const s of ["NVDA","V","ANT","QQQ"]){const m=await page((a,b)=>sb.from("stock_bars_15m").select("*").eq("symbol",s).order("t",{ascending:false}).range(a,b).then((x:any)=>x));const d=await page((a,b)=>sb.from("stock_daily").select("*").eq("symbol",s).order("t",{ascending:false}).range(a,b));const f=(z:any[])=>z.map(r=>({time:Number(r.t),open:+r.o,high:+r.h,low:+r.l,close:+r.c,volume:+(r.v??0)})).reverse();bars[s]={"15m":f(m),"1d":f(d)};}
writeFileSync("/home/claude/own/trades.json",JSON.stringify(tr));writeFileSync("/home/claude/own/bars.json",JSON.stringify(bars));
console.log(tr.length);for(const k in bars)console.log(k,Object.entries(bars[k]).map(([t,b]:any)=>`${t}:${b.length} ${b[0]&&new Date(b[0].time*1e3).toISOString().slice(0,10)}..${b.length&&new Date(b.at(-1).time*1e3).toISOString().slice(0,16)}`).join(" | "));
