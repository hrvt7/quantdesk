//+------------------------------------------------------------------+
//| HRVT_Rebound.mqh: rebound after a panic (lib/rebound.ts) on      |
//| hourly bars: a coin that lost 15 % in 24 hours is bought and     |
//| sold 24 hours later. Emergency stop 40 % below, for the exam's   |
//| limits. Included after HRVT_Rules.mqh, tested in test/rebound.cpp|
//+------------------------------------------------------------------+
#define REB_DROP 0.15
#define REB_STOP 0.40
#define REB_WAIT 1209600   // 14 days between two signals of a coin
//--- closing price of the candle that ended at `end` (UTC), or up to two hours earlier if the broker has a gap there; 0 = none
double RebClose(BARS(r),int n,long end)
  {
   for(int i=n-1;i>=0;i--)
     {
      long e=(long)r[i].time+3600;
      if(e<=end) return end-e<=7200 ? r[i].close : 0;
     }
   return 0;
  }
//--- 1: buy now. now: UTC second of the hour that has just closed; last: UTC second of the coin's previous signal, 0 = none
int SigRebound(BARS(r),int n,long now,long last,double &fall,Plan &p)
  {
   fall=0;
   if(n<20 || (long)r[n-1].time+3600!=now) return 0;
   double old=RebClose(r,n,now-86400),px=r[n-1].close; if(!(old>0) || !(px>0)) return 0;
   fall=px/old-1;
   if(fall>-REB_DROP || (last>0 && now-last<REB_WAIT)) return 0;
   p.side=1; p.entry=px; p.stop=px*(1-REB_STOP); p.target=0; p.maxBars=24;
   return 1;
  }
