//+------------------------------------------------------------------+
//| HRVT_Cross.mqh: the 20/200 average cross on 4h candles           |
//| (lib/macross.ts, ma_cross_4h). 4h candles are built from hourly  |
//| bars on UTC borders, as in HRVT_Btc.mqh.                         |
//| Included after HRVT_Rules.mqh, also compiled in test/cross.cpp.  |
//+------------------------------------------------------------------+
#define X4 320
struct Cross4 { long time; double high; double low; double close; };
//--- the last X4 closed 4h candles, oldest first; returns how many. now: UTC second of the 4h border that has just passed.
int CrossFour(BARS(r),int n,long now,Cross4 &b[])
  {
   int m=0; long last=-1;
   for(int i=n-1;i>=0;i--)
     {
      long t=(long)r[i].time; if(t>=now) continue;
      long k=t/14400*14400;
      if(k!=last)
        {
         if(m==X4) break;
         m++; last=k; int q=X4-m; b[q].time=k; b[q].high=r[i].high; b[q].low=r[i].low; b[q].close=r[i].close;
        }
      else { int q=X4-m; b[q].high=MathMax(b[q].high,r[i].high); b[q].low=MathMin(b[q].low,r[i].low); }
     }
   return m;
  }
double CrossAvg(Cross4 &b[],int i,int len) { double s=0; for(int k=i-len+1;k<=i;k++) s+=b[k].close; return s/len; }
int CrossSide(Cross4 &b[],int i) { double d=CrossAvg(b,i,20)-CrossAvg(b,i,200); return d>0 ? 1 : d<0 ? -1 : 0; }
//--- signal at the last closed 4h candle: every crossing, both ways. No target: the exit is CrossLeave.
int SigCross(BARS(r),int n,long now,Plan &p)
  {
   Cross4 b[X4]; if(CrossFour(r,n,now,b)<X4) return 0;
   int i=X4-1; if(b[i].time!=now-14400) return 0;
   int s=CrossSide(b,i); if(s==0 || s==CrossSide(b,i-1)) return 0;
   double a=0; for(int k=i-13;k<=i;k++) a+=MathMax(b[k].high,b[k-1].close)-MathMin(b[k].low,b[k-1].close);
   if(!(a>0)) return 0;
   p.side=s; p.entry=b[i].close; p.stop=b[i].close-s*3*a/14; p.target=0; p.maxBars=0;
   return s;
  }
//--- have the averages crossed back on a candle after the entry candle? Looks back over the last 120 candles, so a pause cannot lose the exit.
bool CrossLeave(BARS(r),int n,long now,int side,long entryBar)
  {
   Cross4 b[X4]; if(CrossFour(r,n,now,b)<X4) return false;
   for(int j=200;j<X4;j++) if(b[j].time>entryBar && CrossSide(b,j)==-side) return true;
   return false;
  }
