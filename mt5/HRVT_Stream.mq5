//+------------------------------------------------------------------+
//| HRVT_Stream.mq5                                                  |
//| Copies the public HRVT Trading account to an MT5 demo account:   |
//| what the AI opens there is opened here with the same size, stop  |
//| and target, what it closes there is closed here. The robot makes |
//| no decision of its own. No grid, no averaging, no martingale.    |
//| DEMO ACCOUNTS ONLY: it refuses to start elsewhere.               |
//+------------------------------------------------------------------+
#property copyright "HRVT Trading"
#property version   "1.00"
#property description "Copies the public AI account. Fixed stop and target at the broker. Demo accounts only."
#include <Trade\Trade.mqh>
#include "HRVT_StreamCore.mqh"

input string InpGold="XAUUSD";     // Gold symbol
input double InpScale=1.0;         // Size compared with the public account (1.0 = same)
input int    InpMaxAge=180;        // Open only trades at most this many seconds old

#define MAGIC_BASE 7724000000000
#define DATA_URL "https://oqozdfzwddkagwmfheww.supabase.co/rest/v1/rpc/stream_mirror"
#define DATA_KEY "sb_publishable_M05WpOrOgGyn971AzaMJWw_TXRbMKWt"

CTrade trade;
string gNote="waiting for the first trade",gLink="connecting";
ulong  gLastPoll=0,gLastTry=0;
string gTold="";

ulong MagicOf(string id) { return (ulong)MAGIC_BASE+IdHash(id); }
bool  Demo() { return AccountInfoInteger(ACCOUNT_TRADE_MODE)==ACCOUNT_TRADE_MODE_DEMO; }
void  Say(string s) { gNote=s; if(s!=gTold) { gTold=s; Print(s); } }

int OnInit()
  {
   if(MQLInfoInteger(MQL_TESTER)) { Print("HRVT Stream follows a live account, it cannot run in the tester."); return INIT_FAILED; }
   if(!Demo()) { Alert("HRVT Stream runs on demo accounts only. This account is not a demo account, so it will not start."); return INIT_FAILED; }
   if(!SymbolSelect(InpGold,true)) { Alert("HRVT Stream: gold symbol not found: ",InpGold); return INIT_PARAMETERS_INCORRECT; }
   if(SymbolInfoInteger(InpGold,SYMBOL_TRADE_MODE)!=SYMBOL_TRADE_MODE_FULL) { Alert("HRVT Stream: this server does not allow trading ",InpGold); return INIT_PARAMETERS_INCORRECT; }
   if(!(InpScale>0) || InpScale>1.0) { Alert("HRVT Stream: the size must be above 0 and at most 1.0"); return INIT_PARAMETERS_INCORRECT; }
   EventSetTimer(1);
   Print("HRVT Stream started on a demo account.");
   return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason) { EventKillTimer(); Comment(""); }
void OnTick() { }

void OnTimer()
  {
   if(!Demo()) return;
   if(GetTickCount64()-gLastPoll<3000) return;
   gLastPoll=GetTickCount64();
   Mirror m[]; long now=0;
   int n=Fetch(now,m);
   if(n>=0) for(int i=0;i<n;i++)
     {
      ulong mg=MagicOf(m[i].id),tk=Find(mg);
      if(m[i].open) { if(tk==0 && !Done(mg)) CopyTrade(m[i],mg,now); }
      else if(tk!=0) CloseTrade(tk);
     }
   Comment("HRVT AI, demo account\n",gLink,"\n",gNote);
  }

int Fetch(long &now,Mirror &m[])
  {
   char post[],res[]; string head;
   ResetLastError();
   int code=WebRequest("GET",DATA_URL,"apikey: "+DATA_KEY+"\r\nAccept: application/json\r\n",5000,post,res,head);
   if(code!=200)
     {
      int e=GetLastError();
      gLink=code==-1 && (e==4014 || e==4060) ? "Not connected: allow WebRequest for the data address in Tools, Options, Expert Advisors" : StringFormat("No connection right now (%d/%d). Stops and targets stay at the broker.",code,e);
      return -1;
     }
   int n=ParseList(CharArrayToString(res,0,WHOLE_ARRAY,CP_UTF8),now,m);
   gLink=n<0 ? "The trade list could not be read. Stops and targets stay at the broker." : "Connected";
   return n;
  }

ulong Find(ulong mg)
  {
   for(int i=PositionsTotal()-1;i>=0;i--) { ulong tk=PositionGetTicket(i); if(tk!=0 && (ulong)PositionGetInteger(POSITION_MAGIC)==mg) return tk; }
   return 0;
  }
//--- already traded once: never opened a second time, even after a restart
bool Done(ulong mg)
  {
   if(!HistorySelect(TimeCurrent()-3*86400,TimeCurrent()+86400)) return true;
   for(int i=HistoryDealsTotal()-1;i>=0;i--) { ulong d=HistoryDealGetTicket(i); if(d!=0 && (ulong)HistoryDealGetInteger(d,DEAL_MAGIC)==mg) return true; }
   return false;
  }

void CopyTrade(Mirror &m,ulong mg,long now)
  {
   if(GetTickCount64()-gLastTry<10000) return;
   string who="Gold "+(m.side>0 ? "long" : "short");
   MqlTick q; if(!SymbolInfoTick(InpGold,q) || q.bid<=0 || q.ask<=0) return;
   double px=m.side>0 ? q.ask : q.bid,shift=m.gap,risk=MathAbs(m.entry-m.stop);
   if(!m.hasGap)
     {
      //--- the difference is written a moment after the trade; without it, compare with this broker's price in that minute
      if(now-m.opened<15) return;
      int b=iBarShift(InpGold,PERIOD_M1,TimeCurrent()-(datetime)(now-m.opened),false);
      double c=b>=0 ? iClose(InpGold,PERIOD_M1,b) : 0;
      if(c<=0) return;
      shift=m.entry-c;
     }
   string no=WhyNot(m,now,px,shift,InpMaxAge);
   if(no!="") { Say(who+" not copied: "+no); return; }
   int dg=(int)SymbolInfoInteger(InpGold,SYMBOL_DIGITS); double pt=SymbolInfoDouble(InpGold,SYMBOL_POINT),ts=SymbolInfoDouble(InpGold,SYMBOL_TRADE_TICK_SIZE); if(ts<=0) ts=pt;
   double sl=NormalizeDouble(MathRound((m.stop-shift)/ts)*ts,dg),tp=NormalizeDouble(MathRound((m.target-shift)/ts)*ts,dg);
   double cs=SymbolInfoDouble(InpGold,SYMBOL_TRADE_CONTRACT_SIZE),step=SymbolInfoDouble(InpGold,SYMBOL_VOLUME_STEP),vmin=SymbolInfoDouble(InpGold,SYMBOL_VOLUME_MIN),vmax=SymbolInfoDouble(InpGold,SYMBOL_VOLUME_MAX);
   if(cs<=0 || step<=0) return;
   int vd=(int)MathMax(0,MathCeil(-MathLog10(step)-1e-9));
   double lots=NormalizeDouble(MathMin(vmax,MathRound(m.qty*InpScale/cs/step)*step),vd);
   if(lots<vmin) { Say(who+" not copied: smaller than this broker's smallest position"); return; }
   ENUM_ORDER_TYPE type=m.side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   double loss=0; if(!OrderCalcProfit(type,InpGold,lots,px,sl,loss) || loss>=0) return;
   if(-loss>0.02*AccountInfoDouble(ACCOUNT_EQUITY)) { Say(who+" not copied: it would risk more than 2 % of this account"); return; }
   gLastTry=GetTickCount64();
   trade.SetExpertMagicNumber(mg); trade.SetTypeFillingBySymbol(InpGold); trade.SetDeviationInPoints((ulong)MathMax(1,0.1*risk/pt));
   bool ok=m.side>0 ? trade.Buy(lots,InpGold,0,sl,tp,"HRVT AI") : trade.Sell(lots,InpGold,0,sl,tp,"HRVT AI");
   uint rc=trade.ResultRetcode();
   if(!ok || (rc!=TRADE_RETCODE_DONE && rc!=TRADE_RETCODE_DONE_PARTIAL && rc!=TRADE_RETCODE_PLACED)) { Say(who+" failed: "+trade.ResultRetcodeDescription()); return; }
   Say(StringFormat("%s opened: %s lot, stop %s, target %s",who,DoubleToString(lots,vd),DoubleToString(sl,dg),DoubleToString(tp,dg)));
  }

void CloseTrade(ulong tk)
  {
   if(GetTickCount64()-gLastTry<5000 || !PositionSelectByTicket(tk)) return;
   gLastTry=GetTickCount64();
   trade.SetExpertMagicNumber((ulong)PositionGetInteger(POSITION_MAGIC)); trade.SetTypeFillingBySymbol(PositionGetString(POSITION_SYMBOL));
   if(trade.PositionClose(tk)) Say("Closed together with the public account");
   else Say("Closing failed, trying again: "+trade.ResultRetcodeDescription());
  }
