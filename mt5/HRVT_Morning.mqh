//+------------------------------------------------------------------+
//| HRVT_Morning.mqh: the found gold rule "m_morning" (lib/mined.ts).|
//| At the hourly closes from 8:00 to before 10:00 Vienna: price in  |
//| the outer quarter of the night range (0-8 h), on the side of the |
//| daily trend (last closed day against its EMA 20). Stop 1.5 ATR14.|
//| Half out at 3 times the risk (the robot), the rest at 5 (broker).|
//| Included after HRVT_Rules.mqh, also compiled in test/morning.cpp.|
//+------------------------------------------------------------------+
#define MORNING_BARS 1500
#define MORNING_FIRST 3.0
int SigMorning(BARS(r),int n,Plan &p)
  {
   if(n<751) return 0;
   int i=n-1; long last=(long)r[i].time; int m=BerlinMin(last+3600); if(m<480 || m>=600) return 0;
   double c=r[i].close,a=0,hi=-DBL_MAX,lo=DBL_MAX; int night=0,seen=0;
   //--- quotes outside the gold hours do not count
   double hh=0,ll=0; bool have=false;
   for(int k=i;k>=0 && seen<14;k--)
     {
      if(!GoldOpen((long)r[k].time+1800)) { if(k==i) return 0; continue; }
      if(have) { a+=MathMax(hh,r[k].close)-MathMin(ll,r[k].close); seen++; }
      hh=r[k].high; ll=r[k].low; have=true;
     }
   if(seen<14) return 0;
   a/=14; if(!(a>0)) return 0;
   long d0=last-(long)BerlinMin(last)*60;
   for(int k=i;k>=0 && (long)r[k].time>=d0;k--) if((long)r[k].time<d0+28800 && GoldOpen((long)r[k].time+1800)) { hi=MathMax(hi,r[k].high); lo=MathMin(lo,r[k].low); night++; }
   if(night<5) return 0;
   //--- trading days run from 22:00 UTC, today is left out
   long today=(last+7200)/86400,day=-1; double e=0,dc=0; bool any=false;
   for(int k=0;k<=i;k++)
     {
      if(!GoldOpen((long)r[k].time+1800)) continue;
      long d=((long)r[k].time+7200)/86400;
      if(d!=day && day>=0) { e=any ? e+(dc-e)*2.0/21.0 : dc; any=true; }
      if(d>=today) break;
      day=d; dc=r[k].close;
     }
   if(!any) return 0;
   int t=dc>e ? 1 : dc<e ? -1 : 0; if(t==0) return 0;
   double w=hi-lo>0 ? hi-lo : 1,at=(c-lo)/w; if(t<0) at=1-at;
   if(at<0.75 || at>1) return 0;
   p.side=t; p.entry=c; p.stop=c-t*1.5*a; p.target=c+t*7.5*a; p.maxBars=48;
   return t;
  }
