//+------------------------------------------------------------------+
//| HRVT_FTMO.mq5                                                    |
//| Three measured gold rules of HRVT Trading for a prop exam: flag, |
//| 55-bar breakout with the trend, early range entry; and the       |
//| Bitcoin 20-day breakout and 4h average cross, each at a third of |
//| the risk, never both at once. Ten coins are                      |
//| bought small after a fall of 15 % in a day, for 24 hours.        |
//| A small morning gold rule runs beside them at a tenth of a per   |
//| cent, half out at 3 risks, the rest at 5. So does an hourly      |
//| momentum rule (push16), out at 2 risks, and the morning floor    |
//| break on 1-minute candles, out at 4 risks.                       |
//| Same signals, stops and targets as HRVT Proven, plus the exam's  |
//| loss limits, a spread guard and a holiday guard (HRVT_Guard.mqh).|
//| One position per market. No grid, no averaging, no martingale.    |
//| It starts on simulated FTMO accounts only.                       |
//+------------------------------------------------------------------+
#property copyright "HRVT Trading"
#property version   "1.90"
#property description "Three measured gold rules, two Bitcoin rules and a small rebound rule on ten coins, with fixed stops and the loss limits of a prop exam. No grid, no averaging."
#include <Trade\Trade.mqh>
#include "HRVT_Rules.mqh"
#include "HRVT_Guard.mqh"
#include "HRVT_Btc.mqh"
#include "HRVT_Trend.mqh"
#include "HRVT_Rebound.mqh"
#include "HRVT_Cross.mqh"
#include "HRVT_Morning.mqh"
#include "HRVT_Push.mqh"
#include "HRVT_Floor.mqh"

input string InpGold="XAUUSD";        // Gold symbol
input double InpStart=0;              // Starting balance of the account (0 = read it from the account)
input double InpRiskPct=0.75;         // Risk per trade, % of the starting balance
input double InpCutPct=2.0;           // Half the risk after a fall of this much from the peak, % of the start (0 = off)
input double InpDayPct=3.0;           // Daily loss limit of the exam, % (Swing: 3, Standard: 5)
input double InpMaxPct=10.0;          // Total loss limit of the exam, %
input double InpBuffer=0.4;           // Step in this much before a limit, %
input double InpTargetPct=5.0;        // Profit target, % (trial 5, exam 10, verification 5, 0 = none)
input int    InpMinDays=2;            // Trading days needed (trial 2, exam 4)
input double InpMaxSpread=1.0;        // Widest spread for a new trade, $ (and never above 10 % of the risk)
input bool   InpPush=true;            // Messages to the MetaTrader app on the phone
input bool   InpTelegram=true;        // Openings and closings to Telegram (allow WebRequest for the data address)
input bool   InpFlag=true;            // Gold 1h: flag breakout
input bool   InpTurtle=true;          // Gold 1h: 55-bar breakout
input bool   InpTurtleTrend=true;     // 55-bar breakout only in the direction of the 100-day trend
input bool   InpEarly=true;           // Gold 15m: early entry in the night range
input bool   InpDayRange=false;       // Gold 15m: night-range breakout (off: earned nothing 2012-2022)
input bool   InpOrb=false;            // Gold 15m: New York opening range (off: lost money 2012-2022)
input bool   InpMorning=true;         // Gold 1h: morning entry at the edge of the night range, with the daily trend (small, candidate)
input double InpMorningRiskPct=0.10;  // Risk of a morning trade, % of the starting balance
input bool   InpPush16=true;          // Gold 1h: hourly momentum, with a move of the last 16 hours (small, candidate)
input double InpPush16RiskPct=0.10;   // Risk of an hourly momentum trade, % of the starting balance
input bool   InpFloor=true;           // Gold 1m: a floor or ceiling breaks between 8 and 11, with the hourly direction (small, candidate)
input double InpFloorRiskPct=0.10;    // Risk of a floor-break trade, % of the starting balance
input bool   InpBtc=true;             // Bitcoin 4h: 20-day breakout, both ways (candidate, not proven)
input string InpBtcSym="BTCUSD";      // Bitcoin symbol
input double InpBtcRiskPct=0.25;      // Risk of a Bitcoin trade, % of the starting balance
input double InpBtcSpread=80.0;       // Widest Bitcoin spread for a new trade, $
input bool   InpCross=true;           // Bitcoin 4h: 20/200 average cross, both ways, out at the next cross (candidate, not proven)
input double InpCrossRiskPct=0.25;    // Risk of an average-cross trade, % of the starting balance
input bool   InpReb=true;             // Ten coins: rebound after a fall of 15 % in 24 hours (stop 40 %, sold after 24 hours)
input double InpRebRiskPct=0.20;      // Risk per coin down to the stop, % of the starting balance
input int    InpRebMax=5;             // At most this many coins at the same time
input double InpRebSpreadPct=1.0;     // Widest spread for a coin, % of its price
input int    InpFromHour=8;           // New gold trades from this hour (Vienna)
input int    InpToHour=22;            // New gold trades until this hour (Vienna)
input double InpDayStopR=3.0;         // Stop for the day after this many R lost
input int    InpDayLossRow=3;         // Stop for the day after this many losses in a row
input bool   InpNews=true;            // No new gold trades 2h before to 1h after key news
input int    InpServerMinusNY=7;      // Server time minus New York time, hours
input long   InpMagic=772500;         // Magic number (eleven numbers from here)

#define NOTE_URL "https://oqozdfzwddkagwmfheww.supabase.co/rest/v1/rpc/robot_event"
#define NOTE_KEY "sb_publishable_M05WpOrOgGyn971AzaMJWw_TXRbMKWt"
#define RULES 11
#define R_BTC 5
#define R_REB 6
#define R_CROSS 7
#define R_MORNING 8
#define R_PUSH 9
#define R_FLOOR 10
#define COINS 10
string RULE_NAME[RULES]={"flag","turtle55","early_range","day_range","orb","btc_break20","rebound","ma_cross_4h","m_morning","push16","floor_break"};
//--- brokers shorten some names; the first one the server knows is used
string COIN[COINS]={"ETHUSD","SOLUSD","XRPUSD","DOGEUSD,DOGUSD","ADAUSD","DOTUSD","XLMUSD","LINKUSD,LNKUSD","LTCUSD","AVAXUSD,AVAUSD"};
string NEWS_ALL[]={"2026.12.23 13:30","2027.01.08 13:30","2027.01.13 13:30","2027.01.27 19:00","2027.01.28 13:30","2027.02.25 13:30","2027.03.17 18:00","2027.03.31 12:30","2027.04.28 18:00","2027.04.29 12:30","2027.05.27 12:30","2027.06.09 18:00","2027.06.25 12:30","2027.07.28 18:00","2027.09.15 18:00","2027.11.17 19:00"};
string NEWS_GOLD[]={"2027.02.04 13:15","2027.03.18 13:15","2027.04.29 12:15","2027.06.10 12:15","2027.07.22 12:15","2027.09.09 12:15","2027.10.28 12:15","2027.12.16 13:15"};

CTrade   trade;
datetime gLastM1=0,gLastM15=0,gLastH1=0,gLastCloseTry=0,gLastBtc=0;
bool     gBtcOn=false;
string   gBtcNote="";
datetime gLastCross=0;
bool     gCrossOn=false;
string   gCrossNote="";
string   gCoin[COINS];
datetime gRebAt[COINS];
string   gRebNote="off";
string   gOut[];
ulong    gOutTry=0;
int      gState=0;
string   gOutNote="";
ulong    gLastGuardTry=0;
double   gStart=0,gDayBal=0;
Cut      gCut;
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
//--- the three small gold rules and the big ones do not take each other's place: each group holds one position per market
int  Group(long magic) { return magic==InpMagic+R_MORNING ? 1 : magic==InpMagic+R_PUSH ? 2 : magic==InpMagic+R_FLOOR ? 3 : 0; }
bool Ours(long magic) { return magic>=InpMagic && magic<InpMagic+RULES; }

bool CanTrade(string sym) { return SymbolInfoInteger(sym,SYMBOL_TRADE_MODE)==SYMBOL_TRADE_MODE_FULL; }

void Tell(string t) { Print(t); if(InpPush && t!=gTold && TerminalInfoInteger(TERMINAL_NOTIFICATIONS_ENABLED)) SendNotification("HRVT FTMO: "+t); gTold=t; }
string Money(double v) { return DoubleToString(v,0)+" "+AccountInfoString(ACCOUNT_CURRENCY); }

//--- messages for Telegram wait in a short list and go out from the timer, so trading never waits for them
string Num(double v,int d=2) { return DoubleToString(v,d); }
void Queue(string kind,string eid,string rest)
  {
   if(!InpTelegram || MQLInfoInteger(MQL_TESTER)) return;
   int n=ArraySize(gOut); if(n>=30) return; ArrayResize(gOut,n+1);
   gOut[n]="{\"p\":{\"login\":"+IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN))+",\"kind\":\""+kind+"\",\"eid\":\""+eid+"\",\"cur\":\""+AccountInfoString(ACCOUNT_CURRENCY)+"\",\"start\":"+Num(gStart)+",\"balance\":"+Num(AccountInfoDouble(ACCOUNT_BALANCE))+",\"equity\":"+Num(AccountInfoDouble(ACCOUNT_EQUITY))+rest+"}}";
  }
//--- a signal the robot did not take, with the reason: journal and database only, never a message. `why` may hold plain letters, digits and simple signs.
void LogSkip(int rule,string sym,int side,datetime bar,string why)
  {
   string c=""; for(int i=0;i<StringLen(why) && StringLen(c)<150;i++) { ushort u=StringGetCharacter(why,i); c+=(u>=32 && u<127 && u!='"' && u!='\\') ? ShortToString(u) : " "; }
   string low=sym; StringToLower(low); string e=""; for(int i=0;i<StringLen(low);i++) { ushort u=StringGetCharacter(low,i); if((u>='a' && u<='z') || (u>='0' && u<='9')) e+=ShortToString(u); }
   Queue("skip","k"+IntegerToString(rule)+"-"+e+"-"+IntegerToString((long)bar/900),",\"rule\":\""+RULE_NAME[rule]+"\",\"sym\":\""+sym+"\",\"side\":"+IntegerToString(side)+",\"why\":\""+c+"\"");
  }
void SendOut()
  {
   if(ArraySize(gOut)==0 || GetTickCount64()-gOutTry<5000) return;
   gOutTry=GetTickCount64(); char post[],res[]; string head; int len=StringToCharArray(gOut[0],post,0,WHOLE_ARRAY,CP_UTF8); if(len>0) ArrayResize(post,len-1);
   ResetLastError(); int code=WebRequest("POST",NOTE_URL,"apikey: "+NOTE_KEY+"\r\nContent-Type: application/json\r\n",3000,post,res,head);
   if(code>=200 && code<300) { gOutNote="Telegram: connected"; ArrayRemove(gOut,0,1); return; }
   int e=GetLastError(); gOutTry+=25000;
   gOutNote=code==-1 && (e==4014 || e==4060) ? "Telegram: allow WebRequest for the data address in Tools, Options, Expert Advisors" : StringFormat("Telegram: no connection right now (%d/%d)",code,e);
   if(code>=400 && code<500) ArrayRemove(gOut,0,1);
  }
//--- every deal of the robot, also when a stop or target was filled at the broker
void OnTradeTransaction(const MqlTradeTransaction &tr,const MqlTradeRequest &rq,const MqlTradeResult &rs)
  {
   if(tr.type!=TRADE_TRANSACTION_DEAL_ADD || !HistoryDealSelect(tr.deal)) return;
   long mg=HistoryDealGetInteger(tr.deal,DEAL_MAGIC); if(!Ours(mg)) return;
   string sym=HistoryDealGetString(tr.deal,DEAL_SYMBOL); long in=HistoryDealGetInteger(tr.deal,DEAL_ENTRY); ulong pos=(ulong)HistoryDealGetInteger(tr.deal,DEAL_POSITION_ID); gBookAt=0;
   string rest=",\"rule\":\""+RULE_NAME[(int)(mg-InpMagic)]+"\",\"sym\":\""+sym+"\",\"price\":"+Num(HistoryDealGetDouble(tr.deal,DEAL_PRICE),6)+",\"lots\":"+Num(HistoryDealGetDouble(tr.deal,DEAL_VOLUME));
   if(in==DEAL_ENTRY_IN)
     {
      double sl=0,tp=0; if(PositionSelectByTicket(pos)) { sl=PositionGetDouble(POSITION_SL); tp=PositionGetDouble(POSITION_TP); }
      Queue("open","d"+IntegerToString((long)tr.deal),rest+",\"side\":"+(HistoryDealGetInteger(tr.deal,DEAL_TYPE)==DEAL_TYPE_BUY ? "1" : "-1")+",\"sl\":"+Num(sl,6)+",\"tp\":"+Num(tp,6)+",\"risk\":"+Num(GlobalVariableCheck(Key(pos,"rk")) ? GlobalVariableGet(Key(pos,"rk")) : 0));
     }
   else if(mg==InpMagic+R_MORNING && PositionSelectByTicket(pos)) Print("m_morning: half closed at ",Num(HistoryDealGetDouble(tr.deal,DEAL_PRICE)),", the rest stays open");
   else
     {
      double v=0; if(HistorySelectByPosition(pos)) for(int i=0;i<HistoryDealsTotal();i++) { ulong d=HistoryDealGetTicket(i); v+=HistoryDealGetDouble(d,DEAL_PROFIT)+HistoryDealGetDouble(d,DEAL_SWAP)+HistoryDealGetDouble(d,DEAL_COMMISSION)+HistoryDealGetDouble(d,DEAL_FEE); }
      Queue("close","d"+IntegerToString((long)tr.deal),rest+",\"profit\":"+Num(v));
     }
  }

//--- the money the account was opened with, and the balance at midnight CE(S)T, both from the account's own history
bool Book()
  {
   if(gStart>0 && GetTickCount64()-gBookAt<5000) return true;
   if(!HistorySelect(0,TimeCurrent()+86400)) return false;
   long u=ToUtc(TimeCurrent()),today=(u+(long)BerlinOffset(u)*3600)/86400;
   double put=0,since=0,all=0; long seen[]; int n=0; double res[]; int m=0;   // closed profit after every closed trade; EMPTY_VALUE marks a payout
   for(int i=0;i<HistoryDealsTotal();i++)
     {
      ulong d=HistoryDealGetTicket(i); if(d==0) return false;
      long type=HistoryDealGetInteger(d,DEAL_TYPE);
      if(type==DEAL_TYPE_BALANCE || type==DEAL_TYPE_CREDIT) { double b=HistoryDealGetDouble(d,DEAL_PROFIT); put+=b; if(b<0) { ArrayResize(res,m+1,256); res[m++]=EMPTY_VALUE; } continue; }
      double v=HistoryDealGetDouble(d,DEAL_PROFIT)+HistoryDealGetDouble(d,DEAL_SWAP)+HistoryDealGetDouble(d,DEAL_COMMISSION)+HistoryDealGetDouble(d,DEAL_FEE); all+=v;
      long t=ToUtc((datetime)HistoryDealGetInteger(d,DEAL_TIME)),day=(t+(long)BerlinOffset(t)*3600)/86400;
      if(day==today) since+=v;
      if(HistoryDealGetInteger(d,DEAL_ENTRY)!=DEAL_ENTRY_IN) { ArrayResize(res,m+1,256); res[m++]=all; }
      if(HistoryDealGetInteger(d,DEAL_ENTRY)==DEAL_ENTRY_IN) { bool have=false; for(int j=0;j<n;j++) if(seen[j]==day) have=true; if(!have) { ArrayResize(seen,n+1); seen[n++]=day; } }
     }
   //--- a history that is still loading does not add up to the balance: then nothing is decided from it
   if(put<=0 || MathAbs(put+all-AccountInfoDouble(ACCOUNT_BALANCE))>1.0) return false;
   gStart=InpStart>0 ? InpStart : put;
   gDayBal=AccountInfoDouble(ACCOUNT_BALANCE)-since; gDays=n; gBookAt=GetTickCount64();
   //--- rebuilt from the history every time, so a restart changes nothing. After a payout the peak starts again.
   Cut c; c.peak=0; c.low=0; c.on=false; double last=0;
   for(int i=0;i<m;i++) { if(res[i]==EMPTY_VALUE) { c.peak=last; c.on=false; continue; } last=res[i]; CutStep(c,last,gStart*InpCutPct/100.0); }
   bool turned=c.on!=gCut.on; gCut=c;
   if(turned) Tell(c.on ? "smaller risk: the account is "+Money(c.peak-last)+" below its peak, every new trade risks half" : "full risk again");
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
   if(s!=G_OK && s!=gState) Queue("guard","g"+IntegerToString(s)+"-"+IntegerToString(Today()),",\"state\":"+IntegerToString(s));
   gState=s;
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
      static ulong said=0;
      if(byHand>0 && s!=G_TARGET && (said==0 || GetTickCount64()-said>=900000)) { said=GetTickCount64(); Tell("a position opened by hand is still open. The robot does not touch it, close it yourself."); }
     }
   return false;
  }

int OnInit()
  {
   gStart=0; gDayBal=0; gDays=0; gBookAt=0; gCut.peak=0; gCut.low=0; gCut.on=false;   // another account may have been opened in the same terminal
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
   gLastBtc=0; gBtcOn=InpBtc && SymbolSelect(InpBtcSym,true); gBtcNote=InpBtc ? "waiting for the next 4-hour close" : "off";
   if(InpBtc && !gBtcOn) { gBtcNote="symbol not found: "+InpBtcSym; Alert("HRVT FTMO: Bitcoin symbol not found: ",InpBtcSym,". Gold runs without it."); }
   gLastCross=0; gCrossOn=InpCross && SymbolSelect(InpBtcSym,true); gCrossNote=!InpCross ? "off" : gCrossOn ? "waiting for the next 4-hour close" : "symbol not found: "+InpBtcSym;
   if(InpCross && (InpCrossRiskPct<=0 || InpCrossRiskPct>1.0)) { Alert("HRVT FTMO: risk of an average-cross trade must be above 0 and at most 1 %."); return INIT_PARAMETERS_INCORRECT; }
   FindCoins();
   if(InpReb && (InpRebRiskPct<=0 || InpRebRiskPct>0.5 || InpRebMax<1 || InpRebRiskPct*InpRebMax>1.5)) { Alert("HRVT FTMO: the risk of the ten coins together must stay at or below 1.5 %."); return INIT_PARAMETERS_INCORRECT; }
   if(InpMorning && (InpMorningRiskPct<=0 || InpMorningRiskPct>0.25)) { Alert("HRVT FTMO: risk of a morning trade must be above 0 and at most 0.25 %."); return INIT_PARAMETERS_INCORRECT; }
   if(InpPush16 && (InpPush16RiskPct<=0 || InpPush16RiskPct>0.25)) { Alert("HRVT FTMO: risk of an hourly momentum trade must be above 0 and at most 0.25 %."); return INIT_PARAMETERS_INCORRECT; }
   if(InpFloor && (InpFloorRiskPct<=0 || InpFloorRiskPct>0.25)) { Alert("HRVT FTMO: risk of a floor-break trade must be above 0 and at most 0.25 %."); return INIT_PARAMETERS_INCORRECT; }
   if(InpBtc && (InpBtcRiskPct<=0 || InpBtcRiskPct>1.0)) { Alert("HRVT FTMO: risk of a Bitcoin trade must be above 0 and at most 1 %."); return INIT_PARAMETERS_INCORRECT; }
   if(InpCutPct<0 || InpCutPct>=InpMaxPct) { Alert("HRVT FTMO: the fall that halves the risk must be between 0 and the total loss limit."); return INIT_PARAMETERS_INCORRECT; }
   if(InpRiskPct<=0 || InpRiskPct>1.0) { Alert("HRVT FTMO: risk per trade must be above 0 and at most 1 %."); return INIT_PARAMETERS_INCORRECT; }
   if(!(InpDayPct>0) || !(InpMaxPct>InpDayPct) || InpBuffer<0.2 || InpBuffer>=InpDayPct) { Alert("HRVT FTMO: the loss limits do not make sense, please check them."); return INIT_PARAMETERS_INCORRECT; }
   for(int i=GlobalVariablesTotal()-1;i>=0;i--)
     {
      string n=GlobalVariableName(i);
      if(StringFind(n,"HRVT.")==0 && TimeCurrent()-GlobalVariableTime(n)>10*86400) GlobalVariableDel(n);
     }
   EventSetTimer(2);
   if(Book()) Tell(StringFormat("version 1.90 started. Start %s, risk per trade %s, daily limit %s, total limit %s, target %s",Money(gStart),Money(gStart*InpRiskPct/100),Money(gStart*InpDayPct/100),Money(gStart*InpMaxPct/100),Money(gStart*InpTargetPct/100)));
   else Print("HRVT FTMO started, the account history is still loading.");
   Queue("start","s"+IntegerToString((long)TimeCurrent()/3600),"");
   return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason) { EventKillTimer(); Comment(""); }
void OnTick()  { Run(); }
void OnTimer() { Run(); SendOut(); }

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
   ManageMorning();
   ManageExits();
   RunBtc();
   RunCross();
   RunRebound();
   Plan p; ZeroMemory(p);
   datetime t=iTime(InpGold,PERIOD_H1,1);
   if(t>0 && t!=gLastH1)
     {
      gLastH1=t;
      MqlRates r[]; int n=Load(InpGold,PERIOD_H1,300,r);
      if(n==300 && Fresh(t,3600))
        {
         if(InpFlag && SigFlag(r,n,p)!=0) TryOpen(0,InpGold,p,t,3600);
         if(InpTurtle && SigTurtle(r,n,p)!=0)
           {
            int big=p.side;
            if(InpTurtleTrend) { MqlRates h[]; int nh=Load(InpGold,PERIOD_H1,TREND_BARS,h); big=BigTrend(h,nh,(long)r[n-1].time+3600); }
            if(big==p.side) TryOpen(1,InpGold,p,t,3600);
            else { gNote=big==TREND_SHORT ? "turtle55 skipped: not enough 1h history for the trend" : "turtle55 skipped: not in the direction of the big trend"; Print(gNote); LogSkip(1,InpGold,p.side,t,gNote); }
           }
         if(InpMorning)
           {
            MqlRates h[]; int nh=Load(InpGold,PERIOD_H1,MORNING_BARS,h);
            if(nh<MORNING_BARS) Print("m_morning: loading history, ",nh," of ",MORNING_BARS," hours");
            else if(SigMorning(h,nh,p)!=0) TryOpen(R_MORNING,InpGold,p,t,3600);
           }
         if(InpPush16 && SigPush(r,n,p)!=0) TryOpen(R_PUSH,InpGold,p,t,3600);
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
            else { gNote=a<0 ? "early_range skipped: not enough 1h history yet" : StringFormat("early_range skipped: only %d of 4 trends agree",a); Print(gNote); LogSkip(2,InpGold,p.side,t,gNote); }
           }
         if(InpDayRange && SigDayRange(r,n,p)!=0) TryOpen(3,InpGold,p,t,900);
         if(InpOrb && SigOrbGold(r,n,p)!=0) TryOpen(4,InpGold,p,t,900);
        }
     }
   t=iTime(InpGold,PERIOD_M1,1);
   if(InpFloor && t>0 && t!=gLastM1)
     {
      gLastM1=t; int m=BerlinMin(ToUtc(t));
      if(m>=480 && m<660 && (long)TimeCurrent()-((long)t+60)<=20)   // only right after the close: the stop is close, a late entry is another trade
        {
         MqlRates r[],h[]; int n=Load(InpGold,PERIOD_M1,FLOOR_BARS,r),nh=Load(InpGold,PERIOD_H1,FLOOR_HOURS,h);
         if(n<FLOOR_BARS || nh<FLOOR_HOURS) Print("floor_break: loading history, ",n," minutes, ",nh," hours");
         else if(SigFloor(r,n,h,nh,p)!=0) TryOpen(R_FLOOR,InpGold,p,t,60);
        }
     }
   Panel();
  }
//--- the server's names of the ten coins; what is missing is said once in the log
void FindCoins()
  {
   int have=0; string miss="";
   for(int i=0;i<COINS;i++)
     {
      gCoin[i]=""; gRebAt[i]=0; string nm[]; int k=StringSplit(COIN[i],',',nm); if(!InpReb) continue;
      for(int j=0;j<k && gCoin[i]=="";j++) { bool custom=false; if(SymbolExist(nm[j],custom) && SymbolSelect(nm[j],true)) gCoin[i]=nm[j]; }
      if(gCoin[i]=="") miss+=" "+nm[0]; else have++;
     }
   gRebNote=!InpReb ? "off" : StringFormat("%d of %d coins watched%s",have,COINS,miss=="" ? "" : ", not on this server:"+miss);
   if(InpReb) Print("rebound: ",gRebNote);
   if(miss!="") { string all=""; for(int i=0;i<SymbolsTotal(false);i++) { string s=SymbolName(i,false); if(StringFind(SymbolInfoString(s,SYMBOL_PATH),"rypto")>=0) all+=" "+s; } Print("rebound: crypto symbols of this server:",all); }
  }
string CoinKey(int i) { string nm[]; StringSplit(COIN[i],',',nm); return LockName("reb."+nm[0]); }
//--- the ten coins, once after every full hour, at any hour of the week
void RunRebound()
  {
   if(!InpReb) return;
   int open=0; for(int i=PositionsTotal()-1;i>=0;i--) { ulong tk=PositionGetTicket(i); if(tk!=0 && PositionGetInteger(POSITION_MAGIC)==InpMagic+R_REB) open++; }
   for(int i=0;i<COINS;i++)
     {
      string sym=gCoin[i]; if(sym=="") continue;
      datetime t=iTime(sym,PERIOD_H1,1); if(t<=0 || t==gRebAt[i]) continue;
      if(!Fresh(t,3600)) { gRebAt[i]=t; continue; }
      MqlRates r[]; int n=Load(sym,PERIOD_H1,30,r); if(n<20) continue;   // still loading: asked again until the signal would be too old
      string key=CoinKey(i); long now=(long)r[n-1].time+3600,last=GlobalVariableCheck(key) ? (long)GlobalVariableGet(key) : 0; double fall=0; Plan p; ZeroMemory(p);
      if(SigRebound(r,n,now,last,fall,p)==0) { gRebAt[i]=t; continue; }
      MqlTick q; if(!SymbolInfoTick(sym,q) || !(q.ask>0) || q.ask-q.bid>q.ask*InpRebSpreadPct/100.0) { gRebNote=sym+" fell "+Num(-100*fall,1)+" %, waiting for a narrower spread"; continue; }
      gRebAt[i]=t; GlobalVariableSet(key,(double)now);
      if(open>=InpRebMax) { gRebNote=sym+" skipped: "+IntegerToString(open)+" coins are open already"; Print(gRebNote); LogSkip(R_REB,sym,1,t,gRebNote); continue; }
      string was=gNote; TryOpen(R_REB,sym,p,t,3600); gRebNote=gNote; gNote=was;
      if(StringFind(gRebNote,"opened")>=0) open++;
     }
  }
//--- Bitcoin: once after every 4-hour close (UTC), at any hour of the week. The exit is looked at first, also right after a start.
void RunBtc()
  {
   if(!gBtcOn) return;
   datetime t=iTime(InpBtcSym,PERIOD_H1,1); if(t<=0 || t==gLastBtc) return;
   if(TimeCurrent()-gLastCloseTry<20) return;
   ulong held=0;
   for(int i=PositionsTotal()-1;i>=0;i--) { ulong tk=PositionGetTicket(i); if(tk!=0 && PositionGetInteger(POSITION_MAGIC)==InpMagic+R_BTC && PositionGetString(POSITION_SYMBOL)==InpBtcSym) held=tk; }
   long now=(ToUtc(t)+3600)/14400*14400; bool border=now==ToUtc(t)+3600;
   if(held==0 && !border) { gLastBtc=t; return; }
   MqlRates r[]; int n=Load(InpBtcSym,PERIOD_H1,5200,r);
   if(n<4800) { gBtcNote=StringFormat("loading history: %d of 4800 hours",n); if((long)TimeCurrent()-((long)t+3600)>180) gLastBtc=t; return; }   // asked again until the signal would be too old
   gLastBtc=t;
   if(held!=0)
     {
      if(!PositionSelectByTicket(held)) return;
      long entry=ToUtc((datetime)PositionGetInteger(POSITION_TIME))/14400*14400-14400; int side=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? 1 : -1;
      if(!BtcLeave(r,n,now,side,entry)) { gBtcNote="holding, no exit at the last 4-hour close"; return; }
      gLastCloseTry=TimeCurrent();
      trade.SetExpertMagicNumber((ulong)(InpMagic+R_BTC)); trade.SetTypeFillingBySymbol(InpBtcSym);
      if(trade.PositionClose(held)) { gBtcNote="closed: beyond the 10-day extreme"; Tell("btc_break20 closed: a 4-hour close beyond the 10-day extreme"); gBookAt=0; }
      else { gLastBtc=0; Print("btc_break20 could not close, trying again: ",trade.ResultRetcodeDescription()); }
      return;
     }
   Plan p; ZeroMemory(p);
   if(!Fresh(t,3600)) return;
   if(SigBtc(r,n,now,p)!=0) { TryOpen(R_BTC,InpBtcSym,p,t,3600); gBtcNote=gNote; }
   else { gBtcNote="no signal at "+TimeToString((datetime)now,TIME_DATE|TIME_MINUTES)+" UTC"; Print("btc_break20: ",gBtcNote); }
  }
//--- Bitcoin average cross: once after every 4-hour close (UTC). After an exit the same candle is looked at again, because the way back is a signal too.
void RunCross()
  {
   if(!gCrossOn) return;
   datetime t=iTime(InpBtcSym,PERIOD_H1,1); if(t<=0 || t==gLastCross) return;
   ulong held=0;
   for(int i=PositionsTotal()-1;i>=0;i--) { ulong tk=PositionGetTicket(i); if(tk!=0 && PositionGetInteger(POSITION_MAGIC)==InpMagic+R_CROSS && PositionGetString(POSITION_SYMBOL)==InpBtcSym) held=tk; }
   long now=(ToUtc(t)+3600)/14400*14400; bool border=now==ToUtc(t)+3600;
   if(held==0 && !border) { gLastCross=t; return; }
   MqlRates r[]; int n=Load(InpBtcSym,PERIOD_H1,1400,r); Cross4 have[X4];
   if(CrossFour(r,n,now,have)<X4) { gCrossNote=StringFormat("loading history: %d hours",n); if((long)TimeCurrent()-((long)t+3600)>180) gLastCross=t; return; }   // asked again until the signal would be too old
   if(held!=0)
     {
      if(!PositionSelectByTicket(held)) return;
      long entry=ToUtc((datetime)PositionGetInteger(POSITION_TIME))/14400*14400-14400; int side=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? 1 : -1;
      if(!CrossLeave(r,n,now,side,entry)) { gLastCross=t; gCrossNote="holding, no cross back at the last 4-hour close"; return; }
      if(TimeCurrent()-gLastCloseTry<20) return;
      gLastCloseTry=TimeCurrent();
      trade.SetExpertMagicNumber((ulong)(InpMagic+R_CROSS)); trade.SetTypeFillingBySymbol(InpBtcSym);
      if(trade.PositionClose(held)) { gCrossNote="closed: the averages crossed back"; Tell("ma_cross_4h closed: the averages crossed back"); gBookAt=0; }
      else Print("ma_cross_4h could not close, trying again: ",trade.ResultRetcodeDescription());
      return;   // t is not marked as done: the next pass looks for the trade the other way
     }
   gLastCross=t;
   if(!Fresh(t,3600)) return;
   Plan p; ZeroMemory(p);
   if(SigCross(r,n,now,p)!=0) { string was=gNote; TryOpen(R_CROSS,InpBtcSym,p,t,3600); gCrossNote=gNote; gNote=was; }
   else { gCrossNote=StringFormat("no cross at %s UTC, fast %.0f, slow %.0f",TimeToString((datetime)now,TIME_DATE|TIME_MINUTES),CrossAvg(have,X4-1,20),CrossAvg(have,X4-1,200)); Print("ma_cross_4h: ",gCrossNote); }
  }
void Panel()
  {
   double eq=AccountInfoDouble(ACCOUNT_EQUITY);
   Comment("HRVT FTMO\n",gStart<=0 ? "" : StringFormat("Today %s of at most -%s\nOverall %s, target +%s, floor %s\nTrading days %d of %d\n",Money(eq-gDayBal),Money(gStart*InpDayPct/100),Money(eq-gStart),Money(gStart*InpTargetPct/100),Money(HardFloor(gStart,InpMaxPct)),gDays,InpMinDays),gCut.on ? "Smaller risk after a fall: half size.\n" : "",DayStopped() ? "Daily stop reached: no new trades today.\n" : "","Gold: ",gNote,"\nBitcoin: ",gBtcNote,"\nBitcoin averages: ",gCrossNote,"\nTen coins: ",gRebNote,InpTelegram ? "\n"+gOutNote : "");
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
      if(d==0 || !Ours(HistoryDealGetInteger(d,DEAL_MAGIC)) || HistoryDealGetInteger(d,DEAL_MAGIC)==InpMagic+R_REB || Group(HistoryDealGetInteger(d,DEAL_MAGIC))!=0) continue;   // the small coin, morning and momentum trades do not stop the big gold rules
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
   gNote=""; OpenNow(rule,sym,p,bar,sec);
   if(gNote=="") { gNote=RULE_NAME[rule]+" "+sym+" skipped: no quote"; Print(gNote); }
   if(StringFind(gNote,"skipped")>=0 || StringFind(gNote,"failed")>=0) LogSkip(rule,sym,p.side,bar,gNote);
  }
void OpenNow(int rule,string sym,Plan &p,datetime bar,int sec)
  {
   string who=RULE_NAME[rule]+" "+sym+(p.side>0 ? " long" : " short");
   bool reb=rule==R_REB,cross=rule==R_CROSS,small=rule==R_MORNING,push=rule==R_PUSH,flr=rule==R_FLOOR,btc=rule==R_BTC || reb || cross; double pct=(reb ? InpRebRiskPct : small ? InpMorningRiskPct : push ? InpPush16RiskPct : flr ? InpFloorRiskPct : cross ? InpCrossRiskPct : btc ? InpBtcRiskPct : InpRiskPct)*(gCut.on ? 0.5 : 1.0);
   long u=ToUtc(TimeCurrent()); int vh=(int)(((u+(long)BerlinOffset(u)*3600)%86400)/3600);
   if(!btc && (vh<InpFromHour || vh>=InpToHour)) { gNote=who+" skipped: outside trading hours"; Print(gNote); return; }
   if(!btc && InpNews && Blackout(sym==InpGold,u)) { gNote=who+" skipped: key news is close"; Print(gNote); return; }
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) continue;
      long mg=PositionGetInteger(POSITION_MAGIC); if(!Ours(mg)) continue;
      if(Group(mg)!=Group(InpMagic+rule)) continue;
      if(PositionGetString(POSITION_SYMBOL)==sym) { gNote=who+" skipped: a position is already open"; Print(gNote); return; }
     }
   if(!btc && GoldClosingSoon(u)) { gNote=who+" skipped: the market is closed or closes within the hour"; Print(gNote); return; }
   if(!reb && DayStopped()) { gNote=who+" skipped: daily stop reached"; Print(gNote); return; }
   MqlTick q; if(!SymbolInfoTick(sym,q)) return;
   int dg=(int)SymbolInfoInteger(sym,SYMBOL_DIGITS); double pt=SymbolInfoDouble(sym,SYMBOL_POINT),ts=SymbolInfoDouble(sym,SYMBOL_TRADE_TICK_SIZE); if(ts<=0) ts=pt;
   double px=p.side>0 ? q.ask : q.bid,risk0=MathAbs(p.entry-p.stop),d=p.side;
   //--- only near the signal's own price: not past the stop or target, and not after a quarter of the risk has run away
   if((long)TimeTradeServer()-(long)q.time>60) { gNote=who+" skipped: the quote is old"; Print(gNote); return; }
   //--- the floor break has a stop of about two dollars: there the spread may be a fifth of the risk, as in its test
   if(!SpreadOk(q.ask-q.bid,reb ? q.ask*InpRebSpreadPct/100.0 : btc ? InpBtcSpread : InpMaxSpread,flr ? 2*risk0 : risk0)) { gNote=StringFormat("%s skipped: the spread is %.2f",who,q.ask-q.bid); Print(gNote); return; }
   if(!(d*(px-p.stop)>0.25*risk0) || (!btc && !(d*(p.target-px)>0))) { gNote=who+" skipped: the setup is no longer valid"; Print(gNote); return; }
   if(d*(px-p.entry)>0.25*risk0) { gNote=who+" skipped: price has run away from the signal"; Print(gNote); return; }
   double sl=NormalizeDouble(MathRound(p.stop/ts)*ts,dg),tp=btc ? 0 : NormalizeDouble(MathRound(p.target/ts)*ts,dg),lim=SymbolInfoInteger(sym,SYMBOL_TRADE_STOPS_LEVEL)*pt;
   if(MathAbs(px-sl)<=lim || (!btc && MathAbs(tp-px)<=lim)) { gNote=who+" skipped: stop or target too close for this broker"; Print(gNote); return; }
   ENUM_ORDER_TYPE type=p.side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double per=0; if(!OrderCalcProfit(type,sym,1.0,px,sl,per) || per>=0) { gNote=who+" skipped: could not size the position"; Print(gNote); return; }
   per=-per;
   double step=SymbolInfoDouble(sym,SYMBOL_VOLUME_STEP),vmin=SymbolInfoDouble(sym,SYMBOL_VOLUME_MIN),vmax=SymbolInfoDouble(sym,SYMBOL_VOLUME_MAX);
   //--- once the target is there and only days are missing, the smallest useful size is enough
   double want=MathMin(gStart,AccountInfoDouble(ACCOUNT_EQUITY))*pct/100.0;
   if(InpTargetPct>0 && gDays<InpMinDays && AccountInfoDouble(ACCOUNT_BALANCE)>=gStart*(1.0+InpTargetPct/100.0)) want=gStart*0.001;
   double worst=0; if(!WorstEquity(worst)) { gNote=who+" skipped: a position without a stop is open on this account"; Print(gNote); return; }
   if(!Fits(want,Room(worst,gDayBal,gStart,InpDayPct,InpMaxPct,InpBuffer))) { gNote=who+" skipped: a loss could come too close to the exam's limit"; Print(gNote); return; }
   double lots=MathFloor(want/per/step+1e-9)*step;
   double m1=0; if(OrderCalcMargin(type,sym,1.0,px,m1) && m1>0) lots=MathMin(lots,MathFloor(AccountInfoDouble(ACCOUNT_MARGIN_FREE)*0.9/m1/step+1e-9)*step);
   lots=MathMin(lots,vmax);
   if(lots<vmin) { gNote=StringFormat("%s skipped: the smallest position (%.2f lot) would risk more than %.2f %%",who,vmin,pct); Print(gNote); return; }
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
      if(small) GlobalVariableSet(Key(tk,"t1"),p.entry+p.side*MORNING_FIRST*risk0);
     }
   gNote=cross ? StringFormat("%s opened: %.2f lot, stop %s, no target, out at the next cross",who,lots,DoubleToString(sl,dg)) : reb ? StringFormat("%s opened: %.2f lot, emergency stop %s, sold after 24 hours",who,lots,DoubleToString(sl,dg)) : btc ? StringFormat("%s opened: %.2f lot, stop %s, no target, out at the 10-day extreme",who,lots,DoubleToString(sl,dg)) : StringFormat("%s opened: %.2f lot, stop %s, target %s, at most %d candles",who,lots,DoubleToString(sl,dg),DoubleToString(tp,dg),p.maxBars);
   Tell(gNote); gBookAt=0;
  }

//--- morning rule: at 3 risks half is closed and the stop goes to the entry. Without the terminal the trade simply runs to its stop or to the target at 5 risks.
void ManageMorning()
  {
   static ulong last=0; if(GetTickCount64()-last<3000) return;
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0 || PositionGetInteger(POSITION_MAGIC)!=InpMagic+R_MORNING || !GlobalVariableCheck(Key(tk,"t1"))) continue;
      string sym=PositionGetString(POSITION_SYMBOL); int side=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? 1 : -1; MqlTick q; if(!SymbolInfoTick(sym,q) || !(q.bid>0)) continue;
      double px=side>0 ? q.bid : q.ask,open=PositionGetDouble(POSITION_PRICE_OPEN),sl=PositionGetDouble(POSITION_SL),tp=PositionGetDouble(POSITION_TP),lots=PositionGetDouble(POSITION_VOLUME); bool hit=GlobalVariableCheck(Key(tk,"h1"));
      if(!hit && side*(px-GlobalVariableGet(Key(tk,"t1")))<0) continue;
      trade.SetExpertMagicNumber((ulong)(InpMagic+R_MORNING)); trade.SetTypeFillingBySymbol(sym);
      if(!hit)
        {
         double step=SymbolInfoDouble(sym,SYMBOL_VOLUME_STEP),vmin=SymbolInfoDouble(sym,SYMBOL_VOLUME_MIN); int vd=(int)MathMax(0,MathCeil(-MathLog10(step)-1e-9)); double half=NormalizeDouble(MathFloor(lots/2/step+1e-9)*step,vd);
         last=GetTickCount64();
         if(half>=vmin && !(trade.PositionClosePartial(tk,half) && (trade.ResultRetcode()==TRADE_RETCODE_DONE || trade.ResultRetcode()==TRADE_RETCODE_PLACED))) { Print("m_morning: half could not be closed, trying again: ",trade.ResultRetcodeDescription()); continue; }
         GlobalVariableSet(Key(tk,"h1"),1); gBookAt=0; Print("m_morning: 3 risks reached",half>=vmin ? ", half closed" : ", too small to halve"); continue;
        }
      if(side*(sl-open)>=-SymbolInfoDouble(sym,SYMBOL_POINT)) continue;   // already at the entry
      last=GetTickCount64(); double ts=SymbolInfoDouble(sym,SYMBOL_TRADE_TICK_SIZE); if(ts<=0) ts=SymbolInfoDouble(sym,SYMBOL_POINT);
      if(side*(px-open)<=SymbolInfoInteger(sym,SYMBOL_TRADE_STOPS_LEVEL)*SymbolInfoDouble(sym,SYMBOL_POINT)) { if(trade.PositionClose(tk)) { Print("m_morning: back at the entry, the rest is closed"); gBookAt=0; } continue; }
      if(!trade.PositionModify(tk,NormalizeDouble(MathRound(open/ts)*ts,(int)SymbolInfoInteger(sym,SYMBOL_DIGITS)),tp)) Print("m_morning: the stop could not go to the entry, trying again: ",trade.ResultRetcodeDescription());
     }
  }
//--- the time limit of each rule: out at market once its candles have run out
void ManageExits()
  {
   if(TimeCurrent()-gLastCloseTry<20) return;
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0) continue;
      if(!Ours(PositionGetInteger(POSITION_MAGIC)) || PositionGetInteger(POSITION_MAGIC)==InpMagic+R_BTC || PositionGetInteger(POSITION_MAGIC)==InpMagic+R_CROSS || !GlobalVariableCheck(Key(tk,"eb"))) continue;
      string sym=PositionGetString(POSITION_SYMBOL);
      ENUM_TIMEFRAMES tf=GlobalVariableGet(Key(tk,"tf"))>=3600 ? PERIOD_H1 : GlobalVariableGet(Key(tk,"tf"))>=900 ? PERIOD_M15 : PERIOD_M1;
      if(PositionGetInteger(POSITION_MAGIC)==InpMagic+R_REB) { if((long)TimeTradeServer()<(long)GlobalVariableGet(Key(tk,"eb"))+3600+86400) continue; }   // by the clock: coins trade through the weekend
      else { int shift=iBarShift(sym,tf,(datetime)GlobalVariableGet(Key(tk,"eb")),false); if(shift<0 || shift-1<(int)GlobalVariableGet(Key(tk,"mb"))) continue; }
      gLastCloseTry=TimeCurrent();
      trade.SetExpertMagicNumber((ulong)PositionGetInteger(POSITION_MAGIC)); trade.SetTypeFillingBySymbol(sym);
      if(trade.PositionClose(tk)) { gNote="time limit reached, closed "+sym; Tell(gNote); gBookAt=0; }
     }
  }
