//+------------------------------------------------------------------+
//| HRVT_Push.mqh: the found gold rule "push16" (lib/push16.ts).     |
//| At the hourly closes from 8:00 to 20:00 Vienna: gold has moved   |
//| more than 1.2 x ATR14 x 4 over the last 16 trading hours; enter  |
//| that way. Stop 2 ATR14, target twice the risk, 48 hours at most. |
//| Included after HRVT_Rules.mqh, also compiled in test/push.cpp.   |
//+------------------------------------------------------------------+
#define PUSH_BARS 300
#define PUSH_BACK 16
int SigPush(BARS(r),int n,Plan &p)
  {
   if(n<61) return 0;
   int i=n-1; long last=(long)r[i].time; int vm=BerlinMin(last+3600); if(vm/60<8 || vm/60>20) return 0;
   //--- quotes outside the gold hours do not count
   if(!GoldOpen(last+1800)) return 0;
   double c=r[i].close,a=0,hh=0,ll=0,old=0; int bars=0,seen=0; bool past=false;
   for(int k=i;k>=0 && (seen<14 || !past);k--)
     {
      if(!GoldOpen((long)r[k].time+1800)) continue;
      if(bars>0 && seen<14) { a+=MathMax(hh,r[k].close)-MathMin(ll,r[k].close); seen++; }
      if(bars==PUSH_BACK) { old=r[k].close; past=true; }
      hh=r[k].high; ll=r[k].low; bars++;
     }
   if(seen<14 || !past) return 0;
   a/=14; if(!(a>0)) return 0;
   double x=(c-old)/(a*4.0); if(MathAbs(x)<=1.2) return 0;
   int s=x>0 ? 1 : -1;
   p.side=s; p.entry=c; p.stop=c-s*2.0*a; p.target=c+s*4.0*a; p.maxBars=48;
   return s;
  }
