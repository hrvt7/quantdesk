import { readFileSync } from "fs";
import { csv, uniq, type Bar } from "/home/claude/ideas/bt";
const U="/mnt/user-data/uploads/projects/mt5-quant-engine/research/",CUT=Date.parse("2022-09-14T17:00Z")/1000,old=uniq(csv(U+"gold_entries/data/XAUUSD_H1.csv")).filter(x=>x.time<CUT),m15=uniq([...csv(U+"gold_entries/data/XAUUSD_M15.csv"),...csv(U+"ideas_dec22/XAUUSD_M15.csv")]).filter(x=>x.time>=CUT);
const F=new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Vienna",hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit"}),vh=(t:number)=>{const s=F.format(new Date(t*1e3));return [s.slice(0,10),+s.slice(-2)] as [string,number];};
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
for(const [nm,b,min] of [["15p 2022–2026",m15,70],["1ó 2015–2022",old,18]] as [string,Bar[],number][]){
 const days=new Map<string,{h:number;b:Bar}[]>();for(const x of b){const [d,h]=vh(x.time);(days.get(d)??days.set(d,[]).get(d)!).push({h,b:x});}
 const D=[...days.values()].filter(q=>q.length>=min),H=Array(24).fill(0),L=Array(24).fill(0),R=Array(24).fill(0),R2=Array(24).fill(0),one=Array(24).fill(0),both=Array(24).fill(0);
 for(const q of D){let hi=-1e9,lo=1e9,a=0,z=0;for(const {h,b:x} of q){if(x.high>hi){hi=x.high;a=h;}if(x.low<lo){lo=x.low;z=h;}}H[a]++;L[z]++;for(let h=0;h<24;h++){if(a<=h||z<=h)one[h]++;if(a<=h&&z<=h)both[h]++;}}
 const K=200;for(let k=0;k<K;k++){const c=Array(24).fill(0);for(const q of D){let p=0,hi=-1e9,lo=1e9,a=0,z=0;for(const {h,b:x} of q){const s=rnd()<.5?1:-1,up=s>0?x.high-x.open:x.open-x.low,dn=s>0?x.open-x.low:x.high-x.open;if(p+up>hi){hi=p+up;a=h;}if(p-dn<lo){lo=p-dn;z=h;}p+=s*(x.close-x.open);}c[a]++;c[z]++;}for(let h=0;h<24;h++){R[h]+=c[h];R2[h]+=c[h]**2;}}
 const n=D.length;console.log("\nA)",nm,"napok",n,"| óra: csúcs% mély% | együtt% véletlen% z | eddig egyik% mindkettő%");
 for(let h=0;h<24;h++){const m=R[h]/K,s=Math.sqrt(R2[h]/K-m*m)||1;console.log(String(h).padStart(2),(H[h]/n*100).toFixed(1),(L[h]/n*100).toFixed(1),"|",((H[h]+L[h])/n/2*100).toFixed(1),(m/n/2*100).toFixed(1),((H[h]+L[h]-m)/s).toFixed(1),"|",(one[h]/n*100).toFixed(0),(both[h]/n*100).toFixed(0));}
}
for(const [nm,b,per] of [["15p 2022–2026",m15,32],["1ó 2015–2022",old,8]] as [string,Bar[],number][])for(const step of [100,50,10])for(const d of [.0025,.005]){
 const off=step===10?[0,3,4,6,7]:step===50?[0,12,13,37,38,17,33]:[0,15,20,30,35,65,70,80,85],res=new Map<number,{b:number;n:number}>();
 for(const o of off){let bk=0,n=0;for(let i=per;i<b.length-1;i++){const x=b[i];for(let k=Math.ceil((x.low-o)/step);k*step+o<=x.high;k++){const lv=k*step+o;let ok=true;for(let j=i-per;j<i;j++)if(b[j].low<=lv&&b[j].high>=lv){ok=false;break;}if(!ok)continue;const pc=b[i-1].close,s=pc<lv?1:-1;
   let r=0;for(let j=i;j<Math.min(b.length,i+per*15);j++){const th=s>0?b[j].high>=lv*(1+d):b[j].low<=lv*(1-d),rv=j>i&&(s>0?b[j].low<=lv*(1-d):b[j].high>=lv*(1+d));if(th&&rv){r=0;break;}if(th){r=-1;break;}if(rv){r=1;break;}}
   if(r){n++;if(r>0)bk++;}}}
  res.set(o,{b:bk,n});}
 const a=res.get(0)!,c=[...res].filter(([o])=>o).reduce((q,[,v])=>({b:q.b+v.b,n:q.n+v.n}),{b:0,n:0}),p=a.b/a.n,q=c.b/c.n,z=(p-q)/Math.sqrt(q*(1-q)*(1/a.n+1/c.n));
 console.log("B)",nm,"$"+step,"d",(d*100)+"%","kerek: n",a.n,"visszafordul",(p*100).toFixed(1)+"% | nem kerek: n",c.n,(q*100).toFixed(1)+"% | z",z.toFixed(2));}
