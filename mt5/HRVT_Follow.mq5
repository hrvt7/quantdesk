//+------------------------------------------------------------------+
//| HRVT_Follow.mq5                                                  |
//| Looks after the stops of trades opened BY HAND (Dec 26, 2026).   |
//| At a gain of one risk the stop goes to the entry plus costs, and |
//| from two risks on it follows the best price. It only ever moves  |
//| a stop closer. It opens nothing, closes nothing, leaves targets  |
//| and the trades of robots alone. Simulated accounts only.         |
//| Needs a chart of its own: one chart holds one Expert Advisor.    |
//+------------------------------------------------------------------+
#property copyright "HRVT Trading"
#property version   "1.00"
#property description "Moves the stop of trades opened by hand: first to the entry plus costs, then behind the price. Never opens or closes a trade. Put it on a chart of its own."
#include <Trade\Trade.mqh>
#include "HRVT_Follow.mqh"

input double InpStart=1.0;        // Move the stop to the entry plus costs at this gain, in risks
input double InpDist=2.0;         // Follow this far behind the best price, in risks (0 = do not follow)
input double InpAtr=3.0;          // Risk of a trade without a stop: this many 15-minute ATR(14)
input bool   InpFirst=false;      // Give a trade without a stop one at that distance
input bool   InpPush=true;        // Messages to the MetaTrader app on the phone

CTrade   trade;
string   gNote="starting";
ulong    gTry[]; ulong gTryAt[];

string Key(ulong tk,string what) { return "HRVTF."+IntegerToString((long)tk)+"."+what; }
bool Demo() { return MQLInfoInteger(MQL_TESTER) || AccountInfoInteger(ACCOUNT_TRADE_MODE)==ACCOUNT_TRADE_MODE_DEMO; }
void Tell(string t) { Print(t); if(InpPush && TerminalInfoInteger(TERMINAL_NOTIFICATIONS_ENABLED)) SendNotification("HRVT Follow: "+t); }

//--- average true range of the last 14 closed 15-minute candles; 0 when there is no data
double Atr15(string sym)
  {
   MqlRates r[]; ArraySetAsSeries(r,false); if(CopyRates(sym,PERIOD_M15,1,15,r)!=15) return 0;
   double s=0; for(int i=1;i<15;i++) s+=MathMax(r[i].high,r[i-1].close)-MathMin(r[i].low,r[i-1].close);
   return s/14;
  }
//--- what the trade costs, as a distance in price: commission in and out, financing so far, and the spread
double Costs(ulong tk,string sym,int side,double lots,double entry)
  {
   double money=-MathMin(0,PositionGetDouble(POSITION_SWAP)); long id=PositionGetInteger(POSITION_IDENTIFIER);
   if(HistorySelectByPosition(id)) for(int i=HistoryDealsTotal()-1;i>=0;i--)
     { ulong d=HistoryDealGetTicket(i); if(d!=0 && HistoryDealGetInteger(d,DEAL_ENTRY)==DEAL_ENTRY_IN) money+=2*MathAbs(HistoryDealGetDouble(d,DEAL_COMMISSION)); }
   double v=0,step=entry*0.001; if(!OrderCalcProfit(side>0 ? ORDER_TYPE_BUY : ORDER_TYPE_SELL,sym,lots,entry,entry+side*step,v) || v<=0) return -1;
   return 1.1*money/(v/step)+SymbolInfoDouble(sym,SYMBOL_ASK)-SymbolInfoDouble(sym,SYMBOL_BID);
  }
//--- one try per trade every five seconds
bool May(ulong tk)
  {
   int n=ArraySize(gTry); for(int i=0;i<n;i++) if(gTry[i]==tk) { if(GetTickCount64()-gTryAt[i]<5000) return false; gTryAt[i]=GetTickCount64(); return true; }
   if(n>200) { n=0; } ArrayResize(gTry,n+1); ArrayResize(gTryAt,n+1); gTry[n]=tk; gTryAt[n]=GetTickCount64(); return true;
  }
void Look()
  {
   if(!Demo()) { gNote="simulated accounts only: nothing is moved"; return; }
   if(!TerminalInfoInteger(TERMINAL_CONNECTED) && !MQLInfoInteger(MQL_TESTER)) { gNote="no connection. Stops stay at the broker."; return; }
   if(!TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) || !MQLInfoInteger(MQL_TRADE_ALLOWED)) { gNote="Algo Trading is switched off: nothing is moved"; return; }
   string text=""; int hand=0;
   for(int i=PositionsTotal()-1;i>=0;i--)
     {
      ulong tk=PositionGetTicket(i); if(tk==0 || PositionGetInteger(POSITION_MAGIC)!=0) continue;
      hand++; string sym=PositionGetString(POSITION_SYMBOL); int dig=(int)SymbolInfoInteger(sym,SYMBOL_DIGITS),side=PositionGetInteger(POSITION_TYPE)==POSITION_TYPE_BUY ? 1 : -1;
      double entry=PositionGetDouble(POSITION_PRICE_OPEN),sl=PositionGetDouble(POSITION_SL),tp=PositionGetDouble(POSITION_TP),lots=PositionGetDouble(POSITION_VOLUME);
      double bid=SymbolInfoDouble(sym,SYMBOL_BID),ask=SymbolInfoDouble(sym,SYMBOL_ASK),price=side>0 ? bid : ask; if(bid<=0 || ask<bid) continue;
      if(!MQLInfoInteger(MQL_TESTER) && (long)TimeTradeServer()-(long)SymbolInfoInteger(sym,SYMBOL_TIME)>60) { text+="\n"+sym+": the quote is old, waiting"; continue; }
      //--- the risk is fixed once: the stop he set, or a distance from the market when there is none on the losing side
      if(!GlobalVariableCheck(Key(tk,"r")))
        {
         double a=InpAtr*Atr15(sym),d=sl>0 && side*(entry-sl)>0 ? MathAbs(entry-sl) : a; if(d<=0) { text+="\n"+sym+": no candles yet"; continue; }
         GlobalVariableSet(Key(tk,"r"),d); GlobalVariableSet(Key(tk,"best"),price); Print(sym," #",tk,": risk ",DoubleToString(d,dig),sl>0 ? " (your stop)" : " (from the market)");
        }
      double r=GlobalVariableGet(Key(tk,"r")),best=GlobalVariableGet(Key(tk,"best"));
      if(best<=0 || side*(price-best)>0) { best=price; GlobalVariableSet(Key(tk,"best"),best); }
      double tick=SymbolInfoDouble(sym,SYMBOL_TRADE_TICK_SIZE),pt=SymbolInfoDouble(sym,SYMBOL_POINT); if(tick<=0) tick=pt;
      double gap=(MathMax((double)SymbolInfoInteger(sym,SYMBOL_TRADE_STOPS_LEVEL),(double)SymbolInfoInteger(sym,SYMBOL_TRADE_FREEZE_LEVEL))+1)*pt+(ask-bid);
      double be=Costs(tk,sym,side,lots,entry); if(be<0) { text+="\n"+sym+": the costs cannot be read, waiting"; continue; }
      if(!PositionSelectByTicket(tk)) continue;                  // the history call above may have changed the selection
      double want=NextStop(side,entry,r,best,price,sl,be,InpStart,InpDist,gap); bool first=false;
      if(want==0 && sl==0 && InpFirst && side*(best-entry)<InpStart*r) { double w=entry-side*r; if(side*(price-w)>=gap) { want=w; first=true; } }
      text+=StringFormat("\n%s %s %.2f: stop %s, moves at %s",sym,side>0 ? "buy" : "sell",lots,sl>0 ? DoubleToString(sl,dig) : "NONE",DoubleToString(side*(best-entry)>=InpStart*r ? best+side*0.1*r : entry+side*InpStart*r,dig));
      if(want==0) continue;
      want=side>0 ? MathFloor(want/tick)*tick : MathCeil(want/tick)*tick; want=NormalizeDouble(want,dig);
      if(sl>0 && side*(want-sl)<=0) continue;
      if(!May(tk)) continue;
      if(trade.PositionModify(tk,want,tp) && (trade.ResultRetcode()==TRADE_RETCODE_DONE || trade.ResultRetcode()==TRADE_RETCODE_PLACED))
         Tell(StringFormat("%s %s %.2f: stop %s to %s%s",sym,side>0 ? "buy" : "sell",lots,first ? "set" : "moved",DoubleToString(want,dig),first ? "" : (side*(want-entry)>0 ? " (in profit after costs)" : "")));
      else Print(sym," #",tk,": the stop could not be moved, trying again: ",trade.ResultRetcodeDescription());
     }
   gNote=hand==0 ? "no trade opened by hand" : IntegerToString(hand)+" trade(s) opened by hand"+text;
  }
//--- forget closed trades
void Sweep()
  {
   for(int i=GlobalVariablesTotal()-1;i>=0;i--)
     { string n=GlobalVariableName(i); if(StringFind(n,"HRVTF.")!=0) continue; string p[]; if(StringSplit(n,'.',p)!=3) continue; if(TimeCurrent()-GlobalVariableTime(n)>7*86400 && !PositionSelectByTicket((ulong)StringToInteger(p[1]))) GlobalVariableDel(n); }
  }
int OnInit()
  {
   if(!Demo()) { Alert("HRVT Follow starts on simulated accounts only."); return INIT_FAILED; }
   if(InpStart<=0 || InpDist<0 || InpAtr<=0) { Alert("HRVT Follow: the settings are out of range."); return INIT_PARAMETERS_INCORRECT; }
   EventSetTimer(1); Sweep(); Print("HRVT Follow started: costs covered at ",DoubleToString(InpStart,1)," risk, then ",DoubleToString(InpDist,1)," behind the best price"); return INIT_SUCCEEDED;
  }
void OnDeinit(const int reason) { EventKillTimer(); Comment(""); }
void OnTick() { Look(); }
void OnTimer() { Look(); Comment("HRVT Follow: ",gNote); }
