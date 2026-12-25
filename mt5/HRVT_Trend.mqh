//+------------------------------------------------------------------+
//| HRVT_Trend.mqh: the big gold trend (lib/goldpause.ts): 1 above a |
//| rising 100-day average, -1 below a falling one, else 0. Days run |
//| from 17:00 New York, today is not used. Included after           |
//| HRVT_Rules.mqh, also compiled in test/trend.cpp.                 |
//+------------------------------------------------------------------+
#define TREND_SHORT 9
#define TREND_BARS 3200
int BigTrend(BARS(r),int n,long now)
  {
   double c[106]; int m=0,cnt=0; long today=(now+((long)NyOffset(now)+7)*3600)/86400,last=-1; double close=0;
   for(int i=n-1;i>=-1 && m<106;i--)
     {
      long t=i>=0 ? (long)r[i].time : 0,d=i>=0 ? (t+((long)NyOffset(t)+7)*3600)/86400 : -2;
      if(d>=today) continue;
      if(d!=last) { if(last>=0 && cnt>=12) c[m++]=close; last=d; cnt=0; if(i>=0) close=r[i].close; }
      cnt++;
     }
   if(m<106) return TREND_SHORT;
   double a=0,b=0; for(int k=0;k<100;k++) { a+=c[k]; b+=c[k+5]; }
   a/=100; b/=100;
   return c[0]<a && a<b ? -1 : c[0]>a && a>b ? 1 : 0;
  }
