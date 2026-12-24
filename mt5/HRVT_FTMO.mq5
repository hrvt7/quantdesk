//+------------------------------------------------------------------+
//| HRVT_FTMO.mq5                                                    |
//| The five measured gold rules of HRVT Trading for a prop exam.    |
//| Same signals, stops and targets as HRVT Proven, plus the exam's  |
//| loss limits, a spread guard and a holiday guard (HRVT_Guard.mqh).|
//| One position at a time. No grid, no averaging, no martingale.    |
//| It starts on simulated FTMO accounts only.                       |
//+------------------------------------------------------------------+
#property copyright "HRVT Trading"
#property version   "1.00"
#property description "Five measured gold rules with fixed stops and the loss limits of a prop exam. No grid, no averaging."
#include <Trade\Trade.mqh>
#include "HRVT_Rules.mqh"
#include "HRVT_Guard.mqh"

input string InpGold="XAUUSD";        // Gold symbol
input double InpStart=0;              // Starting balance of the account (0 = read it from the account)
input double InpRiskPct=0.75;         // Risk per trade, % of the starting balance
input double InpDayPct=3.0;           // Daily loss limit of the exam, % (Swing: 3, Standard: 5)
input double InpMaxPct=10.0;          // Total loss limit of the exam, %
input double InpBuffer=0.4;           // Step in this much before a limit, %
input double InpTargetPct=5.0;        // Profit target, % (trial 5, exam 10, verification 5, 0 = none)
input int    InpMinDays=2;            // Trading days needed (trial 2, exam 4)
input double InpMaxSpread=1.0;        // Widest spread for a new trade, $ (and never above 10 % of the risk)
input bool   InpPush=true;            // Messages to the MetaTrader app on the phone
input bool   InpFlag=true;            // Gold 1h: flag breakout
input bool   InpTurtle=true;          // Gold 1h: 55-bar breakout
input bool   InpEarly=true;           // Gold 15m: early entry in the night range
input bool   InpDayRange=true;        // Gold 15m: night-range breakout
input bool   InpOrb=true;             // Gold 15m: New York opening range
input int    InpFromHour=8;           // New trades from this hour (Vienna)
input int    InpToHour=22;            // New trades until this hour (Vienna)
input double InpDayStopR=3.0;         // Stop for the day after this many R lost
input int    InpDayLossRow=3;         // Stop for the day after this many losses in a row
input bool   InpNews=true;            // No new trades 2h before to 1h after key news
input int    InpServerMinusNY=7;      // Server time minus New York time, hours
input long   InpMagic=772500;         // Magic number (five numbers from here)

#define RULES 5
string RULE_NAME[RULES]={"flag","turtle55","early_range","day_range","orb"};
string NEWS_ALL[]={"2026.12.23 13:30","2027.01.08 13:30","2027.01.13 13:30","2027.01.27 19:00","2027.01.28 13:30","2027.02.25 13:30","2027.03.17 18:00","2027.03.31 12:30","2027.04.28 18:00","2027.04.29 12:30","2027.05.27 12:30","2027.06.09 18:00","2027.06.25 12:30","2027.07.28 18:00","2027.09.15 18:00","2027.11.17 19:00"};
string NEWS_GOLD[]={"2027.02.04 13:15","2027.03.18 13:15","2027.04.29 12:15","2027.06.10 12:15","2027.07.22 12:15","2027.09.09 12:15","2027.10.28 12:15","2027.12.16 13:15"};

CTrade   trade;
datetime gLastM15=0,gLastH1=0,gLastCloseTry=0;
ulong    gLastGuardTry=0;
double   gStart=0,gDayBal=0;
int      gDays=0;
ulong    gBookAt=0;
string   gTold="";
string   gNote="waiting for the first closed candle";

//--- server time <-> UTC. Most MT5 brokers keep their clock a fixed number of hours ahead of New York.
long ToUtc(datetime server)
  {
   long ny=(long)server-(long)InpServerMinusNY*3600;
   long u=ny+5*3600;
   if(NyOffset(u)==-4) u=ny+4*3600;
   return u;
  }
datetime ToServer(long utc) { return (datetime)(utc+(long)NyOffset(utc)*3600+(long)InpServerMinusNY*3600); }
string Key(ulong ticket,string what) { return "HRVT."+IntegerToString((long)ticket)+"."+what; }
bool Ours(long magic) { return magic>=InpMagic && magic<InpMagic+RULES; }

bool CanTrade(string sym) { return SymbolInfoInteger(sym,SYMBOL_TRADE_MODE)==SYMBOL_TRADE_MODE_FULL; }

void Tell(string t) { Print(t); if(InpPush && t!=gTold && TerminalInfoInteger(TERMINAL_NOTIFICATIONS_ENABLED)) SendNotification("HRVT FTMO: "+t); gTold=t; }
string Money(double v) { return DoubleToString(v,0)+" "+AccountInfoString(ACCOUNT_CURRENCY); }

//--- the money the account was opened with, and the balance at midnight CE(S)T, both from the account's own history
bool Book()
  {
   if(gStart>0 && GetTickCount64()-gBookAt<5000) return true;
   if(!HistorySelect(0,TimeCurrent()+86400)) return false;
   long u=ToUtc(TimeCurrent()),today=(u+(long)BerlinOffset(u)*3600)/86400;
   double put=0,since=0,all=0; long seen[]; int n=0;
   for(int i=0;i<HistoryDealsTotal();i++)
     {
      ulong d=HistoryDealGetTicket(i); if(d==0) return false;
      long type=HistoryDealGetInteger(d,DEAL_TYPE);
      if(type==DEAL_TYPE_BALANCE || type==DEAL_TYPE_CREDIT) { put+=HistoryDealGetDouble(d,DEAL_PROFIT); continue; }
      double v=HistoryDealGetDouble(d,DEAL_PROFIT)+HistoryDealGetDouble(d,DEAL_SWAP)+HistoryDealGetDouble(d,DEAL_COMMISSION)+HistoryDealGetDouble(d,DEAL_FEE); all+=v;
      long t=ToUtc((datetime)HistoryDealGetInteger(d,DEAL_TIME)),day=(t+(long)BerlinOffset(t)*3600)/86400;
      if(day==today) since+=v;
      if(HistoryDealGetInteger(d,DEAL_ENTRY)==DEAL_ENTRY_IN) { bool have=false; for(int j=0;j<n;j++) if(seen[j]==day) have=true; if(!have) { ArrayResize(seen,n+1); seen[n++]=day; } }
     }
   //--- a history that is still loading does not add up to the balance: then nothing is decided from it
   if(put<=0 || MathAbs(put+all-AccountInfoDouble(ACCOUNT_BALANCE))>1.0) return false;
   gStart=InpStart>0 ? InpStart : put;
   gDayBal=AccountInfoDouble(ACCOUNT_BALANCE)-since; gDays=n; gBookAt=GetTickCount64();
   return true;
  }
string LockName(string what) { return "HRVTF."+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+"."+what; }
long Today() { long u=ToUtc(TimeCurrent()); return (u+(long)BerlinOffset(u)*3600)/86400; }
int Locked()
  {
   if(GlobalVariableCheck(LockName("total"))) return G_TOTAL;
   if(GlobalVariableCheck(LockName("target"))) return G_TARGET;
   if(GlobalVariableCheck(LockName("day")) && (long)GlobalVariableGet(LockName("day"))==Today()) return G_DAY;
   return G_OK;
  }
//--- the account if every open position, also those opened by hand, went to its stop. False: one of them has no stop.
bool WorstEquity(double &worst)
  {
   worst=AccountInfoDouble(ACCOUNT_BALANCE);
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) return false;
      double sl=PositionGetDouble(POSITION_SL),v=0; if(sl<=0) return false;
      if(!OrderCalcProfit(PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,PositionGetString(POSITION_SYMBOL),PositionGetDouble(POSITION_VOLUME),PositionGetDouble(POSITION_PRICE_OPEN),sl,v)) return false;
      worst+=v+PositionGetDouble(POSITION_SWAP);
     }
   worst=MathMin(worst,AccountInfoDouble(ACCOUNT_EQUITY));
   return true;
  }
//--- the exam's limits come before everything else. Returns true while trading is allowed.
bool Guard()
  {
   //--- without a live connection the numbers may be old or empty, and a lock set from them would be wrong
   if(!MQLInfoInteger(MQL_TESTER) && !TerminalInfoInteger(TERMINAL_CONNECTED)) { gNote="no connection. Stops and targets stay at the broker."; return false; }
   if(AccountInfoDouble(ACCOUNT_BALANCE)<=0 || AccountInfoDouble(ACCOUNT_EQUITY)<=0) { gNote="waiting for the account"; return false; }
   if(!Book()) { gNote="reading the account history"; return false; }
   int s=Locked();
   if(s==G_OK)
     {
      s=GuardState(AccountInfoDouble(ACCOUNT_EQUITY),gDayBal,gStart,InpDayPct,InpMaxPct,InpBuffer,InpTargetPct,gDays>=InpMinDays);
      if(s==G_DAY) { GlobalVariableSet(LockName("day"),(double)Today()); Tell("daily guard: everything of the robot is closed, no new trades today. Equity "+Money(AccountInfoDouble(ACCOUNT_EQUITY))); }
      if(s==G_TOTAL) { GlobalVariableSet(LockName("total"),1); Tell("total loss guard: the robot has stopped for good on this account."); }
      if(s==G_TARGET) { GlobalVariableSet(LockName("target"),1); Tell("profit target reached: positions closed, the robot stops here."); }
     }
   if(s==G_OK) return true;
   gNote=s==G_DAY ? "daily guard: no new trades until midnight" : s==G_TOTAL ? "total loss guard: stopped" : "target reached: stopped";
   if(GetTickCount64()-gLastGuardTry>=3000)
     {
      gLastGuardTry=GetTickCount64(); int byHand=0;
      for(int i=PositionsTotal()-1;i>=0;i--)
        {
         ulong tk=PositionGetTicket(i); if(tk==0) continue;
         if(!Ours(PositionGetInteger(POSITION_MAGIC))) { byHand++; continue; }
         trade.SetExpertMagicNumber((ulong)PositionGetInteger(POSITION_MAGIC)); trade.SetTypeFillingBySymbol(PositionGetString(POSITION_SYMBOL));
         if(!trade.PositionClose(tk)) Print("guard could not close, trying again: ",trade.ResultRetcodeDescription());
        }
      if(byHand>0 && s!=G_TARGET) Tell("a position opened by hand is still open. The robot does not touch it, close it yourself.");
     }
   return false;
  }

int OnInit()
  {
   gStart=0; gDayBal=0; gDays=0; gBookAt=0;   // another account may have been opened in the same terminal
   bool tester=(bool)MQLInfoInteger(MQL_TESTER);
   if(!tester && AccountInfoInteger(ACCOUNT_TRADE_MODE)!=ACCOUNT_TRADE_MODE_DEMO)
     {
      Alert("HRVT FTMO runs on demo accounts only. This account is not a demo account, so it will not start.");
      return INIT_FAILED;
     }
   string firm=AccountInfoString(ACCOUNT_COMPANY)+" "+AccountInfoString(ACCOUNT_SERVER); StringToUpper(firm);
   if(!tester && StringFind(firm,"FTMO")<0) { Alert("HRVT FTMO runs on FTMO accounts only. For other demo accounts use HRVT Proven or HRVT Stream."); return INIT_FAILED; }
   if(!tester)
     {
      long gmt=(long)TimeGMT(),diff=(long)TimeTradeServer()-gmt,want=(long)ToServer(gmt)-gmt;
      if(MathAbs(diff-want)>1800)
        {
         int fit=(int)MathRound(diff/3600.0)-NyOffset(gmt);
         Alert("HRVT FTMO: this broker's clock does not match the setting. Set 'Server time minus New York time' to ",fit," and start again.");
         return INIT_PARAMETERS_INCORRECT;
        }
     }
   if(!SymbolSelect(InpGold,true)) { Alert("HRVT FTMO: gold symbol not found: ",InpGold); return INIT_PARAMETERS_INCORRECT; }
   if(!CanTrade(InpGold)) Alert("HRVT FTMO: this server does not allow trading ",InpGold,".");
   if(InpRiskPct<=0 || InpRiskPct>1.0) { Alert("HRVT FTMO: risk per trade must be above 0 and at most 1 %."); return INIT_PARAMETERS_INCORRECT; }
   if(!(InpDayPct>0) || !(InpMaxPct>InpDayPct) || InpBuffer<0.2 || InpBuffer>=InpDayPct) { Alert("HRVT FTMO: the loss limits do not make sense, please check them."); return INIT_PARAMETERS_INCORRECT; }
   for(int i=GlobalVariablesTotal()-1;i>=0;i--)
     {
      string n=GlobalVariableName(i);
      if(StringFind(n,"HRVT.")==0 && TimeCurrent()-GlobalVariableTime(n)>10*86400) GlobalVariableDel(n);
     }
   EventSetTimer(2);
   if(Book()) Tell(StringFormat("started. Start %s, risk per trade %s, daily limit %s, total limit %s, target %s",Money(gStart),Money(gStart*InpRiskPct/100),Money(gStart*InpDayPct/100),Money(gStart*InpMaxPct/100),Money(gStart*InpTargetPct/100)));
   else Print("HRVT FTMO started, the account history is still loading.");
   return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason) { EventKillTimer(); Comment(""); }
void OnTick()  { Run(); }
void OnTimer() { Run(); }

//--- closed bars, oldest first, times turned into UTC
int Load(string sym,ENUM_TIMEFRAMES tf,int count,MqlRates &r[])
  {
   ArraySetAsSeries(r,false);
   int n=CopyRates(sym,tf,1,count,r);
   if(n<=0) return 0;
   for(int k=0;k<n;k++) r[k].time=(datetime)ToUtc(r[k].time);
   return n;
  }
bool Fresh(datetime bar,int sec) { long late=(long)TimeCurrent()-((long)bar+sec); return late>=0 && late<=180; }

void Run()
  {
   if(!MQLInfoInteger(MQL_TESTER) && AccountInfoInteger(ACCOUNT_TRADE_MODE)!=ACCOUNT_TRADE_MODE_DEMO) return;
   bool may=Guard();
   if(!may) { Panel(); return; }
   ManageExits();
   Plan p; ZeroMemory(p);
   datetime t=iTime(InpGold,PERIOD_H1,1);
   if(t>0 && t!=gLastH1)
     {
      gLastH1=t;
      MqlRates r[]; int n=Load(InpGold,PERIOD_H1,300,r);
      if(n==300 && Fresh(t,3600))
        {
         if(InpFlag && SigFlag(r,n,p)!=0) TryOpen(0,InpGold,p,t,3600);
         if(InpTurtle && SigTurtle(r,n,p)!=0) TryOpen(1,InpGold,p,t,3600);
        }
     }
   t=iTime(InpGold,PERIOD_M15,1);
   if(t>0 && t!=gLastM15)
     {
      gLastM15=t;
      MqlRates r[]; int n=Load(InpGold,PERIOD_M15,1500,r);
      if(n>=1200 && Fresh(t,900))
        {
         if(InpEarly && SigEarly(r,n,p)!=0)
           {
            MqlRates h[]; int nh=Load(InpGold,PERIOD_H1,6000,h);
            int a=nh>=1500 ? FourTrendsAgree(h,nh,(long)r[n-1].time+900,p.side) : -1;
            if(a>=3) TryOpen(2,InpGold,p,t,900);
            else gNote=a<0 ? "early_range: not enough 1h history yet" : StringFormat("early_range skipped: only %d of 4 trends agree",a);
           }
         if(InpDayRange && SigDayRange(r,n,p)!=0) TryOpen(3,InpGold,p,t,900);
         if(InpOrb && SigOrbGold(r,n,p)!=0) TryOpen(4,InpGold,p,t,900);
        }
     }
   Panel();
  }
void Panel()
  {
   double eq=AccountInfoDouble(ACCOUNT_EQUITY);
   Comment("HRVT FTMO\n",gStart<=0 ? "" : StringFormat("Today %s of at most -%s\nOverall %s, target +%s, floor %s\nTrading days %d of %d\n",Money(eq-gDayBal),Money(gStart*InpDayPct/100),Money(eq-gStart),Money(gStart*InpTargetPct/100),Money(HardFloor(gStart,InpMaxPct)),gDays,InpMinDays),DayStopped() ? "Daily stop reached: no new trades today.\n" : "",gNote);
  }

bool Blackout(bool gold,long u)
  {
   for(int i=0;i<ArraySize(NEWS_ALL);i++) { long e=(long)StringToTime(NEWS_ALL[i]); if(u>=e-7200 && u<=e+3600) return true; }
   if(gold) for(int i=0;i<ArraySize(NEWS_GOLD);i++) { long e=(long)StringToTime(NEWS_GOLD[i]); if(u>=e-7200 && u<=e+3600) return true; }
   return false;
  }

//--- since midnight in Vienna: the sum of results in R, and the losses in a row at the end
bool DayStopped()
  {
   long u=ToUtc(TimeCurrent()),mid=u-((u+(long)BerlinOffset(u)*3600)%86400);
   if(!HistorySelect(ToServer(mid),TimeCurrent()+60)) return false;
   ulong ids[]; double pnl[]; int n=0;
   for(int i=0;i<HistoryDealsTotal();i++)
     {
      ulong d=HistoryDealGetTicket(i);
      if(d==0 || !Ours(HistoryDealGetInteger(d,DEAL_MAGIC))) continue;
      long e=HistoryDealGetInteger(d,DEAL_ENTRY);
      if(e!=DEAL_ENTRY_OUT && e!=DEAL_ENTRY_OUT_BY && e!=DEAL_ENTRY_INOUT) continue;
      ulong id=(ulong)HistoryDealGetInteger(d,DEAL_POSITION_ID);
      double v=HistoryDealGetDouble(d,DEAL_PROFIT)+HistoryDealGetDouble(d,DEAL_SWAP)+HistoryDealGetDouble(d,DEAL_COMMISSION);
      int k=-1; for(int j=0;j<n;j++) if(ids[j]==id) k=j;
      if(k<0) { k=n++; ArrayResize(ids,n); ArrayResize(pnl,n); ids[k]=id; pnl[k]=0; }
      pnl[k]+=v;
     }
   double sum=0; int row=0;
   for(int k=0;k<n;k++)
     {
      double risk=GlobalVariableCheck(Key(ids[k],"rk")) ? GlobalVariableGet(Key(ids[k],"rk")) : 0;
      double R=risk>0 ? pnl[k]/risk : (pnl[k]<0 ? -1.0 : 1.0);
      sum+=R; row=R<0 ? row+1 : 0;
     }
   return sum<=-InpDayStopR || row>=InpDayLossRow;
  }

void TryOpen(int rule,string sym,Plan &p,datetime bar,int sec)
  {
   string who=RULE_NAME[rule]+" "+sym+(p.side>0 ? " long" : " short");
   long u=ToUtc(TimeCurrent()); int vh=(int)(((u+(long)BerlinOffset(u)*3600)%86400)/3600);
   if(vh<InpFromHour || vh>=InpToHour) { gNote=who+" skipped: outside trading hours"; Print(gNote); return; }
   if(InpNews && Blackout(sym==InpGold,u)) { gNote=who+" skipped: key news is close"; Print(gNote); return; }
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) continue;
      long mg=PositionGetInteger(POSITION_MAGIC); if(!Ours(mg)) continue;
      if(PositionGetString(POSITION_SYMBOL)==sym) { gNote=who+" skipped: a position is already open"; Print(gNote); return; }
     }
   if(GoldClosingSoon(u)) { gNote=who+" skipped: the market is closed or closes within the hour"; Print(gNote); return; }
   if(DayStopped()) { gNote=who+" skipped: daily stop reached"; Print(gNote); return; }
   MqlTick q; if(!SymbolInfoTick(sym,q)) return;
   int dg=(int)SymbolInfoInteger(sym,SYMBOL_DIGITS); double pt=SymbolInfoDouble(sym,SYMBOL_POINT),ts=SymbolInfoDouble(sym,SYMBOL_TRADE_TICK_SIZE); if(ts<=0) ts=pt;
   double px=p.side>0 ? q.ask : q.bid,risk0=MathAbs(p.entry-p.stop),d=p.side;
   //--- only near the signal's own price: not past the stop or target, and not after a quarter of the risk has run away
   if((long)TimeTradeServer()-(long)q.time>60) { gNote=who+" skipped: the quote is old"; Print(gNote); return; }
   if(!SpreadOk(q.ask-q.bid,InpMaxSpread,risk0)) { gNote=StringFormat("%s skipped: the spread is %.2f",who,q.ask-q.bid); Tell(gNote); return; }
   if(!(d*(px-p.stop)>0.25*risk0) || !(d*(p.target-px)>0)) { gNote=who+" skipped: the setup is no longer valid"; Print(gNote); return; }
   if(d*(px-p.entry)>0.25*risk0) { gNote=who+" skipped: price has run away from the signal"; Print(gNote); return; }
   double sl=NormalizeDouble(MathRound(p.stop/ts)*ts,dg),tp=NormalizeDouble(MathRound(p.target/ts)*ts,dg),lim=SymbolInfoInteger(sym,SYMBOL_TRADE_STOPS_LEVEL)*pt;
   if(MathAbs(px-sl)<=lim || MathAbs(tp-px)<=lim) { gNote=who+" skipped: stop or target too close for this broker"; Print(gNote); return; }
   ENUM_ORDER_TYPE type=p.side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double per=0; if(!OrderCalcProfit(type,sym,1.0,px,sl,per) || per>=0) { gNote=who+" skipped: could not size the position"; Print(gNote); return; }
   per=-per;
   double step=SymbolInfoDouble(sym,SYMBOL_VOLUME_STEP),vmin=SymbolInfoDouble(sym,SYMBOL_VOLUME_MIN),vmax=SymbolInfoDouble(sym,SYMBOL_VOLUME_MAX);
   //--- once the target is there and only days are missing, the smallest useful size is enough
   double want=MathMin(gStart,AccountInfoDouble(ACCOUNT_EQUITY))*InpRiskPct/100.0;
   if(InpTargetPct>0 && gDays<InpMinDays && AccountInfoDouble(ACCOUNT_BALANCE)>=gStart*(1.0+InpTargetPct/100.0)) want=gStart*0.001;
   double worst=0; if(!WorstEquity(worst)) { gNote=who+" skipped: a position without a stop is open on this account"; Tell(gNote); return; }
   if(!Fits(want,Room(worst,gDayBal,gStart,InpDayPct,InpMaxPct,InpBuffer))) { gNote=who+" skipped: a loss could come too close to the exam's limit"; Tell(gNote); return; }
   double lots=MathFloor(want/per/step+1e-9)*step;
   double m1=0; if(OrderCalcMargin(type,sym,1.0,px,m1) && m1>0) lots=MathMin(lots,MathFloor(AccountInfoDouble(ACCOUNT_MARGIN_FREE)*0.9/m1/step+1e-9)*step);
   lots=MathMin(lots,vmax);
   if(lots<vmin) { gNote=StringFormat("%s skipped: the smallest position (%.2f lot) would risk more than %.2f %%",who,vmin,InpRiskPct); Print(gNote); return; }
   int vd=(int)MathMax(0,MathCeil(-MathLog10(step)-1e-9)); lots=NormalizeDouble(lots,vd);
   trade.SetExpertMagicNumber((ulong)(InpMagic+rule)); trade.SetTypeFillingBySymbol(sym); trade.SetDeviationInPoints((ulong)MathMax(1,0.1*risk0/pt));
   bool ok=p.side>0 ? trade.Buy(lots,sym,0,sl,tp,"HRVT "+RULE_NAME[rule]) : trade.Sell(lots,sym,0,sl,tp,"HRVT "+RULE_NAME[rule]);
   uint rc=trade.ResultRetcode();
   if(!ok || (rc!=TRADE_RETCODE_DONE && rc!=TRADE_RETCODE_DONE_PARTIAL && rc!=TRADE_RETCODE_PLACED)) { gNote=who+" failed: "+trade.ResultRetcodeDescription(); Print(gNote); return; }
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) continue;
      if(PositionGetInteger(POSITION_MAGIC)!=InpMagic+rule || PositionGetString(POSITION_SYMBOL)!=sym) continue;
      GlobalVariableSet(Key(tk,"eb"),(double)bar); GlobalVariableSet(Key(tk,"mb"),p.maxBars); GlobalVariableSet(Key(tk,"tf"),sec);
      GlobalVariableSet(Key(tk,"rk"),PositionGetDouble(POSITION_VOLUME)*per);
     }
   gNote=StringFormat("%s opened: %.2f lot, stop %s, target %s, at most %d candles",who,lots,DoubleToString(sl,dg),DoubleToString(tp,dg),p.maxBars);
   Tell(gNote); gBookAt=0;
  }

//--- the time limit of each rule: out at market once its candles have run out
void ManageExits()
  {
   if(TimeCurrent()-gLastCloseTry<20) return;
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) continue;
      if(!Ours(PositionGetInteger(POSITION_MAGIC)) || !GlobalVariableCheck(Key(tk,"eb"))) continue;
      string sym=PositionGetString(POSITION_SYMBOL);
      ENUM_TIMEFRAMES tf=GlobalVariableGet(Key(tk,"tf"))>=3600 ? PERIOD_H1 : PERIOD_M15;
      int shift=iBarShift(sym,tf,(datetime)GlobalVariableGet(Key(tk,"eb")),false);
      if(shift<0 || shift-1<(int)GlobalVariableGet(Key(tk,"mb"))) continue;
      gLastCloseTry=TimeCurrent();
      trade.SetExpertMagicNumber((ulong)PositionGetInteger(POSITION_MAGIC)); trade.SetTypeFillingBySymbol(sym);
      if(trade.PositionClose(tk)) { gNote="time limit reached, closed "+sym; Tell(gNote); gBookAt=0; }
     }
  }
