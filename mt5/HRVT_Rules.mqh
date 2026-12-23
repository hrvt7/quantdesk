//+------------------------------------------------------------------+
//| HRVT_Rules.mqh: the six measured rules of HRVT Trading as plain  |
//| arithmetic on closed bars. Bars are oldest first, times in UTC.  |
//| The same file is compiled with g++ in mt5/test to compare every  |
//| signal with the TypeScript system (lib/scalp.ts, earlyrange.ts). |
//+------------------------------------------------------------------+
#ifdef __MQL5__
   #define BARS(x) const MqlRates &x[]
#else
   #define BARS(x) const MqlRates *x
#endif

struct Plan { int side; double entry; double stop; double target; int maxBars; };

//--- calendar arithmetic on unix seconds (no platform calls, so both compilers agree)
long DaysFromCivil(int y,int m,int d)
  {
   y-=(m<=2)?1:0;
   long era=(y>=0?y:y-399)/400;
   long yoe=y-era*400;
   long doy=(153*(m+(m>2?-3:9))+2)/5+d-1;
   long doe=yoe*365+yoe/4-yoe/100+doy;
   return era*146097+doe-719468;
  }
int YearOf(long t)
  {
   long z=t/86400+719468;
   long era=(z>=0?z:z-146096)/146097;
   long doe=z-era*146097;
   long yoe=(doe-doe/1460+doe/36524-doe/146096)/365;
   long doy=doe-(365*yoe+yoe/4-yoe/100);
   long mp=(5*doy+2)/153;
   int m=(int)(mp<10?mp+3:mp-9);
   return (int)(yoe+era*400)+(m<=2?1:0);
  }
int WeekDay(long t) { return (int)(((t/86400)%7+11)%7); }   // 0 = Sunday
//--- the n-th Sunday of a month at a UTC hour; n = 0 means the last one (31-day months only)
long SundayAt(int y,int m,int n,int hour)
  {
   long first=DaysFromCivil(y,m,1)*86400;
   int wd=WeekDay(first);
   int day=1+((7-wd)%7)+7*(n-1);
   if(n==0) { int w31=WeekDay(first+30*86400); day=31-w31; }
   return DaysFromCivil(y,m,day)*86400+hour*3600;
  }
//--- New York: daylight time from the 2nd Sunday of March to the 1st Sunday of November
int NyOffset(long t) { int y=YearOf(t); return (t>=SundayAt(y,3,2,7) && t<SundayAt(y,11,1,6)) ? -4 : -5; }
//--- Berlin and Vienna: summer time from the last Sunday of March to the last Sunday of October, 01:00 UTC
int BerlinOffset(long t) { int y=YearOf(t); return (t>=SundayAt(y,3,0,1) && t<SundayAt(y,10,0,1)) ? 2 : 1; }
int BerlinMin(long t) { return (int)(((t+BerlinOffset(t)*3600)%86400)/60); }
int NyMin(long t) { return (int)(((t+NyOffset(t)*3600)%86400)/60); }
long NyDay(long t) { return (t+NyOffset(t)*3600)/86400; }

//--- spot gold hours as the system counts them: Sunday 18:00 to Friday 17:00 New York, with a daily break from 17 to 18
bool GoldOpen(long t)
  {
   long ny=t+NyOffset(t)*3600; int wd=WeekDay(ny),m=(int)((ny%86400)/60);
   if(wd==6 || (wd==5 && m>=1020) || (wd==0 && m<1080)) return false;
   return m<1020 || m>=1080;
  }
//--- simple average of the true range over 14 bars, as in lib/scalp.ts
double Atr14(BARS(b),int i)
  {
   if(i<14) return 0;
   double s=0;
   for(int k=i-13;k<=i;k++)
     {
      double tr=MathMax(b[k].high-b[k].low,MathMax(MathAbs(b[k].high-b[k-1].close),MathAbs(b[k].low-b[k-1].close)));
      s+=tr;
     }
   return s/14;
  }
//--- slope of the EMA 200 over the last ten bars: +1, -1 or 0 (average of the first 200 closes as the seed)
int Trend200(BARS(b),int n)
  {
   int i=n-1;
   if(i<210) return 0;
   double e=0,e0=0,sum=0;
   double k=2.0/201.0;
   for(int j=0;j<n;j++)
     {
      if(j<200) { sum+=b[j].close; if(j==199) e=sum/200; }
      else e=b[j].close*k+e*(1-k);
      if(j==i-10) e0=e;
     }
   return e>e0 ? 1 : (e<e0 ? -1 : 0);
  }

//--- 55-bar breakout, 1 h: stop 2 ATR, target 4 ATR, 100 bars
int SigTurtle(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<60) return 0;
   double A=Atr14(b,i); if(!(A>0)) return 0;
   double px=b[i].close,hh=-DBL_MAX,ll=DBL_MAX;
   for(int j=i-55;j<i;j++) { hh=MathMax(hh,b[j].high); ll=MathMin(ll,b[j].low); }
   p.entry=px; p.maxBars=100;
   if(px>hh && b[i-1].close<=hh) { p.side=1; p.stop=px-2*A; p.target=px+4*A; return 1; }
   if(px<ll && b[i-1].close>=ll) { p.side=-1; p.stop=px+2*A; p.target=px-4*A; return -1; }
   return 0;
  }
//--- flag after an impulse, 1 h: stop at the other side of the flag, target one pole, 40 bars
int SigFlag(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<60) return 0;
   double A=Atr14(b,i); if(!(A>0)) return 0;
   double px=b[i].close;
   for(int len=4;len<=12;len++)
     {
      int s0=i-len; if(s0<12) break;
      double fh=-DBL_MAX,fl=DBL_MAX;
      for(int j=s0;j<i;j++) { fh=MathMax(fh,b[j].high); fl=MathMin(fl,b[j].low); }
      double pole=b[s0-1].close-b[s0-9].close;
      if(MathAbs(pole)<3*A || fh-fl>0.5*MathAbs(pole)) continue;
      p.entry=px; p.maxBars=40;
      if(pole>0 && px>fh && b[i-1].close<=fh) { p.side=1; p.stop=fl; p.target=px+MathAbs(pole); return 1; }
      if(pole<0 && px<fl && b[i-1].close>=fl) { p.side=-1; p.stop=fh; p.target=px-MathAbs(pole); return -1; }
      return 0;
     }
   return 0;
  }
//--- gold, 15 m: breakout of the 13:30-14:00 UTC range until 17:00 UTC, with the trend; 2R, 24 bars
int SigOrbGold(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<60) return 0;
   if(!(Atr14(b,i)>0)) return 0;
   long sec=b[i].time-b[i-1].time; if(sec>1800) return 0;
   long day=(b[i].time/86400)*86400,o=day+48600,e=o+1800;
   int tr=Trend200(b,n);
   if(b[i].time<e || b[i].time+sec>day+61200 || tr==0) return 0;
   double hi=-DBL_MAX,lo=DBL_MAX,px=b[i].close; int cnt=0;
   for(int j=i-1;j>=0 && b[j].time>=o;j--) if(b[j].time<e) { hi=MathMax(hi,b[j].high); lo=MathMin(lo,b[j].low); cnt++; }
   if(cnt==0) return 0;
   for(int j=i-1;j>=0 && b[j].time>=e;j--) if(b[j].close>hi || b[j].close<lo) return 0;
   p.entry=px; p.maxBars=24;
   if(tr>0 && px>hi) { p.side=1; p.stop=lo; p.target=px+2*(px-lo); return 1; }
   if(tr<0 && px<lo) { p.side=-1; p.stop=hi; p.target=px-2*(hi-px); return -1; }
   return 0;
  }
//--- gold, 15 m: first close outside the 0:00-8:00 Berlin range between 8:00 and 16:00, with the trend; 2R, out at 21:00
int SigDayRange(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<60) return 0;
   if(!(Atr14(b,i)>0)) return 0;
   if(b[i].time-b[i-1].time!=900) return 0;
   int m=BerlinMin(b[i].time); if(m<480 || m+15>960) return 0;
   long d0=b[i].time-(long)m*60;
   double hi=-DBL_MAX,lo=DBL_MAX,px=b[i].close; int cnt=0,k0=i;
   for(int j=i-1;j>=0 && b[j].time>=d0;j--)
     {
      if(b[j].time<d0+28800) { hi=MathMax(hi,b[j].high); lo=MathMin(lo,b[j].low); cnt++; }
      else k0=j;
     }
   for(int j=k0;j<i;j++) if(b[j].close>hi || b[j].close<lo) return 0;
   if(cnt<30) return 0;
   int side=px>hi ? 1 : (px<lo ? -1 : 0);
   if(side==0 || Trend200(b,n)!=side) return 0;
   int left=(int)MathRound((1260-m)/15.0)-1; if(left<1) return 0;
   p.side=side; p.entry=px; p.stop=side>0 ? lo : hi; p.target=px+side*2*MathAbs(px-p.stop); p.maxBars=left;
   return side;
  }
//--- gold, 15 m: first close in the outer quarter of the night range, still inside it. The caller checks the four trends.
int SigEarly(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<40 || b[i].time-b[i-1].time!=900) return 0;
   int m=BerlinMin(b[i].time); if(m<480 || m>=960) return 0;
   long d0=b[i].time-(long)m*60,s=d0+28800;
   double hi=-DBL_MAX,lo=DBL_MAX,open=0; int cnt=0,k0=i; bool hasOpen=false;
   for(int j=i;j>=0 && b[j].time>=d0;j--)
     {
      if(b[j].time<s) { hi=MathMax(hi,b[j].high); lo=MathMin(lo,b[j].low); cnt++; if(!hasOpen) { open=b[j].close; hasOpen=true; } }
      else k0=j;
     }
   if(cnt<30) return 0;
   double w=hi-lo; if(!(w>0)) return 0;
   double EDGE=0.75;
   bool below=(open-lo)/w<EDGE,above=(open-lo)/w>1-EDGE;
   for(int j=k0;j<=i;j++)
     {
      double c=b[j].close,at=(c-lo)/w;
      int side=(below && at>=EDGE && c<=hi) ? 1 : ((above && at<=1-EDGE && c>=lo) ? -1 : 0);
      if(side!=0)
        {
         if(j!=i) return 0;
         double stop=side>0 ? lo : hi,risk=MathAbs(c-stop);
         int left=(int)MathRound((1260-m)/15.0)-1;
         if(!(risk>0.0003*c) || left<1) return 0;
         p.side=side; p.entry=c; p.stop=stop; p.target=c+side*2*risk; p.maxBars=left;
         return side;
        }
      if(c>hi || c<lo) return 0;
      if(at<0.5) below=true;
      if(at>0.5) above=true;
     }
   return 0;
  }
//--- sign of the move of an EMA (seeded with the first value) over `back` steps
int SlopeOf(const double &c[],int n,int per,int back)
  {
   if(n-1<=back) return 0;
   double e=c[0],old=0,k=2.0/(per+1);
   for(int j=1;j<n;j++) { e=e+(c[j]-e)*k; if(j==n-1-back) old=e; }
   if(n-1-back==0) old=c[0];
   return e>old ? 1 : (e<old ? -1 : 0);
  }
//--- how many of the hourly, 4-hour, daily and weekly trends point to `side` at time t; all built from closed 1 h bars (UTC)
#define HRVT_BUF 9000
int FourTrendsAgree(BARS(h),int n,long t,int side)
  {
   static double c1[HRVT_BUF],c4[HRVT_BUF],cd[HRVT_BUF],cw[HRVT_BUF];
   static long dt[HRVT_BUF];
   static double s1[600];
   int n1=0,n4=0,nd=0,nw=0; long g4=-1,gd=-1;
   for(int j=0;j<n && n1<HRVT_BUF;j++)
     {
      if(h[j].time+3600>t) break;
      if(GoldOpen(h[j].time)) c1[n1++]=h[j].close;
      long a=h[j].time/14400;
      if(a*14400+14400<=t && GoldOpen(a*14400)) { if(a!=g4) { g4=a; n4++; } c4[n4-1]=h[j].close; }
      long d=h[j].time/86400;
      if(d*86400+86400<=t && GoldOpen(d*86400+43200)) { if(d!=gd) { gd=d; nd++; } cd[nd-1]=h[j].close; dt[nd-1]=d*86400; }
     }
   int tr[4]; tr[0]=0; tr[1]=0; tr[2]=0; tr[3]=0;
   int m1=n1>600 ? 600 : n1;                       // the system looks at the last 600 hours
   for(int j=0;j<m1;j++) s1[j]=c1[n1-m1+j];
   tr[0]=SlopeOf(s1,m1,50,5);
   tr[1]=SlopeOf(c4,n4,50,5);
   if(nd>25)
     {
      double e=cd[0]; for(int j=1;j<nd;j++) e=e+(cd[j]-e)*2.0/21.0;
      tr[2]=cd[nd-1]>e ? 1 : (cd[nd-1]<e ? -1 : 0);
     }
   long wk=-1,wnow=(t-4*86400)/604800;
   for(int j=0;j<nd;j++)
     {
      long w=(dt[j]-4*86400)/604800; if(w>=wnow) break;
      if(w!=wk) { wk=w; nw++; }
      cw[nw-1]=cd[j];
     }
   if(nw>12) tr[3]=SlopeOf(cw,nw,10,1);
   int a=0; for(int q=0;q<4;q++) if(tr[q]==side) a++;
   return a;
  }
//--- Nasdaq, 15 m: first close outside the 9:30-9:45 New York bar before 12:00, in the direction of the daily trend
//--- (previous 16:00 close against its 20-day average); stop at the other side, 2R, out at 16:00 New York
int SigOrbNy(BARS(b),int n,Plan &p)
  {
   int i=n-1; if(i<100) return 0;
   long day=NyDay(b[i].time); int m=NyMin(b[i].time);
   if(m<585 || m>=720) return 0;
   double hi=0,lo=0,px=b[i].close; bool has=false; int j0=-1;
   for(int j=i;j>=0 && NyDay(b[j].time)==day;j--) { int mj=NyMin(b[j].time); if(mj==570) { hi=b[j].high; lo=b[j].low; has=true; j0=j; break; } if(mj<570) break; }
   if(!has) return 0;
   if(j0+1>i || NyMin(b[j0+1].time)!=585) return 0;
   for(int j=j0+1;j<i;j++) if(b[j].close>hi || b[j].close<lo) return 0;
   int side=px>hi ? 1 : (px<lo ? -1 : 0); if(side==0) return 0;
   double cl[20]; int k=0; long last=day;
   for(int j=j0-1;j>=0 && k<20;j--)
     {
      long dj=NyDay(b[j].time); int mj=NyMin(b[j].time),wd=WeekDay(b[j].time+NyOffset(b[j].time)*3600);
      if(dj<last && wd>=1 && wd<=5 && mj>=570 && mj<960) { cl[k++]=b[j].close; last=dj; }
     }
   if(k<20) return 0;
   double sma=0; for(int q=0;q<20;q++) sma+=cl[q]; sma/=20;
   bool up=cl[0]>sma;
   if((side>0)!=up) return 0;
   double stop=side>0 ? lo : hi,risk=MathAbs(px-stop);
   if(!(risk>0.0003*px)) return 0;
   p.side=side; p.entry=px; p.stop=stop; p.target=px+side*2*risk; p.maxBars=(int)MathMax(1,MathRound((960-m)/15.0)-1);
   return side;
  }
