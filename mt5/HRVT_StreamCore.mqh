//+------------------------------------------------------------------+
//| HRVT_StreamCore.mqh: reading the public account's trade list.    |
//| Plain arithmetic and text, checked outside MT5 too (test/stream.cpp).
//+------------------------------------------------------------------+
struct Mirror
  {
   string id;        // the trade on the public account
   int    side;      // 1 long, -1 short
   double qty;       // ounces
   double entry;     // prices of the gold contract the public account trades on
   double stop;
   double target;
   long   opened;    // UTC seconds
   bool   open;
   double gap;       // contract minus spot when it was opened
   bool   hasGap;
  };

ulong IdHash(string id)
  {
   ulong h=14695981039346656037;
   for(int i=0;i<StringLen(id);i++) { h=h^(ulong)StringGetCharacter(id,i); h=h*1099511628211; }
   return h%1000000000;
  }

//--- "HRVT1|now;id|side|qty|entry|stop|target|opened|open|gap;..." Returns the number of trades, or -1 if this is not our list.
int ParseList(string body,long &now,Mirror &out[])
  {
   StringReplace(body,"\"","");
   string rows[],f[];
   int n=StringSplit(body,';',rows);
   if(n<1 || StringSplit(rows[0],'|',f)!=2 || f[0]!="HRVT1") return -1;
   now=StringToInteger(f[1]);
   if(now<1700000000) return -1;
   int k=0;
   ArrayResize(out,n);
   for(int i=1;i<n;i++)
     {
      if(StringSplit(rows[i],'|',f)!=9) continue;
      Mirror m;
      m.id=f[0]; m.side=f[1]=="buy" ? 1 : f[1]=="sell" ? -1 : 0;
      m.qty=StringToDouble(f[2]); m.entry=StringToDouble(f[3]); m.stop=StringToDouble(f[4]); m.target=StringToDouble(f[5]);
      m.opened=StringToInteger(f[6]); m.open=f[7]=="1"; m.hasGap=StringLen(f[8])>0; m.gap=m.hasGap ? StringToDouble(f[8]) : 0;
      //--- a line that does not add up is never traded
      if(m.side==0 || m.id=="" || !(m.qty>0) || !(m.side*(m.entry-m.stop)>0) || !(m.side*(m.target-m.entry)>0)) continue;
      out[k]=m; k++;
     }
   ArrayResize(out,k);
   return k;
  }

//--- may it still be opened at this price? "" = yes. shift: contract minus this broker's price.
string WhyNot(Mirror &m,long now,double px,double shift,int maxAge)
  {
   double risk=MathAbs(m.entry-m.stop),d=m.side,e=m.entry-shift,s=m.stop-shift,t=m.target-shift;
   if(now-m.opened>maxAge) return "it was opened before this robot was watching";
   if(MathAbs(shift)>0.012*m.entry) return "the two gold prices do not match";
   if(!(d*(px-s)>0.25*risk) || !(d*(t-px)>0.25*risk)) return "price is already too close to the stop or the target";
   if(d*(px-e)>0.25*risk) return "price has already run away";
   return "";
  }
