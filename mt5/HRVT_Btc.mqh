//+------------------------------------------------------------------+
//| HRVT_Btc.mqh: the Bitcoin 20-day breakout (lib/btcbreak.ts) on   |
//| hourly bars. 4h and daily candles are built here on UTC borders, |
//| because the broker's own H4 candles start at other hours.        |
//| Included after HRVT_Rules.mqh, also compiled in test/btc.cpp.    |
//+------------------------------------------------------------------+
#define B4 140
struct Btc4 { long time; double high; double low; double close; };
//--- the last B4 closed 4h candles, oldest first; returns how many. now: UTC second of the 4h border that has just passed.
int BtcFour(BARS(r),int n,long now,Btc4 &b[])
  {
   int m=0; long last=-1;
   for(int i=n-1;i>=0;i--)
     {
      long t=(long)r[i].time; if(t>=now) continue;
      long k=t/14400*14400;
      if(k!=last)
        {
         if(m==B4) break;
         m++; last=k; int q=B4-m; b[q].time=k; b[q].high=r[i].high; b[q].low=r[i].low; b[q].close=r[i].close;
        }
      else { int q=B4-m; b[q].high=MathMax(b[q].high,r[i].high); b[q].low=MathMin(b[q].low,r[i].low); }
     }
   return m;
  }
//--- side of the 200-day average at the last finished UTC day before t; 0 also when the history is too short
int BtcSide200(BARS(r),int n,long t)
  {
   long today=t/86400,last=-1; double sum=0,first=0; int m=0;
   for(int i=n-1;i>=0 && m<200;i--)
     {
      long d=(long)r[i].time/86400; if(d>=today || d==last) continue;
      last=d; if(m==0) first=r[i].close; sum+=r[i].close; m++;
     }
   if(m<200) return 0;
   return first>sum/200 ? 1 : first<sum/200 ? -1 : 0;
  }
double BtcHigh(Btc4 &b[],int from,int to) { double v=b[from].high; for(int i=from+1;i<to;i++) v=MathMax(v,b[i].high); return v; }
double BtcLow(Btc4 &b[],int from,int to)  { double v=b[from].low;  for(int i=from+1;i<to;i++) v=MathMin(v,b[i].low);  return v; }
//--- signal at the last closed 4h candle. No target: the exit is BtcLeave.
int SigBtc(BARS(r),int n,long now,Plan &p)
  {
   Btc4 b[B4]; if(BtcFour(r,n,now,b)<B4) return 0;
   int i=B4-1; if(b[i].time!=now-14400) return 0;
   double c=b[i].close,q=b[i-1].close; int s=0;
   if(c>BtcHigh(b,i-120,i) && q<=BtcHigh(b,i-121,i-1)) s=1;
   else if(c<BtcLow(b,i-120,i) && q>=BtcLow(b,i-121,i-1)) s=-1;
   if(s==0 || BtcSide200(r,n,b[i].time)!=s) return 0;
   double a=0; for(int k=i-13;k<=i;k++) a+=MathMax(b[k].high,b[k-1].close)-MathMin(b[k].low,b[k-1].close);
   double d=3*a/14; if(!(d>0.003*c)) return 0;
   p.side=s; p.entry=c; p.stop=c-s*d; p.target=0; p.maxBars=0;
   return s;
  }
//--- has a 4h candle after the entry candle closed beyond the opposite 10-day extreme? Looks back over the last 80, so a pause cannot lose the exit.
bool BtcLeave(BARS(r),int n,long now,int side,long entryBar)
  {
   Btc4 b[B4]; if(BtcFour(r,n,now,b)<B4) return false;
   for(int j=60;j<B4;j++)
     {
      if(b[j].time<=entryBar) continue;
      if(side>0 ? b[j].close<BtcLow(b,j-60,j) : b[j].close>BtcHigh(b,j-60,j)) return true;
     }
   return false;
  }
