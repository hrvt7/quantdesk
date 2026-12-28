//+------------------------------------------------------------------+
//| HRVT_Floor.mqh: the morning floor break (lib/floor.ts), 1-minute |
//| gold, 8:00-11:00 Vienna. A floor that turned the price at least  |
//| three times in two hours breaks on the close: sell (a ceiling,   |
//| mirrored: buy). Only with the hourly averages 50 and 200, with   |
//| falling highs between the touches and beyond the 1m averages 20, |
//| 50 and 200. Stop beyond the candle, at least 0.28 of the average |
//| quarter hour; target 4 times the risk; out after four hours.     |
//| Included after HRVT_Rules.mqh, also compiled in test/floor.cpp.  |
//+------------------------------------------------------------------+
#define FLOOR_BARS 700
#define FLOOR_HOURS 600
#define FLOOR_PIV 5
double FloorEma(BARS(r),int n,int len) { double a=2.0/(len+1),e=r[0].close; for(int k=1;k<n;k++) e+=a*(r[k].close-e); return e; }
//--- mirrored for a ceiling, so that the setup is always a sale: s 1 floor, -1 ceiling
double FloorLow(BARS(r),int k,int s)  { return s>0 ? r[k].low : -r[k].high; }
double FloorHigh(BARS(r),int k,int s) { return s>0 ? r[k].high : -r[k].low; }
//--- average range of the 14 finished quarter hours before bar i
double FloorUnit(BARS(r),int i)
  {
   long q=(long)r[i].time/900,cur=-1; double hi=0,lo=0,sum=0; int seen=0;
   for(int k=i;k>=0;k--)
     {
      long x=(long)r[k].time/900; if(x==q) continue;
      if(x!=cur) { if(cur>=0) { sum+=hi-lo; seen++; if(seen==14) return sum/14; } cur=x; hi=r[k].high; lo=r[k].low; }
      else { hi=MathMax(hi,r[k].high); lo=MathMin(lo,r[k].low); }
     }
   return 0;   // the oldest quarter may be cut off, so it never counts
  }
//--- was a level taken out at bar i? 1 closed beyond it, 2 only pierced, 0 nothing. falling: the last high between the touches is lower than the one before.
int FloorAt(BARS(r),int i,int s,double &level,double &unit,bool &falling)
  {
   if(i<130) return 0; double now=FloorLow(r,i,s); for(int k=1;k<=3;k++) if(!(now<FloorLow(r,i-k,s))) return 0;
   unit=FloorUnit(r,i); if(!(unit>0)) return 0;
   int p[64],m=0; double lv=DBL_MAX;
   for(int j=i-1-FLOOR_PIV;j>FLOOR_PIV && (long)r[i].time-(long)r[j].time<=7200 && m<64;j--)
     {
      double x=FloorLow(r,j,s); bool ok=true; for(int q=j-FLOOR_PIV;q<=j+FLOOR_PIV && ok;q++) if(FloorLow(r,q,s)<x) ok=false;
      if(ok) { p[m++]=j; lv=MathMin(lv,x); }
     }
   if(m<3 || now>=lv) return 0;
   int count=0,prev=-1,first=-1,tops=0; double t1=0,t2=0;
   for(int k=0;k<m;k++)
     {
      int j=p[k]; if(FloorLow(r,j,s)-lv>0.2*unit) continue;
      if(prev>=0)
        {
         if((long)r[prev].time-(long)r[j].time<600) continue;
         double top=-DBL_MAX; for(int q=j;q<=prev;q++) top=MathMax(top,FloorHigh(r,q,s));
         if(top-lv<0.5*unit) continue;
         tops++; if(tops==1) t1=top; else if(tops==2) t2=top;
        }
      count++; prev=j; first=j;
     }
   if(count<3) return 0;
   for(int j=first;j<i;j++) if(s*r[j].close<lv || FloorLow(r,j,s)<lv) return 0;
   level=lv; falling=t1<t2;
   return s*r[i].close<lv ? 1 : 2;
  }
int SigFloor(BARS(r),int n,BARS(h),int nh,Plan &p)
  {
   if(n<400 || nh<250) return 0;
   int i=n-1,m=BerlinMin((long)r[i].time); if(m<480 || m>=660) return 0;
   while(nh>0 && (long)h[nh-1].time+3600>(long)r[i].time+60) nh--; if(nh<250) return 0;
   double hc=h[nh-1].close,a=FloorEma(h,nh,50),z=FloorEma(h,nh,200); int s=hc<a && hc<z ? 1 : hc>a && hc>z ? -1 : 0; if(s==0) return 0;
   double lv=0,u=0; bool fall=false; if(FloorAt(r,i,s,lv,u,fall)!=1 || !fall) return 0;
   //--- a level taken out within the last half hour is used up; that one does not count either if another came shortly before it
   int last=-1; double l0=0,u0=0; bool f0=false; for(int j=i-240;j<i;j++) if(j>=130 && (last<0 || (long)r[j].time-(long)r[last].time>=1800) && FloorAt(r,j,s,l0,u0,f0)!=0) last=j;
   if(last>=0 && (long)r[i].time-(long)r[last].time<1800) return 0;
   double c=r[i].close; if(s*(FloorEma(r,n,20)-c)<=0 || s*(FloorEma(r,n,50)-c)<=0 || s*(FloorEma(r,n,200)-c)<=0) return 0;
   double k=MathMax(FloorHigh(r,i,s)-s*c+0.05*u,0.28*u); if(!(k>0)) return 0;
   p.side=-s; p.entry=c; p.stop=c+s*k; p.target=c-s*4*k; p.maxBars=240;
   return p.side;
  }
