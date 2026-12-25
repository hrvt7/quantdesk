//+------------------------------------------------------------------+
//| HRVT_Guard.mqh: the loss limits of a prop exam as plain          |
//| arithmetic. Included after HRVT_Rules.mqh. Also compiled with    |
//| g++ and checked in mt5/test/guard.cpp.                           |
//+------------------------------------------------------------------+
//--- lowest equity still allowed: today's (balance at midnight minus x % of the start) and overall (start minus y %)
double DayFloor(double dayBalance,double start,double dayPct) { return dayBalance-start*dayPct/100.0; }
double HardFloor(double start,double maxPct) { return start*(1.0-maxPct/100.0); }

#define G_OK 0
#define G_DAY 1
#define G_TOTAL 2
#define G_TARGET 3
//--- what has to happen now. buffer: % of the start kept between us and the real limits.
int GuardState(double equity,double dayBalance,double start,double dayPct,double maxPct,double buffer,double targetPct,bool daysDone)
  {
   double b=start*buffer/100.0;
   if(equity<=HardFloor(start,maxPct)+b) return G_TOTAL;
   if(equity<=DayFloor(dayBalance,start,dayPct)+b) return G_DAY;
   if(targetPct>0 && daysDone && equity>=start*(1.0+targetPct/100.0)+start*0.0005) return G_TARGET;
   return G_OK;
  }
//--- money that may still be lost before one of the guards steps in. worst: equity if every open position goes to its stop.
double Room(double worst,double dayBalance,double start,double dayPct,double maxPct,double buffer)
  {
   double f=MathMax(DayFloor(dayBalance,start,dayPct),HardFloor(start,maxPct))+start*buffer/100.0;
   return worst-f;
  }
//--- a stop can fill worse than its price, so a trade needs 15 % more room than its risk
bool Fits(double risk,double room) { return risk>0 && risk*1.15<=room; }

//--- smaller risk after a fall. Fed with the closed profit after every closed trade, all three in money, x: the fall that halves the risk.
//--- Full risk returns once half of the fall has been won back and the account is less than x below its peak.
struct Cut { double peak; double low; bool on; };
void CutStep(Cut &c,double profit,double x)
  {
   c.peak=MathMax(c.peak,profit);
   if(!(x>0)) { c.on=false; return; }
   if(!c.on && c.peak-profit>=x) { c.on=true; c.low=profit; return; }
   if(!c.on) return;
   c.low=MathMin(c.low,profit);
   if(profit>=(c.peak+c.low)/2 && c.peak-profit<x) c.on=false;
  }

bool SpreadOk(double spread,double cap,double risk) { return spread>=0 && spread<=cap && spread<=0.10*risk; }

//--- 20270118 for a day number since 1970
long DateNum(long day)
  {
   long z=day+719468,era=(z>=0?z:z-146096)/146097,doe=z-era*146097;
   long yoe=(doe-doe/1460+doe/36524-doe/146096)/365,doy=doe-(365*yoe+yoe/4-yoe/100),mp=(5*doy+2)/153;
   long d=doy-(153*mp+2)/5+1,m=mp<10?mp+3:mp-9,y=yoe+era*400+(m<=2?1:0);
   return y*10000+m*100+d;
  }
//--- gold: days without trading, and minute of the day (New York) of an early close; same list as lib/hours.ts
bool GoldHoliday(long n) { return n==20261225 || n==20270101 || n==20270326 || n==20271224; }
int GoldCloseMin(long n)
  {
   if(n==20261224) return 825;
   if(n==20270618) return 780;
   if(n==20271126) return 885;
   if(n==20270118 || n==20270215 || n==20270531 || n==20270705 || n==20270906 || n==20271125) return 870;
   return 1020;
  }
bool GoldTrades(long t)
  {
   if(!GoldOpen(t)) return false;
   long day=NyDay(t); int m=NyMin(t);
   if(GoldHoliday(DateNum(day))) return false;
   if(m>=1080 && GoldHoliday(DateNum(day+1))) return false;
   return m<GoldCloseMin(DateNum(day)) || m>=1080;
  }
//--- closed, or closing within the hour: quotes are pulled before a close, so nothing new is opened
bool GoldClosingSoon(long t) { return !GoldTrades(t) || !GoldTrades(t+3600); }
